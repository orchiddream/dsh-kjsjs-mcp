/**
 * Regression test for the cached tool catalog.
 *
 * The panel used to pay a full MCP handshake every time a row was expanded, and
 * re-read it again after a minute. The Host now keeps the catalog in memory and
 * on disk: the first read fills it, later reads are served from it, a stale
 * entry is refreshed in the background (`wait=1` blocks for that), and the
 * Refresh button forces a re-read (`refresh=1`). This exercises the route that
 * answers all of that against a stub MCP server, plus the cache-file helpers.
 *
 * Run: node test/tool-catalog-cache.test.mjs
 */
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  apply, CATALOG_VERSION, catalogFilePath, catalogIsStale, parseCatalog, serializeCatalog,
} from '../custom-mcp-manager/index.js';

let passed = 0;
const ok = async (label, fn) => { await fn(); passed += 1; console.log('  ok  ' + label); };

/** One stub MCP endpoint: JSON replies to initialize/tools/list, tools settable. */
async function stubServer() {
  const state = { tools: [{ name: 'alpha', description: 'A' }, { name: 'beta', description: 'B' }], connections: 0 };
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      const message = JSON.parse(body || '{}');
      if (message.method === 'initialize') {
        state.connections += 1;
        res.writeHead(200, { 'Content-Type': 'application/json', 'Mcp-Session-Id': 's1' });
        res.end(JSON.stringify({ jsonrpc: '2.0', id: message.id, result: { protocolVersion: '2024-11-05' } }));
        return;
      }
      if (message.method === 'notifications/initialized') {
        res.writeHead(202);
        res.end();
        return;
      }
      if (message.method === 'tools/list') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ jsonrpc: '2.0', id: message.id, result: { tools: state.tools } }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ jsonrpc: '2.0', id: message.id, result: {} }));
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { state, url: `http://127.0.0.1:${port}/mcp`, close: () => new Promise(resolve => server.close(resolve)) };
}

/** Minimal Host context: effects run immediately, the route is captured, nothing else acts. */
function fakeContext() {
  const routes = new Map();
  const listeners = new Map();
  const warnings = [];
  const fiber = {};
  const ctx = {
    fiber,
    logger: {
      info() {},
      warn: (...args) => warnings.push(args),
      error(...args) { warnings.push(args); },
    },
    effect(fn) { return fn(); },
    on(name, handler) { listeners.set(name, handler); return () => {}; },
    webServer: { register(route) { routes.set(route.path, route); return () => {}; } },
    mcpManager: { register() { return () => {}; } },
  };
  return { ctx, routes, listeners, warnings, fiber };
}

/** Call the captured route with a loopback request. */
async function request(route, { server, query = '', method = 'GET', address = '127.0.0.1' }) {
  const search = new URLSearchParams();
  if (server !== undefined) search.set('server', server);
  const url = route.path + '?' + search.toString() + query;
  const out = { status: 0, body: undefined };
  const res = {
    writeHead(status) { out.status = status; },
    end(body) { out.body = body; },
  };
  await route.handler({ method, url, socket: { remoteAddress: address } }, res);
  try { out.json = out.body ? JSON.parse(out.body) : undefined; } catch { out.json = undefined; }
  return out;
}

/** A fresh cache path per case, so cases cannot see each other's file. */
function freshDirectory() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-kjsjs-mcp-'));
}

// ---- cache-file helpers ----

await ok('a catalog file round-trips through serialize/parse', () => {
  const records = {
    stub: { at: 1700000000000, url: 'http://h/mcp', tools: [{ name: 'a', description: 'A' }] },
  };
  const parsed = parseCatalog(serializeCatalog(records));
  assert.deepEqual(parsed.stub.tools, [{ name: 'a', description: 'A' }]);
  assert.equal(parsed.stub.url, 'http://h/mcp');
});

await ok('an unusable cache file yields no records instead of throwing', () => {
  assert.deepEqual(parseCatalog(''), {});
  assert.deepEqual(parseCatalog('{broken'), {});
  assert.deepEqual(parseCatalog(JSON.stringify({ version: CATALOG_VERSION + 1, servers: {} })), {});
  assert.deepEqual(parseCatalog(JSON.stringify({ version: CATALOG_VERSION, servers: [] })), {});
});

