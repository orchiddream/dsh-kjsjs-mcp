/**
 * Regression test for the entry handed to the manager.
 *
 * The plugin's own Config schema fills defaults for every transport, and those
 * defaults used to reach `ctx.mcpManager.register()`: a 30 s `startupTimeoutMs`
 * the manager deliberately leaves unset (so a slow initial tool sync timed out
 * with "list: Error: MCP operation timed out"), plus stdio-only empty fields on
 * a Streamable HTTP entry.
 *
 * Run: node test/entry-detach.test.mjs
 */
import assert from 'node:assert/strict';
import { Config, detach } from '../custom-mcp-manager/index.js';

let passed = 0;
const ok = (label, fn) => { fn(); passed += 1; console.log('  ok  ' + label); };

const resolved = entry => Config({ servers: { x: entry } }).servers.get().x;

ok('the config schema adds no startupTimeoutMs of its own', () => {
  const entry = resolved({ transport: 'streamable-http', url: 'https://h/mcp', headers: { A: 'b' } });
  assert.equal('startupTimeoutMs' in entry, false);
});

ok('a startupTimeoutMs the user set survives', () => {
  const entry = resolved({ transport: 'streamable-http', url: 'https://h/mcp', startupTimeoutMs: 90000 });
  assert.equal(entry.startupTimeoutMs, 90000);
});

ok('detach drops the empty stdio fields a http entry never uses', () => {
  const entry = resolved({ transport: 'streamable-http', url: 'https://h/mcp', headers: { A: 'b' } });
  assert.deepEqual(detach(entry), {
    transport: 'streamable-http',
    url: 'https://h/mcp',
    headers: { A: 'b' },
    enabled: true,
  });
});

ok('detach keeps a stdio entry usable', () => {
  const entry = resolved({ transport: 'stdio', command: 'npx', args: ['-y', 'pkg'], env: { TOKEN: 't' } });
  const out = detach(entry);
  assert.equal(out.command, 'npx');
  assert.deepEqual(out.args, ['-y', 'pkg']);
  assert.deepEqual(out.env, { TOKEN: 't' });
  assert.equal('url' in out, false);
});

ok('detach returns a writable copy, not the frozen snapshot', () => {
  const entry = resolved({ transport: 'streamable-http', url: 'https://h/mcp', headers: { A: 'b' } });
  const out = detach(entry);
  assert.notEqual(out.headers, entry.headers);
  out.headers.C = 'c';
  assert.equal('C' in entry.headers, false);
});

console.log('\n' + passed + ' assertions passed');
