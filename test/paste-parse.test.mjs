/**
 * Regression test for the "paste a full MCP config" path.
 *
 * client.js is a loader-registered bundle, not a module with exports, so the
 * pure helpers are sliced out of the shipped file and evaluated as-is. Nothing
 * is copied: if the functions change, this test runs the changed code.
 *
 * Run: node test/paste-parse.test.mjs
 */
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const SRC = new URL('../custom-mcp-manager/client.js', import.meta.url);
const src = readFileSync(SRC, 'utf8');

function slice(startMarker, endMarker) {
  const from = src.indexOf(startMarker);
  if (from < 0) throw new Error('start marker not found: ' + startMarker);
  const to = src.indexOf(endMarker, from);
  if (to < 0) throw new Error('end marker not found: ' + endMarker);
  return src.slice(from, to);
}

const nameRe = src.split('\n').find(line => /^\s*const NAME_RE/.test(line));
const extracted = [
  '// sliced verbatim from custom-mcp-manager/client.js',
  nameRe,
  slice('    /** Transport names accepted', '    function parseImport(text, t)'),
  slice('    function parseImport(text, t)', '    function unwrapQuotes(value) {'),
  slice('    function unwrapQuotes(value) {', '    function statusInfo('),
  'export { splitServers, resolveSource, normalizeEntry, buildEntry, parseImport, parseHeaders, headersToText };',
].join('\n');

const dir = mkdtempSync(join(tmpdir(), 'cmm-test-'));
const modPath = join(dir, 'extracted.mjs');
writeFileSync(modPath, extracted, 'utf8');
const { buildEntry, parseImport, resolveSource } = await import(pathToFileURL(modPath).href);
rmSync(dir, { recursive: true, force: true });

const t = key => key;
let passed = 0;
const ok = (label, fn) => { fn(); passed += 1; console.log('  ok  ' + label); };

// The shape pasted from an MCP page: mcpServers envelope with `type: "http"`.
const pasted = {
  mcpServers: {
    'sop-contracts': {
      type: 'http',
      url: 'https://example.invalid/admin-api/so/agent/mcp',
      headers: { Authorization: 'Bearer abc', 'X-Retries': 3 },
      toolCallTimeoutMs: 120000,
      reconnect: { tries: 2 },
    },
  },
};
const asDraft = (json, name = '') => ({ mode: 'json', name, jsonText: JSON.stringify(json) });

ok('envelope paste takes the name from the JSON key', () => {
  assert.equal(buildEntry(asDraft(pasted), t).name, 'sop-contracts');
});

ok('type "http" becomes streamable-http and the envelope is gone', () => {
  const { entry } = buildEntry(asDraft(pasted), t);
  assert.equal(entry.transport, 'streamable-http');
  assert.equal(entry.type, undefined);
  assert.equal(entry.mcpServers, undefined);
  assert.equal(entry.url, 'https://example.invalid/admin-api/so/agent/mcp');
});

ok('header values are stringified', () => {
  assert.equal(buildEntry(asDraft(pasted), t).entry.headers['X-Retries'], '3');
});

ok('extra fields survive the round trip', () => {
  const { entry } = buildEntry(asDraft(pasted), t);
  assert.equal(entry.toolCallTimeoutMs, 120000);
  assert.deepEqual(entry.reconnect, { tries: 2 });
});

ok('an explicit name overrides the JSON key', () => {
  assert.equal(buildEntry(asDraft(pasted, 'my-alias'), t).name, 'my-alias');
});

ok('flat entry falls back to its own "name" field', () => {
  const r = buildEntry(asDraft({ name: 'flat-one', url: 'http://h/mcp' }), t);
  assert.equal(r.name, 'flat-one');
  assert.equal(r.entry.transport, 'streamable-http');
});