await ok('records with a missing timestamp or tools are dropped', () => {
  const text = JSON.stringify({
    version: CATALOG_VERSION,
    servers: {
      good: { at: 1, url: 'u', tools: [{ name: 'x' }] },
      noAt: { url: 'u', tools: [] },
      noTools: { at: 1, url: 'u' },
      'bad name': { at: 1, url: 'u', tools: [] },
    },
  });
  const parsed = parseCatalog(text);
  assert.deepEqual(Object.keys(parsed), ['good']);
  assert.equal(parsed.good.tools[0].description, '');
});

await ok('staleness follows the refresh window', () => {
  const now = 1_000_000;
  assert.equal(catalogIsStale(now - 1000, now), false);
  assert.equal(catalogIsStale(now - 6 * 60_000, now), true);
  assert.equal(catalogIsStale(undefined, now), true);
});

await ok('the cache path follows DSH_HOME, and the override wins', () => {
  assert.equal(
    catalogFilePath({ DSH_HOME: path.join('C:', 'dsh') }),
    path.join('C:', 'dsh', 'cache', 'dsh-kjsjs-mcp', 'tool-catalog.json'),
  );
  assert.equal(catalogFilePath({ DSH_HOME: 'ignored', DSH_KJSJS_MCP_CATALOG: 'C:\\tmp\\c.json' }), 'C:\\tmp\\c.json');
});

// ---- the route ----

const stub = await stubServer();
const directory = freshDirectory();
process.env.DSH_KJSJS_MCP_CATALOG = path.join(directory, 'tool-catalog.json');
// Hold off the startup warm-up: these cases count connections.
process.env.DSH_KJSJS_MCP_WARM_DELAY_MS = '600000';
const file = catalogFilePath();

function contextFor(servers) {
  const cut = fakeContext();
  const state = { servers };
  apply(cut.ctx, { servers: { get: () => state.servers } });
  return { ...cut, route: cut.routes.get('/dsh-kjsjs-mcp/tools'), state };
}

const first = contextFor({ stub: { transport: 'streamable-http', url: stub.url, headers: {}, enabled: true } });

await ok('the first read asks the server and writes the cache file', async () => {
  const res = await request(first.route, { server: 'stub' });
  assert.equal(res.status, 200);
  assert.deepEqual(res.json.tools.map(tool => tool.name), ['alpha', 'beta']);
  assert.equal(res.json.stale, false);
  assert.equal(typeof res.json.at, 'number');
  const saved = parseCatalog(fs.readFileSync(file, 'utf8'));
  assert.deepEqual(saved.stub.tools.map(tool => tool.name), ['alpha', 'beta']);
});

await ok('a second read is served from the cache without a connection', async () => {
  const before = stub.state.connections;
  const res = await request(first.route, { server: 'stub' });
  assert.equal(res.status, 200);
  assert.equal(res.json.tools.length, 2);
  assert.equal(stub.state.connections, before);
});

await ok('refresh=1 re-reads the server and persists the new list', async () => {
  stub.state.tools.push({ name: 'gamma', description: 'C' });
  const before = stub.state.connections;
  const res = await request(first.route, { server: 'stub', query: '&refresh=1' });
  assert.equal(res.status, 200);
  assert.equal(res.json.tools.length, 3);
  assert.equal(stub.state.connections, before + 1);
  assert.equal(parseCatalog(fs.readFileSync(file, 'utf8')).stub.tools.length, 3);
});

await ok('a fresh process starts from the cache file, not from a connection', async () => {
  const before = stub.state.connections;
  const second = contextFor({ stub: { transport: 'streamable-http', url: stub.url, headers: {}, enabled: true } });
  const res = await request(second.route, { server: 'stub' });
  assert.equal(res.status, 200);
  assert.equal(res.json.tools.length, 3);
  assert.equal(res.json.stale, false);
  assert.equal(stub.state.connections, before);
});

