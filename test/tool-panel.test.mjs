/**
 * Regression test for the catalog panel.
 *
 * client.js is a loader bundle, so this drives the section through the VM
 * harness in `test-support/render.mjs` and checks what the panel does with the
 * Host's answers: paint a cached catalog, follow a stale one with `wait`, force
 * a re-read from Refresh, and say so when the catalog and the live tool count
 * disagree.
 *
 * Run: node test/tool-panel.test.mjs
 */
import assert from 'node:assert/strict';
import {
  buttonWithText, byClass, mountSection, textOf,
} from '../test-support/render.mjs';

let passed = 0;
const ok = async (label, fn) => { await fn(); passed += 1; console.log('  ok  ' + label); };

const open = async (spec) => {
  const view = await mountSection(spec);
  byClass(view.tree, 'cmm-disclosure')[0].props.onClick();
  return { view, tree: await view.render() };
};

await ok('a cached catalog paints the tools with their descriptions', async () => {
  const { view, tree } = await open({ views: [] });
  assert.equal(byClass(view.tree, 'cmm-row').length, 1);

  assert.equal(view.calls.catalog.length, 1);
  assert.equal(view.calls.catalog[0].server, 'demo');
  assert.equal(view.calls.catalog[0].options, undefined);
  assert.deepEqual(byClass(tree, 'cmm-toolName').map(textOf), ['alpha', 'beta']);
  assert.deepEqual(byClass(tree, 'cmm-toolDesc').map(textOf), ['First tool', 'Second tool']);
  assert.equal(byClass(tree, 'cmm-toolsNote').map(textOf).some(text => text.indexOf('T:toolsCached') === 0), true);
});

await ok('Refresh forces a re-read instead of serving the cache', async () => {
  const { view, tree } = await open({ views: [] });
  const refresh = buttonWithText(tree, 'T:refreshTools');
  assert.ok(refresh, 'the footer offers Refresh');

  refresh.props.onClick();
  await view.render();
  assert.equal(view.calls.catalog.length, 2);
  assert.equal(view.calls.catalog[1].server, 'demo');
  assert.equal(view.calls.catalog[1].options && view.calls.catalog[1].options.refresh, true);
});

await ok('a stale catalog is followed by a waiting re-read', async () => {
  const { view } = await open({ views: [], stale: true });
  assert.equal(view.calls.catalog.length, 2);
  assert.equal(view.calls.catalog[0].options, undefined);
  assert.equal(view.calls.catalog[1].options && view.calls.catalog[1].options.wait, true);
});

await ok('a catalog and a live count that disagree offer Restart', async () => {
  const { view, tree } = await open({ views: [{ name: 'demo', status: { state: 'connected', toolCount: 1 } }] });

  const note = byClass(tree, 'cmm-toolsNote').map(textOf).find(text => text === 'T:toolsDrift');
  assert.ok(note, 'the drift notice is shown');
  const restart = buttonWithText(tree, 'T:restart');
  assert.ok(restart, 'the notice offers Restart');
  restart.props.onClick();
  await view.render();
  assert.deepEqual(view.calls.restarted, ['demo']);
});

await ok('matching counts show no drift notice', async () => {
  const { tree } = await open({ views: [{ name: 'demo', status: { state: 'connected', toolCount: 2 } }] });
  assert.equal(byClass(tree, 'cmm-toolsNote').map(textOf).includes('T:toolsDrift'), false);
});

await ok('a failed probe leaves a usable panel, also while it refreshes', async () => {
  const view = await mountSection({
    servers: { demo: { url: 'http://h/mcp' } },
    views: [],
    catalog: () => { throw new Error('catalog HTTP 502'); },
    probe: () => ({ ok: false, message: 'spawn failed' }),
  });
  byClass(view.tree, 'cmm-disclosure')[0].props.onClick();
  let tree = await view.render();
  // The error is shown, and the footer still offers Refresh.
  assert.equal(byClass(tree, 'cmm-toolsNote cmm-toolsNote--error').map(textOf).join(' ').includes('spawn failed'), true);

  // A refresh must not blank the panel: it keeps the previous answer visible.
  const refresh = buttonWithText(tree, 'T:refreshTools');
  assert.ok(refresh, 'the footer offers Refresh');
  refresh.props.onClick();
  tree = await view.render();
  assert.equal(byClass(tree, 'cmm-tools').length, 1);
  assert.equal(buttonWithText(tree, 'T:refreshTools') !== undefined, true);
});

console.log('\n' + passed + ' assertions passed');
