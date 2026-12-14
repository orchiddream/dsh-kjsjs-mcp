/**
 * Regression test for the read-only block of servers owned elsewhere.
 *
 * The page must show what the manager cannot own — a registration from another
 * plugin and a composition row that mounts the client itself — without offering
 * any control over it: no edit, no toggle, no restart, only a disclosure over
 * the tools the Host already publishes.
 *
 * Run: node test/external-panel.test.mjs
 */
import assert from 'node:assert/strict';
import {
  buttonWithText, byClass, mountSection, textOf,
} from '../test-support/render.mjs';

let passed = 0;
const ok = async (label, fn) => { await fn(); passed += 1; console.log('  ok  ' + label); };

const DBX = {
  name: 'dbx',
  source: 'composition',
  transport: 'stdio',
  endpoint: 'C:\\bin\\dbx-mcp.exe',
  enabled: true,
  configured: false,
  status: null,
  tools: [{ name: 'query', description: 'Run SQL' }],
};

await ok('paints a composition row as read-only with its source and unknown status', async () => {
  const view = await mountSection({ externalServers: [DBX] });
  const tree = await view.render();
  const block = byClass(tree, 'cmm-external')[0];
  assert.ok(block, 'the read-only block renders');

  const rows = byClass(block, 'cmm-row');
  assert.equal(rows.length, 1);

  const tags = byClass(rows[0], 'cmm-tag').map(textOf);
  assert.ok(tags.includes('T:externalComposition'), 'the source is named');
  assert.ok(tags.includes('T:externalUnknownStatus'), 'a static row has no status');
  assert.equal(byClass(rows[0], 'cmm-rowUrl').map(textOf).join(''), DBX.endpoint);

  // Nothing here may write: the entry belongs to another composition row.
  assert.equal(buttonWithText(rows[0], 'T:edit'), undefined);
  assert.equal(buttonWithText(rows[0], 'T:restart'), undefined);
  assert.equal(byClass(rows[0], 'cmm-switch').length, 0);
});

await ok('expands the published tools without asking the server', async () => {
  const view = await mountSection({ externalServers: [DBX] });
  const tree = await view.render();
  const block = byClass(tree, 'cmm-external')[0];
  byClass(block, 'cmm-disclosure')[0].props.onClick();
  const opened = byClass((await view.render()), 'cmm-external')[0];

  assert.deepEqual(byClass(opened, 'cmm-toolName').map(textOf), ['query']);
  assert.deepEqual(byClass(opened, 'cmm-toolDesc').map(textOf), ['Run SQL']);
  assert.equal(view.calls.catalog.length, 0, 'no handshake is opened for a foreign server');
  assert.equal(view.calls.probed.length, 0);
});

await ok('a registered server keeps its live status', async () => {
  const view = await mountSection({
    externalServers: [{
      ...DBX,
      name: 'itom',
      source: 'manager',
      configured: false,
      transport: 'streamable-http',
      endpoint: 'http://1.95.61.129:8078/mcp',
      status: { state: 'connected', toolCount: 2 },
      tools: [],
    }],
  });
  const tree = await view.render();
  const tags = byClass(byClass(tree, 'cmm-external')[0], 'cmm-tag').map(textOf);
  assert.ok(tags.includes('T:externalRegistered'), 'a registration is named as such');
  assert.ok(tags.includes('T:statusConnected'), 'the live status is shown');
});

await ok('Refresh re-reads the report', async () => {
  const view = await mountSection({ externalServers: [DBX] });
  const tree = await view.render();
  const before = view.calls.external.length;
  const refresh = buttonWithText(tree, 'T:refreshTools');
  assert.ok(refresh, 'the block offers Refresh');
  refresh.props.onClick();
  await view.render();
  assert.equal(view.calls.external.length, before + 1);
});

await ok('a failed read is reported instead of hiding the block', async () => {
  const view = await mountSection({ external: () => { throw new Error('external HTTP 502'); } });
  const tree = await view.render();
  assert.ok(byClass(tree, 'cmm-external')[0], 'the block still renders');
  const alert = byClass(tree, 'cmm-msg cmm-msg--error').map(textOf).join(' ');
  assert.ok(alert.includes('external HTTP 502'), alert);
});

console.log('\n' + passed + ' assertions passed');
