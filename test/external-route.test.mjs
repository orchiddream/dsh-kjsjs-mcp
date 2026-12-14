/**
 * Route-level test for the read-only report of servers owned elsewhere.
 *
 * `apply` wires the route to three Host services; this mounts the plugin on a
 * stub context and calls the handler the way the Web server would, so the
 * wiring (which service answers what, and the guards) is covered without a
 * running Host.
 *
 * Run: node test/external-route.test.mjs
 */
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { apply } from '../index.js';

// Keep the catalog cache out of the real profile.
process.env.DSH_KJSJS_MCP_CATALOG = path.join(os.tmpdir(), 'dsh-kjsjs-mcp-test', 'catalog.json');

let passed = 0;
const ok = (label, fn) => { fn(); passed += 1; console.log('  ok  ' + label); };

/** Mount the plugin on a stub context and return the registered routes. */
function mount({ servers = {}, views = [], entries = [], tools = [] } = {}) {
  const routes = [];
  const ctx = {
    fiber: {},
    logger: { info() {}, warn() {}, error() {} },
    effect(fn) {
      const dispose = fn();
      return typeof dispose === 'function' ? dispose : () => {};
    },
    on() {},
    loader: { entries: () => entries },
    tools: { getAll: () => tools },
    mcpManager: {
      register() { return () => {}; },
      list: () => views,
    },
    webServer: {
      register(route) { routes.push(route); return () => {}; },
    },
  };
  apply(ctx, { servers: { get: () => servers } });
  const route = routes.find(item => item.path === '/dsh-kjsjs-mcp/external');
  assert.ok(route, 'the external report route is registered');
  return route;
}

/** Call a route handler with a loopback GET by default. */
function call(route, { method = 'GET', address = '127.0.0.1' } = {}) {
  const res = {
    code: null,
    headers: null,
    body: undefined,
    writeHead(code, headers) { this.code = code; this.headers = headers; },
    end(body) { this.body = body; },
  };
  route.handler({ method, socket: { remoteAddress: address }, url: '/dsh-kjsjs-mcp/external' }, res);
  return res;
}

ok('reports a server the manager lists but this plugin does not own', () => {
  const route = mount({
    servers: { itom: { transport: 'streamable-http', url: 'http://h/mcp' } },
    views: [
      { name: 'itom', configured: false, status: { state: 'connected', toolCount: 1 } },
      { name: 'shared', configured: false, status: { state: 'connecting' } },
    ],
  });
  const res = call(route);
  assert.equal(res.code, 200);
  assert.equal(res.headers['Cache-Control'], 'no-store');
  const payload = JSON.parse(res.body);
  assert.deepEqual(payload.servers.map(row => row.name), ['shared']);
  assert.equal(payload.servers[0].source, 'manager');
  assert.deepEqual(payload.servers[0].status, { state: 'connecting' });
});

ok('reports a composition row the manager never lists', () => {
  const route = mount({
    entries: [
      { options: { id: 'mcp-dbx', name: '@deepseek-ai/dsh-mcp-client', config: { serverName: 'dbx', transport: 'stdio', command: 'dbx-mcp.exe' } } },
      { options: { id: 'unrelated', name: '@deepseek-ai/dsh-mcp-manager', config: {} } },
    ],
  });
  const payload = JSON.parse(call(route).body);
  assert.deepEqual(payload.servers.map(row => row.name), ['dbx']);
  assert.equal(payload.servers[0].source, 'composition');
  assert.equal(payload.servers[0].status, null);
});

ok('attaches the tool names the Host already publishes', () => {
  const route = mount({
    views: [{ name: 'dbx', configured: false, status: { state: 'connected', toolCount: 1 } }],
    tools: [
      { name: 'mcp__dbx__query', description: 'Run SQL' },
      { name: 'mcp__itom__query_alerts', description: 'Alerts' },
    ],
  });
  const payload = JSON.parse(call(route).body);
  assert.deepEqual(payload.servers[0].tools, [{ name: 'query', description: 'Run SQL' }]);
});

ok('answers only loopback GET/HEAD', () => {
  const route = mount();
  assert.equal(call(route, { address: '192.168.1.9' }).code, 403);
  assert.equal(call(route, { method: 'POST' }).code, 405);
  const head = call(route, { method: 'HEAD' });
  assert.equal(head.code, 200);
  assert.equal(head.body, undefined);
});

console.log('\n' + passed + ' assertions passed');
