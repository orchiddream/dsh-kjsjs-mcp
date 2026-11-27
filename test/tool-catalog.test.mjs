/**
 * Regression test for the loopback-only tool catalog the Web UI reads.
 *
 * The `mcpManager` Remote carries tool names only, and the Host tool registry
 * lists just globally registered tools (an MCP client registers per agent
 * scope), so the catalog asks the endpoint itself. These cover the reply
 * parsing that path depends on, plus the loopback guard.
 *
 * Run: node test/tool-catalog.test.mjs
 */
import assert from 'node:assert/strict';
import { isLoopback, parseMcpBody } from '../custom-mcp-manager/index.js';

let passed = 0;
const ok = (label, fn) => { fn(); passed += 1; console.log('  ok  ' + label); };

ok('parses a plain JSON reply', () => {
  const body = parseMcpBody(JSON.stringify({ jsonrpc: '2.0', id: 2, result: { tools: [{ name: 'a' }] } }));
  assert.equal(body.result.tools[0].name, 'a');
});

ok('parses the last data frame of an SSE reply', () => {
  const sse = [
    'event: message',
    'data: {"jsonrpc":"2.0","method":"notifications/message"}',
    '',
    'event: message',
    'data: {"jsonrpc":"2.0","id":2,"result":{"tools":[{"name":"b","description":"B"}]}}',
    '',
  ].join('\n');
  const body = parseMcpBody(sse);
  assert.deepEqual(body.result.tools, [{ name: 'b', description: 'B' }]);
});

ok('skips SSE frames that carry no result', () => {
  const sse = 'data: {"jsonrpc":"2.0","method":"notifications/progress"}\ndata: {"jsonrpc":"2.0","id":2,"result":{}}\n';
  assert.deepEqual(parseMcpBody(sse).result, {});
});

ok('returns null for an unparseable or empty reply', () => {
  assert.equal(parseMcpBody(''), null);
  assert.equal(parseMcpBody('not json at all'), null);
  assert.equal(parseMcpBody('{broken'), null);
});

ok('only loopback sockets pass the guard', () => {
  const req = address => ({ socket: { remoteAddress: address } });
  for (const good of ['127.0.0.1', '::1', '::ffff:127.0.0.1']) {
    assert.equal(isLoopback(req(good)), true, good);
  }
  for (const bad of ['192.168.1.9', '10.0.0.2', '::ffff:192.168.1.9', undefined]) {
    assert.equal(isLoopback(req(bad)), false, String(bad));
  }
});

console.log('\n' + passed + ' assertions passed');