ok('stdio keeps its transport and needs no url', () => {
  const r = buildEntry(asDraft({ type: 'stdio', command: 'npx', args: ['-y', 'x'] }), t);
  assert.equal(r.entry.transport, 'stdio');
  assert.equal(r.entry.command, 'npx');
});

ok('sse is rejected with its own message', () => {
  assert.throws(() => buildEntry(asDraft({ mcpServers: { s: { type: 'sse', url: 'http://h/sse' } } }), t), /sseUnsupported/);
});

ok('several servers and no name asks which one', () => {
  const multi = { mcpServers: { a: { url: 'http://a/mcp' }, b: { url: 'http://b/mcp' } } };
  assert.throws(() => buildEntry(asDraft(multi), t), /pickServer: a, b/);
});

ok('several servers with a matching name picks that one', () => {
  const multi = { mcpServers: { a: { url: 'http://a/mcp' }, b: { url: 'http://b/mcp' } } };
  const r = buildEntry(asDraft(multi, 'b'), t);
  assert.equal(r.entry.url, 'http://b/mcp');
});

ok('form mode still requires a url', () => {
  assert.throws(() => buildEntry({ mode: 'form', name: 'x', url: '' }, t), /invalidUrl/);
});

ok('form mode builds a plain entry', () => {
  const r = buildEntry({ mode: 'form', name: 'x', url: 'http://h/mcp', headersText: 'A: 1\nB: 2', enabled: false }, t);
  assert.deepEqual(r.entry, { transport: 'streamable-http', url: 'http://h/mcp', headers: { A: '1', B: '2' }, enabled: false });
});

ok('invalid JSON reports jsonInvalid', () => {
  assert.throws(() => buildEntry({ mode: 'json', name: 'x', jsonText: '{oops' }, t), /jsonInvalid/);
});

ok('parseImport handles the multi-server envelope', () => {
  const out = parseImport(JSON.stringify({ mcpServers: { a: { url: 'http://a/mcp' }, b: { type: 'stdio', command: 'npx' } } }), t);
  assert.deepEqual(Object.keys(out), ['a', 'b']);
  assert.equal(out.b.transport, 'stdio');
});

ok('parseImport names the offending server', () => {
  const bad = { mcpServers: { good: { url: 'http://g/mcp' }, bad: { headers: {} } } };
  assert.throws(() => parseImport(JSON.stringify(bad), t), /^Error: bad: invalidUrl/);
});

ok('paste and back-to-form agree on the url', () => {
  const draft = asDraft(pasted);
  const { name, raw } = resolveSource(draft, t);
  assert.equal(name, buildEntry(draft, t).name);
  assert.equal(raw.url, buildEntry(draft, t).entry.url);
});

// A config copied out of a web page can arrive with a second layer of quotes,
// which used to be stored as a header literally named `"Authorization"`.
ok('literal quotes around header keys and values are stripped', () => {
  const doubleQuoted = {
    mcpServers: {
      'sop-contracts': {
        transport: 'streamable-http',
        url: 'https://example.invalid/mcp',
        headers: { '"Authorization"': '"Bearer abc"', 'plain': 'value' },
      },
    },
  };
  const { entry } = buildEntry(asDraft(doubleQuoted), t);
  assert.deepEqual(entry.headers, { Authorization: 'Bearer abc', plain: 'value' });
});

ok('quotes are stripped from header lines typed into the form', () => {
  const r = buildEntry({ mode: 'form', name: 'x', url: 'http://h/mcp', headersText: '"Authorization": "Bearer abc"', enabled: true }, t);
  assert.deepEqual(r.entry.headers, { Authorization: 'Bearer abc' });
});

ok('a value that merely starts with a quote is left alone', () => {
  const r = buildEntry({ mode: 'form', name: 'x', url: 'http://h/mcp', headersText: 'X-Note: "a" and "b"', enabled: true }, t);
  assert.equal(r.entry.headers['X-Note'], '"a" and "b"');
});

console.log('\n' + passed + ' assertions passed');
