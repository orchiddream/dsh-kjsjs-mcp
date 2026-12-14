/**
 * Regression test for the Add/Edit editor.
 *
 * Both dialogs now show the main fields as a form and the complete entry as
 * JSON at the same time, so fields the form has no input for stay visible, and
 * a valid JSON edit flows back into the form. This drives that through the VM
 * harness: open, edit either pane, save, and check what reaches the Host.
 *
 * Run: node test/editor.test.mjs
 */
import assert from 'node:assert/strict';
import {
  byClass, byPlaceholder, buttonWithText, modalBody, modalFooter, modalNode, mountSection, textOf,
} from '../test-support/render.mjs';

let passed = 0;
const ok = async (label, fn) => { await fn(); passed += 1; console.log('  ok  ' + label); };

const URL_PLACEHOLDER = 'http://127.0.0.1:3000/mcp';
const HEADERS_PLACEHOLDER = 'Authorization: Bearer ...';
const NAME_PLACEHOLDER = 'my-server';

const httpServer = {
  transport: 'streamable-http',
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

/** Open the editor for one server and return its modal element after a re-render. */
async function edit(view, name) {
  const button = buttonWithText(view.tree, 'T:edit');
  assert.ok(button, 'the row offers Edit');
  button.props.onClick();
  const tree = await view.render();
  const modal = modalNode(tree);
  assert.ok(modal, 'the editor opened');
  assert.equal(modal.props.title, 'T:editTitle \u00b7 ' + (name || 'demo'));
  return modal;
}

/** The full-entry JSON textarea: the only `cmm-code` input in the editor body. */
const jsonField = modal => byClass(modalBody(modal), 'cmm-input cmm-code')[0];

await ok('Edit shows the main fields and the all-fields JSON at once', async () => {
  const view = await mountSection({ servers: { demo: httpServer }, views: [] });
  const modal = await edit(view);
  const body = modalBody(modal);

  const name = byPlaceholder(body, NAME_PLACEHOLDER);
  assert.equal(name.props.value, 'demo');
  assert.equal(name.props.disabled, true, 'the key of an existing server is not editable');
  assert.equal(byPlaceholder(body, URL_PLACEHOLDER).props.value, 'http://h/mcp');
  assert.equal(byPlaceholder(body, HEADERS_PLACEHOLDER).props.value, 'A: b');

  const parsed = JSON.parse(jsonField(modal).props.value);
  assert.equal(parsed.toolCallTimeoutMs, 120000, 'fields the form cannot show are in the JSON');
  assert.deepEqual(parsed.reconnect, { attempts: 2 });
  assert.ok(byClass(body, 'cmm-hint').map(textOf).some(text => text.indexOf('toolCallTimeoutMs') >= 0),
    'the form names the fields it does not edit');
});

await ok('a valid JSON edit flows back into the form', async () => {
  const view = await mountSection({ servers: { demo: httpServer }, views: [] });
  let modal = await edit(view);

  jsonField(modal).props.onChange({
    target: { value: JSON.stringify({ transport: 'streamable-http', url: 'http://new/mcp', toolCallTimeoutMs: 5 }, null, 2) },
  });
  let tree = await view.render();
  modal = modalNode(tree);
  jsonField(modal).props.onBlur();
  tree = await view.render();
  modal = modalNode(tree);

  assert.equal(byPlaceholder(modalBody(modal), URL_PLACEHOLDER).props.value, 'http://new/mcp');

  const save = buttonWithText(modalFooter(modal), 'T:save');
  await save.props.onClick();
  await view.render();
  assert.equal(view.calls.saved.length, 1);
  assert.equal(view.calls.saved[0].name, 'demo');
  assert.equal(view.calls.saved[0].entry.url, 'http://new/mcp');
  assert.equal(view.calls.saved[0].entry.toolCallTimeoutMs, 5);
});

await ok('invalid JSON reports inline and leaves the form alone', async () => {
  const view = await mountSection({ servers: { demo: httpServer }, views: [] });
  let modal = await edit(view);

  jsonField(modal).props.onChange({ target: { value: '{broken' } });
  let tree = await view.render();
  modal = modalNode(tree);
  jsonField(modal).props.onBlur();
  tree = await view.render();
  modal = modalNode(tree);

  const errors = byClass(modalBody(modal), 'cmm-msg cmm-msg--error').map(textOf);
  assert.equal(errors.length, 1);
  assert.ok(errors[0].length > 0);
  assert.equal(byPlaceholder(modalBody(modal), URL_PLACEHOLDER).props.value, 'http://h/mcp');
});

await ok('Save keeps the fields the form has no input for', async () => {
  const view = await mountSection({ servers: { demo: httpServer }, views: [] });
  let modal = await edit(view);

  byPlaceholder(modalBody(modal), URL_PLACEHOLDER).props.onChange({ target: { value: 'http://other/mcp' } });
  const tree = await view.render();
  modal = modalNode(tree);

  // The form edit rewrote the JSON pane, so the two never disagree.
  assert.equal(JSON.parse(jsonField(modal).props.value).url, 'http://other/mcp');
  assert.equal(JSON.parse(jsonField(modal).props.value).toolCallTimeoutMs, 120000);

  await buttonWithText(modalFooter(modal), 'T:save').props.onClick();
  await view.render();

  const saved = view.calls.saved[0].entry;
  assert.equal(saved.url, 'http://other/mcp');
  assert.equal(saved.transport, 'streamable-http');
  assert.equal(saved.toolCallTimeoutMs, 120000);
  assert.deepEqual(saved.reconnect, { attempts: 2 });
  assert.equal(saved.headers.A, 'b');
});

await ok('a stdio entry edits its command in the JSON, not the URL field', async () => {
  const view = await mountSection({ servers: { dbx: stdioServer }, views: [] });
  const modal = await edit(view, 'dbx');
  const body = modalBody(modal);

  assert.equal(byPlaceholder(body, URL_PLACEHOLDER), undefined, 'no URL input for a stdio server');
  assert.equal(byPlaceholder(body, HEADERS_PLACEHOLDER), undefined);
  assert.ok(byClass(body, 'cmm-hint').map(textOf).includes('T:stdioHint'));

  const parsed = JSON.parse(jsonField(modal).props.value);
  assert.equal(parsed.command, 'npx');
  assert.deepEqual(parsed.args, ['-y', 'pkg']);
});

await ok('Add opens the same editor empty, and offers the batch importer', async () => {
  const view = await mountSection({ servers: {}, views: [] });
  const add = buttonWithText(view.tree, 'T:add');
  assert.ok(add, 'the empty state offers Add');
  add.props.onClick();
  let tree = await view.render();
  let modal = modalNode(tree);

  assert.equal(modal.props.title, 'T:createTitle');
  assert.equal(byPlaceholder(modalBody(modal), NAME_PLACEHOLDER).props.disabled, false);
  assert.equal(JSON.parse(jsonField(modal).props.value).transport, 'streamable-http');

  const batch = buttonWithText(modalFooter(modal), 'T:batchImport');
  assert.ok(batch, 'the add editor offers the batch importer');
  batch.props.onClick();
  tree = await view.render();
  modal = modalNode(tree);
  assert.equal(modal.props.title, 'T:importTitle');
});

console.log('\n' + passed + ' assertions passed');
