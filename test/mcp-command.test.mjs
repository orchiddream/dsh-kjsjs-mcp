/**
 * Regression test for the `/mcp` command and its picker.
 *
 * The Host command lists the enabled servers, and `option`-driven picking is a
 * client decoration on that command: a bare `/mcp` in the composer opens a
 * popup over the same configured servers, and a pick submits `/mcp <name>` so
 * both paths settle in one handler.
 *
 * Run: node test/mcp-command.test.mjs
 */
import assert from 'node:assert/strict';
import { mountSection } from '../test-support/render.mjs';
import { renderMcpCommand } from '../index.js';

let passed = 0;
const ok = async (label, fn) => { await fn(); passed += 1; console.log('  ok  ' + label); };

const httpServer = { transport: 'streamable-http', url: 'http://h/mcp', enabled: true, headers: {} };
const stdioServer = { transport: 'stdio', command: 'npx', args: ['-y', 'pkg'], enabled: true };
const disabled = { transport: 'streamable-http', url: 'http://off/mcp', enabled: false };

const statuses = { itom: { state: 'connected', toolCount: 2 } };
const statusFor = name => statuses[name];
const tools = {
  itom: [
    { name: 'list_alerts', description: '查询告警' },
    { name: 'get_metric', description: '' },
  ],
};
const toolsFor = name => tools[name];

await ok('the command lists only enabled servers', () => {
  const result = renderMcpCommand('', { itom: httpServer, dbx: stdioServer, off: disabled }, statusFor, toolsFor);
  assert.equal(result.kind, 'success');
  assert.match(result.text, /已启用 2 台/);
  assert.match(result.text, /- itom · Streamable HTTP · 已连接 · 2 个工具/);
  assert.match(result.text, /- dbx · stdio/);
  assert.equal(result.text.includes('off'), false, 'a disabled server is not listed');
  assert.match(result.text, /\/mcp <名称>/);
});

await ok('a server name shows its transport, endpoint, state, and tools', () => {
  const result = renderMcpCommand('itom', { itom: httpServer }, statusFor, toolsFor);
  assert.equal(result.kind, 'success');
  assert.match(result.text, /MCP 服务器 itom/);
  assert.match(result.text, /传输：Streamable HTTP/);
  assert.match(result.text, /地址：http:\/\/h\/mcp/);
  assert.match(result.text, /状态：已连接/);
  assert.match(result.text, /工具（2）/);
  assert.match(result.text, /- list_alerts — 查询告警/);
  assert.equal(result.text.endsWith('- get_metric'), true, 'a tool without a description lists its name alone');
});

await ok('a stdio server shows its command line', () => {
  const result = renderMcpCommand('dbx', { dbx: stdioServer }, statusFor, toolsFor);
  assert.match(result.text, /传输：stdio/);
  assert.match(result.text, /地址：npx -y pkg/);
});

await ok('a server without a cached catalog says so instead of listing nothing', () => {
  const result = renderMcpCommand('itom', { itom: httpServer }, statusFor, () => undefined);
  assert.match(result.text, /还没有缓存/);
});

await ok('an unknown name fails with the available names', () => {
  const result = renderMcpCommand('nope', { itom: httpServer }, statusFor, toolsFor);
  assert.equal(result.kind, 'error');
  assert.match(result.text, /没有名为「nope」/);
  assert.match(result.text, /可用：itom/);
});

await ok('an empty configuration still answers', () => {
  const empty = renderMcpCommand('', {}, statusFor, toolsFor);
  assert.equal(empty.kind, 'success');
  assert.match(empty.text, /还没有启用的 MCP 服务器/);
  const missing = renderMcpCommand('itom', {}, statusFor, toolsFor);
  assert.equal(missing.kind, 'error');
  assert.match(missing.text, /当前没有启用的服务器/);
});

// ---- the client picker ----

const view = await mountSection({
  servers: { itom: httpServer, dbx: stdioServer, off: disabled },
  views: [],
});

await ok('the client decorates the host /mcp command with a picker', async () => {
  const decoration = view.decorations.find(entry => entry.name === 'mcp');
  assert.ok(decoration, 'a decoration named mcp is registered');
  assert.equal(decoration.available(), true);
  assert.equal(decoration.ui.kind, 'popupSelect');
});

await ok('the picker lists the enabled servers with their transport', async () => {
  const decoration = view.decorations.find(entry => entry.name === 'mcp');
  const options = await decoration.ui.options({ sessionId: 's1' }, new AbortController().signal);
  // The options live in the bundle's realm, so compare values, not arrays.
  assert.equal(options.map(option => option.id).join(','), 'dbx,itom', 'sorted, and the disabled server is absent');
  assert.equal(options[0].label, 'dbx');
  assert.equal(options[0].detail, 'stdio · npx');
  assert.equal(options[1].detail, 'Streamable HTTP · http://h/mcp');
});

await ok('a picked row submits the completed command line', async () => {
  const decoration = view.decorations.find(entry => entry.name === 'mcp');
  await decoration.ui.onSelect({ id: 'dbx' }, { sessionId: 's1' });
  assert.equal(view.issuedCommands.join(','), '/mcp dbx');
});

console.log('\n' + passed + ' assertions passed');
