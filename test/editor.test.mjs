/**
 * Regression test for the Add/Edit editor.
 *
 * Both dialogs use one editor: a Form tab with the main fields and a JSON tab
 * that always holds the complete entry, so a field the form has no input for is
 * still visible and editable. This drives that through the VM harness: open,
 * switch tabs, edit either pane, save, and check what reaches the Host.
 *
 * Run: node test/editor.test.mjs
 */
import assert from 'node:assert/strict';
import {
  byClass, byPlaceholder, buttonWithText, modalBody, modalFooter, modalNode, mountSection, nodes, tabButton, textOf,
} from '../test-support/render.mjs';

let passed = 0;
const ok = async (label, fn) => { await fn(); passed += 1; console.log('  ok  ' + label); };

const URL_PLACEHOLDER = 'http://127.0.0.1:3000/mcp';
const HEADERS_PLACEHOLDER = 'Authorization: Bearer ...';
const NAME_PLACEHOLDER = 'my-server';
const TIMEOUT_PLACEHOLDER = '30000';

const httpServer = {
  transport: 'streamable-http',
  type: 'http',
  url: 'http://h/mcp',
  headers: { A: 'b' },
  enabled: true,
  toolCallTimeoutMs: 120000,
  reconnect: { attempts: 2 },
};

const stdioServer = {
  transport: 'stdio',
  command: 'npx',
  args: ['-y', 'pkg'],
  enabled: true,
};

/** Open the editor for one server. */
async function edit(view, name) {
  const button = buttonWithText(view.tree, 'T:edit');
  assert.ok(button, 'the row offers Edit');
  button.props.onClick();
  return reedit(view, name);
}

/** Re-read the modal after a render. */
async function reedit(view, name) {
  const tree = await view.render();
  const modal = modalNode(tree);
  assert.ok(modal, 'the editor opened');
  assert.equal(modal.props.title, 'T:editTitle \u00b7 ' + (name || 'demo'));
  return modal;
}

/** Switch panes and return the modal after the re-render. */
async function tab(view, label) {
  const button = tabButton(modalBody(modalNode(await view.render())), label);
  assert.ok(button, 'the tab ' + label + ' exists');
  button.props.onClick();
  const tree = await view.render();
  return modalNode(tree);
}

/** The complete-entry JSON textarea (the only `cmm-code` field with 16 rows). */
const jsonField = modal => nodes(modalBody(modal), node => node.props
  && node.props.className === 'cmm-input cmm-code' && node.props.rows === 16)[0];

/** The advanced block's toggle. */
const advancedToggle = modal => byClass(modalBody(modal), 'cmm-advToggle')[0];

/** The transport select. */
const transportSelect = modal => nodes(modalBody(modal), node => node.type === 'select')[0];

/** The enabled switch. */
const enabledSwitch = modal => nodes(modalBody(modal), node => typeof node.type === 'function' && node.type.name === 'Toggle')[0];

const activeTab = (modal) => {
  const tabs = nodes(modalBody(modal), node => node.type === 'button' && typeof node.props.className === 'string' && node.props.className.indexOf('cmm-tab ') === 0);
  return tabs.filter(node => node.props.className.indexOf('cmm-tab--on') >= 0).map(textOf);
};

await ok('Edit opens on the Form tab with the main fields', async () => {
  const view = await mountSection({ servers: { demo: httpServer }, views: [] });
  const modal = await edit(view);
  const body = modalBody(modal);

  assert.deepEqual(activeTab(modal), ['T:tabForm']);
  assert.equal(byPlaceholder(body, NAME_PLACEHOLDER).props.value, 'demo');
  assert.equal(byPlaceholder(body, NAME_PLACEHOLDER).props.disabled, true, 'the key of an existing server is not editable');
  assert.equal(transportSelect(modal).props.value, 'streamable-http');
  assert.equal(byPlaceholder(body, URL_PLACEHOLDER).props.value, 'http://h/mcp');
  assert.equal(enabledSwitch(modal).props.checked, true);
  assert.equal(byPlaceholder(body, HEADERS_PLACEHOLDER), undefined, 'advanced starts collapsed');
});

await ok('Advanced reveals the headers and timeout fields', async () => {
  const view = await mountSection({ servers: { demo: httpServer }, views: [] });
  let modal = await edit(view);
  advancedToggle(modal).props.onClick();
  modal = modalNode(await view.render());

  const body = modalBody(modal);
  assert.equal(byPlaceholder(body, HEADERS_PLACEHOLDER).props.value, 'A: b');
  assert.equal(byPlaceholder(body, TIMEOUT_PLACEHOLDER).props.value, '120000');
  assert.ok(byClass(body, 'cmm-advMeta').map(textOf)[0].indexOf('120000') >= 0, 'the collapsed summary names what is set');
});

await ok('the JSON tab holds every stored field', async () => {
  const view = await mountSection({ servers: { demo: httpServer }, views: [] });
  await edit(view);
  const modal = await tab(view, 'T:tabJson');

  assert.deepEqual(activeTab(modal), ['T:tabJson']);
  const parsed = JSON.parse(jsonField(modal).props.value);
  assert.equal(parsed.toolCallTimeoutMs, 120000);
  assert.deepEqual(parsed.reconnect, { attempts: 2 });
  assert.equal(parsed.type, 'http');
  assert.equal(parsed.headers.A, 'b');
});

