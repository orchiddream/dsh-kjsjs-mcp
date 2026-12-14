/**
 * Regression test for MCP servers as composer references.
 *
 * A server is a reference, not a command: typing `/mc…` lists the enabled
 * servers right in the slash menu (no command row to pick first) and `@` lists
 * them among the other reference sources. A pick inserts a reference chip whose
 * codec decides what the model receives.
 *
 * Run: node test/mcp-reference.test.mjs
 */
import assert from 'node:assert/strict';
import { mountSection } from '../test-support/render.mjs';

let passed = 0;
const ok = async (label, fn) => { await fn(); passed += 1; console.log('  ok  ' + label); };

const httpServer = { transport: 'streamable-http', url: 'http://h/mcp', enabled: true, headers: {} };
const stdioServer = { transport: 'stdio', command: 'npx', args: ['-y', 'pkg'], enabled: true };
const disabled = { transport: 'streamable-http', url: 'http://off/mcp', enabled: false };

const view = await mountSection({
  servers: { itom: httpServer, dbx: stdioServer, off: disabled },
  views: [],
});

const slash = view.sources.find(entry => entry.trigger === '/');
const at = view.sources.find(entry => entry.trigger === '@');
const request = query => ({ query, signal: new AbortController().signal });

await ok('both triggers register a source named mcp', async () => {
  assert.ok(slash, 'a / source named mcp is registered');
  assert.ok(at, 'an @ source named mcp is registered');
  assert.equal(slash.name, 'mcp');
  assert.equal(at.name, 'mcp');
});

await ok('/mc lists the enabled servers right in the menu', async () => {
  for (const query of ['mc', 'mcp']) {
    const rows = await slash.candidates({ sessionId: 's1' }, request(query));
    assert.equal(rows.map(row => row.name).join(','), 'mcp:dbx,mcp:itom', 'sorted, disabled server absent');
    assert.equal(rows[0].label, 'dbx');
    assert.equal(rows[0].description, 'stdio · npx -y pkg');
    assert.equal(rows[1].description, 'Streamable HTTP · http://h/mcp');
    assert.equal(rows[0].section, 'MCP 服务器');
  }
});

await ok('/ keeps every other query for the other commands', async () => {
  for (const query of ['', 'm', 'x', 'model']) {
    assert.equal((await slash.candidates({ sessionId: 's1' }, request(query))).length, 0, query);
  }
});

await ok('picking a server row inserts a reference and runs nothing', async () => {
  const outcome = slash.onPick({ candidate: { name: 'mcp:itom', label: 'itom', value: 'itom' } });
  assert.equal(outcome.insert.source, 'mcp');
  assert.equal(outcome.insert.ref, 'itom');
  assert.equal(outcome.insert.label, 'itom');
  assert.equal(outcome.insert.clipboardText, '@itom');
  assert.equal(view.issuedCommands.length, 0, 'no command is executed');
});

await ok('the @ source lists the same servers and filters by name', async () => {
  const all = await at.candidates({ sessionId: 's1' }, request(''));
  assert.equal(all.map(row => row.name).join(','), 'dbx,itom');
  assert.equal(all[1].value, 'itom');
  const filtered = await at.candidates({ sessionId: 's1' }, request('it'));
  assert.equal(filtered.map(row => row.name).join(','), 'itom');
});

await ok('the @ pick inserts the same reference', async () => {
  const outcome = at.onPick({ candidate: { name: 'dbx', label: 'dbx', value: 'dbx' } });
  assert.equal(outcome.insert.source, 'mcp');
  assert.equal(outcome.insert.ref, 'dbx');
  assert.equal(outcome.insert.clipboardText, '@dbx');
});

await ok('the reference reaches the model as a short line without the path', async () => {
  const text = await at.codec.serialize('itom');
  assert.equal(text, 'MCP 服务器 itom（Streamable HTTP）');
  assert.equal(text.includes('http://'), false, 'no endpoint in the model text');
  assert.equal(await at.codec.serialize('dbx'), 'MCP 服务器 dbx（stdio）');
});

await ok('the plugin declares only the services its client half uses', async () => {
  // The dynamic client facade exposes declared services only and has no
  // ctx.inject, so every service apply touches must be declared here.
  assert.equal(view.plugin.inject.includes('inputTriggers'), true);
  assert.equal(view.plugin.inject.includes('commandUi'), false);
  assert.equal(view.plugin.inject.includes('sessions'), false);
});

const withExternal = await mountSection({
  servers: { own: httpServer },
  views: [],
  externalServers: [
    { name: 'dbx', source: 'composition', transport: 'stdio', endpoint: 'C:\\bin\\dbx-mcp.exe', enabled: true, configured: false, status: null, tools: [] },
    { name: 'itom', source: 'manager', transport: 'streamable-http', endpoint: 'http://1.95.61.129:8078/mcp', enabled: true, configured: false, status: { state: 'connected' }, tools: [] },
    { name: 'offrow', source: 'composition', transport: 'stdio', endpoint: 'x', enabled: false, configured: false, status: null, tools: [] },
  ],
});
const slash2 = withExternal.sources.find(entry => entry.trigger === '/');
const at2 = withExternal.sources.find(entry => entry.trigger === '@');

await ok('/mc lists servers owned elsewhere alongside the plugin ones', async () => {
  const rows = await slash2.candidates({ sessionId: 's1' }, request('mcp'));
  assert.equal(rows.map(row => row.name).join(','), 'mcp:dbx,mcp:itom,mcp:own');
  const detail = Object.fromEntries(rows.map(row => [row.label, row.description]));
  assert.equal(detail.dbx, 'stdio · C:\\bin\\dbx-mcp.exe');
  assert.equal(detail.itom, 'Streamable HTTP · http://1.95.61.129:8078/mcp');
  assert.equal(detail.own, 'Streamable HTTP · http://h/mcp');
});

await ok('@ lists them too and leaves switched-off rows out', async () => {
  const rows = await at2.candidates({ sessionId: 's1' }, request(''));
  assert.equal(rows.map(row => row.name).join(','), 'dbx,itom,own');
});

await ok('a reference to a server owned elsewhere still carries its transport', async () => {
  assert.equal(await at2.codec.serialize('dbx'), 'MCP 服务器 dbx（stdio）');
  assert.equal(await at2.codec.serialize('itom'), 'MCP 服务器 itom（Streamable HTTP）');
  assert.equal(await at2.codec.serialize('nope'), 'MCP 服务器 nope');
});

console.log('\n' + passed + ' assertions passed');
