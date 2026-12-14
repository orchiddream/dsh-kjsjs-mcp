/**
 * Tests for the read-only report of MCP servers this plugin does not manage.
 *
 * The manager lists configured entries and registrations; a composition row
 * that mounts `@deepseek-ai/dsh-mcp-client` itself is invisible to it, so the
 * report has to merge two sources and stay honest about what it cannot know
 * (a static row has no status).
 *
 * Run: node test/external-servers.test.mjs
 */
import assert from 'node:assert/strict';
import { collectExternalServers } from '../index.js';

let passed = 0;
const ok = (label, fn) => { fn(); passed += 1; console.log('  ok  ' + label); };

ok('skips servers this plugin already manages', () => {
  const { servers } = collectExternalServers({
    owned: ['itom'],
    views: [{ name: 'itom', configured: false, status: { state: 'connected' } }],
    entries: [],
    tools: [],
  });
  assert.deepEqual(servers, []);
});

ok('reports a registration from another plugin with its live status', () => {
  const { servers } = collectExternalServers({
    owned: [],
    views: [{ name: 'shared', configured: false, status: { state: 'connected', toolCount: 3 } }],
    entries: [],
    tools: [],
  });
  assert.equal(servers.length, 1);
  assert.equal(servers[0].source, 'manager');
  assert.equal(servers[0].configured, false);
  assert.deepEqual(servers[0].status, { state: 'connected', toolCount: 3 });
  assert.deepEqual(servers[0].tools, []);
});

ok('marks an entry of the manager own servers dictionary as configured', () => {
  const { servers } = collectExternalServers({
    owned: [],
    views: [{ name: 'pinned', configured: true, status: { state: 'disabled' } }],
    entries: [],
    tools: [],
  });
  assert.equal(servers[0].source, 'manager');
  assert.equal(servers[0].configured, true);
});

ok('reads a static dsh-mcp-client row, which the manager never lists', () => {
  const { servers } = collectExternalServers({
    owned: [],
    views: [],
    entries: [{
      id: 'mcp-dbx',
      name: '@deepseek-ai/dsh-mcp-client',
      config: { serverName: 'dbx', transport: 'stdio', command: 'C:\\bin\\dbx-mcp.exe', args: ['--flag'] },
    }],
    tools: [],
  });
  assert.equal(servers.length, 1);
  assert.equal(servers[0].name, 'dbx');
  assert.equal(servers[0].source, 'composition');
  assert.equal(servers[0].transport, 'stdio');
  assert.equal(servers[0].endpoint, 'C:\\bin\\dbx-mcp.exe --flag');
  assert.equal(servers[0].entryId, 'mcp-dbx');
  assert.equal(servers[0].status, null);
  assert.equal(servers[0].enabled, true);
});

ok('keeps a disabled composition row listed but marked off', () => {
  const { servers } = collectExternalServers({
    owned: [],
    views: [],
    entries: [{
      id: 'mcp-x',
      name: '@deepseek-ai/dsh-mcp-client',
      disabled: true,
      config: { serverName: 'x', transport: 'streamable-http', url: 'http://127.0.0.1:9/mcp' },
    }],
    tools: [],
  });
  assert.equal(servers[0].enabled, false);
  assert.equal(servers[0].endpoint, 'http://127.0.0.1:9/mcp');
});

ok('merges a manager/server row into its single registration', () => {
  const { servers } = collectExternalServers({
    owned: [],
    views: [{ name: 'row-srv', configured: false, status: { state: 'connected', toolCount: 2 } }],
    entries: [{
      id: 'mcp-server-row-srv',
      name: '@deepseek-ai/dsh-mcp-manager/server',
      config: { serverName: 'row-srv', transport: 'stdio', command: 'node', args: ['server.mjs'] },
    }],
    tools: [],
  });
  assert.equal(servers.length, 1);
  assert.equal(servers[0].source, 'manager');
  assert.equal(servers[0].transport, 'stdio');
  assert.equal(servers[0].endpoint, 'node server.mjs');
  assert.equal(servers[0].status.state, 'connected');
});

ok('groups published tools back to their server and ignores other servers', () => {
  const { servers } = collectExternalServers({
    owned: [],
    views: [{ name: 'dbx', configured: false, status: { state: 'connected', toolCount: 2 } }],
    entries: [],
    tools: [
      { name: 'mcp__dbx__list_tables', description: 'List tables' },
      { name: 'mcp__dbx__query', description: '' },
      { name: 'mcp__other__thing', description: 'Not a reported server' },
      { name: 'bash', description: 'A plain tool' },
    ],
  });
  assert.equal(servers.length, 1);
  assert.deepEqual(servers[0].tools, [
    { name: 'list_tables', description: 'List tables' },
    { name: 'query', description: '' },
  ]);
});

ok('ignores rows without a usable server name and sorts by name', () => {
  const { servers } = collectExternalServers({
    owned: [],
    views: [],
    entries: [
      { id: 'bad', name: '@deepseek-ai/dsh-mcp-client', config: {} },
      { id: 'b', name: '@deepseek-ai/dsh-mcp-client', config: { serverName: 'zeta', url: 'http://b/mcp' } },
      { id: 'a', name: '@deepseek-ai/dsh-mcp-client', config: { serverName: 'alpha', url: 'http://a/mcp' } },
    ],
    tools: [],
  });
  assert.deepEqual(servers.map(row => row.name), ['alpha', 'zeta']);
});

console.log('\n' + passed + ' assertions passed');