await ok('a stale cache answers immediately and wait=1 finishes the refresh', async () => {
  const saved = parseCatalog(fs.readFileSync(file, 'utf8'));
  saved.stub.at = Date.now() - 6 * 60_000;
  fs.writeFileSync(file, serializeCatalog(saved));
  const third = contextFor({ stub: { transport: 'streamable-http', url: stub.url, headers: {}, enabled: true } });

  const stale = await request(third.route, { server: 'stub' });
  assert.equal(stale.status, 200);
  assert.equal(stale.json.stale, true);
  assert.equal(stale.json.tools.length, 3);

  const before = stub.state.connections;
  const waited = await request(third.route, { server: 'stub', query: '&wait=1' });
  assert.equal(waited.status, 200);
  assert.equal(waited.json.stale, false);
  assert.equal(stub.state.connections, before + 1);
});

await ok('a changed endpoint drops the cache instead of showing the old server', async () => {
  const directory2 = freshDirectory();
  process.env.DSH_KJSJS_MCP_CATALOG = path.join(directory2, 'tool-catalog.json');
  const other = contextFor({ stub: { transport: 'streamable-http', url: stub.url, headers: {}, enabled: true } });
  await request(other.route, { server: 'stub' });

  const moved = contextFor({ stub: { transport: 'streamable-http', url: 'http://127.0.0.1:1/mcp', headers: {}, enabled: true } });
  const res = await request(moved.route, { server: 'stub' });
  assert.ok(res.status !== 200, 'an unreachable new endpoint must not be answered from the old cache');
  assert.equal(JSON.parse(fs.readFileSync(catalogFilePath(), 'utf8')).servers.stub, undefined);
});

await ok('credential-templated headers are refused, so the page falls back to a probe', async () => {
  const templated = contextFor({
    cred: {
      transport: 'streamable-http',
      url: stub.url,
      headers: { Authorization: 'Bearer ${credential:TOKEN}' },
      enabled: true,
    },
  });
  const res = await request(templated.route, { server: 'cred' });
  assert.equal(res.status, 502);
  assert.match(res.json.error, /credential/);
});

await ok('a removed server loses its cached catalog', async () => {
  const removed = contextFor({ gone: { transport: 'streamable-http', url: stub.url, headers: {}, enabled: true } });
  await request(removed.route, { server: 'gone' });
  assert.ok(parseCatalog(fs.readFileSync(catalogFilePath(), 'utf8')).gone);

  removed.state.servers = {};
  removed.listeners.get('internal/config')(removed.fiber, () => ({}));
  assert.equal(parseCatalog(fs.readFileSync(catalogFilePath(), 'utf8')).gone, undefined);
  const res = await request(removed.route, { server: 'gone' });
  assert.equal(res.status, 404);
});

await ok('a live connection reporting another tool count refreshes the catalog', async () => {
  const live = contextFor({ stub: { transport: 'streamable-http', url: stub.url, headers: {}, enabled: true } });
  await request(live.route, { server: 'stub', query: '&refresh=1' });
  assert.equal(parseCatalog(fs.readFileSync(catalogFilePath(), 'utf8')).stub.tools.length, 3);

  stub.state.tools.push({ name: 'delta', description: 'D' });
  const before = stub.state.connections;
  live.listeners.get('mcp-manager/status')('stub', { state: 'connected', toolCount: 4 });
  await new Promise(resolve => setTimeout(resolve, 1_100));
  assert.equal(stub.state.connections, before + 1);
  assert.equal(parseCatalog(fs.readFileSync(catalogFilePath(), 'utf8')).stub.tools.length, 4);

  // The same count again is not another refresh.
  live.listeners.get('mcp-manager/status')('stub', { state: 'connected', toolCount: 4 });
  await new Promise(resolve => setTimeout(resolve, 1_100));
  assert.equal(stub.state.connections, before + 1);
});

await ok('the route refuses off-loopback clients, bad names, and unknown servers', async () => {
  const cut = contextFor({ stub: { transport: 'streamable-http', url: stub.url, headers: {}, enabled: true } });
  assert.equal((await request(cut.route, { server: 'stub', address: '10.0.0.2' })).status, 403);
  assert.equal((await request(cut.route, { server: 'bad name' })).status, 400);
  assert.equal((await request(cut.route, { server: 'missing' })).status, 404);
  assert.equal((await request(cut.route, { server: 'stub', method: 'POST' })).status, 405);
});

await stub.close();
fs.rmSync(directory, { recursive: true, force: true });
console.log('\n' + passed + ' assertions passed');