await ok('a valid JSON edit flows back into the form', async () => {
  const view = await mountSection({ servers: { demo: httpServer }, views: [] });
  await edit(view);
  let modal = await tab(view, 'T:tabJson');

  jsonField(modal).props.onChange({
    target: { value: JSON.stringify({ transport: 'streamable-http', url: 'http://new/mcp', toolCallTimeoutMs: 5 }, null, 2) },
  });
  modal = modalNode(await view.render());
  jsonField(modal).props.onBlur();
  modal = await tab(view, 'T:tabForm');

  assert.equal(byPlaceholder(modalBody(modal), URL_PLACEHOLDER).props.value, 'http://new/mcp');
  advancedToggle(modal).props.onClick();
  modal = modalNode(await view.render());
  assert.equal(byPlaceholder(modalBody(modal), TIMEOUT_PLACEHOLDER).props.value, '5');
});

await ok('invalid JSON reports inline and leaves the form alone', async () => {
  const view = await mountSection({ servers: { demo: httpServer }, views: [] });
  await edit(view);
  let modal = await tab(view, 'T:tabJson');

  jsonField(modal).props.onChange({ target: { value: '{broken' } });
  modal = modalNode(await view.render());
  jsonField(modal).props.onBlur();
  modal = modalNode(await view.render());

  const errors = byClass(modalBody(modal), 'cmm-msg cmm-msg--error').map(textOf);
  assert.equal(errors.length, 1);
  assert.ok(errors[0].length > 0);

  modal = await tab(view, 'T:tabForm');
  assert.equal(byPlaceholder(modalBody(modal), URL_PLACEHOLDER).props.value, 'http://h/mcp');
});

await ok('Save keeps the fields the form has no input for', async () => {
  const view = await mountSection({ servers: { demo: httpServer }, views: [] });
  let modal = await edit(view);

  byPlaceholder(modalBody(modal), URL_PLACEHOLDER).props.onChange({ target: { value: 'http://other/mcp' } });
  modal = modalNode(await view.render());

  await buttonWithText(modalFooter(modal), 'T:save').props.onClick();
  await view.render();

  const saved = view.calls.saved[0].entry;
  assert.equal(saved.url, 'http://other/mcp');
  assert.equal(saved.transport, 'streamable-http');
  assert.equal(saved.type, 'http');
  assert.equal(saved.toolCallTimeoutMs, 120000);
  assert.deepEqual(saved.reconnect, { attempts: 2 });
  assert.equal(saved.headers.A, 'b');
});

await ok('switching the transport moves the entry to command and args', async () => {
  const view = await mountSection({ servers: { demo: httpServer }, views: [] });
  let modal = await edit(view);

  transportSelect(modal).props.onChange({ target: { value: 'stdio' } });
  modal = modalNode(await view.render());
  assert.equal(byPlaceholder(modalBody(modal), URL_PLACEHOLDER), undefined, 'no URL input for a stdio server');
  assert.equal(byPlaceholder(modalBody(modal), 'npx').props.value, '', 'the command field took the URL’s place');

  byPlaceholder(modalBody(modal), 'npx').props.onChange({ target: { value: 'npx' } });
  modal = modalNode(await view.render());
  await buttonWithText(modalFooter(modal), 'T:save').props.onClick();
  await view.render();

  const saved = view.calls.saved[0].entry;
  assert.equal(saved.transport, 'stdio');
  assert.equal(saved.command, 'npx');
  assert.equal('url' in saved, false, 'the HTTP fields are gone');
  assert.equal('headers' in saved, false);
});

await ok('a stdio entry opens with command and args in the form', async () => {
  const view = await mountSection({ servers: { dbx: stdioServer }, views: [] });
  const modal = await edit(view, 'dbx');

  assert.equal(transportSelect(modal).props.value, 'stdio');
  assert.equal(byPlaceholder(modalBody(modal), 'npx').props.value, 'npx');
  const args = byClass(modalBody(modal), 'cmm-input cmm-code')[0];
  assert.equal(args.props.value, '-y\npkg');

  advancedToggle(modal).props.onClick();
  const expanded = modalNode(await view.render());
  assert.equal(byPlaceholder(modalBody(expanded), TIMEOUT_PLACEHOLDER).props.value, '', 'no timeout stored');
  assert.equal(byPlaceholder(modalBody(expanded), HEADERS_PLACEHOLDER), undefined, 'headers are HTTP-only');
});

await ok('Add opens the same editor empty, and offers the batch importer', async () => {
  const view = await mountSection({ servers: {}, views: [] });
  const add = buttonWithText(view.tree, 'T:add');
  assert.ok(add, 'the empty state offers Add');
  add.props.onClick();
  let modal = modalNode(await view.render());

  assert.equal(modal.props.title, 'T:createTitle');
  assert.equal(byPlaceholder(modalBody(modal), NAME_PLACEHOLDER).props.disabled, false);
  assert.deepEqual(activeTab(modal), ['T:tabForm']);

  const batch = buttonWithText(modalFooter(modal), 'T:batchImport');
  assert.ok(batch, 'the add editor offers the batch importer');
  batch.props.onClick();
  modal = modalNode(await view.render());
  assert.equal(modal.props.title, 'T:importTitle');
});

console.log('\n' + passed + ' assertions passed');
