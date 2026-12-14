/**
 * Regression test for the left-column entry.
 *
 * The manager page lives in Settings, and the left column carries a row for it
 * ("MCP servers", above the Workspace section) that opens the same page in the
 * centre. The row and the page are two registrations under one id, because the
 * row's click selects a `main` panel by that id: if the two ids drift apart the
 * click lands nowhere.
 *
 * client.js is a loader-registered bundle, so the file is evaluated in a VM with
 * a minimal `window.__ModuleLoader__`, a React stub, and a slots stub that
 * records what `apply` registers.
 *
 * Run: node test/sidebar-entry.test.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SRC = new URL('../custom-mcp-manager/client.js', import.meta.url);
const src = readFileSync(SRC, 'utf8');

/** Just enough React for one render pass: createElement, Fragment, inert hooks. */
const React = {
  Fragment: Symbol('Fragment'),
  createElement(type, props, ...children) {
    return { type, props: props || {}, children: children.flat() };
  },
  useState(initial) {
    return [typeof initial === 'function' ? initial() : initial, () => {}];
  },
  useEffect() {},
  useCallback(fn) {
    return fn;
  },
};

function loadPlugin() {
  let captured = null;
  const sandbox = {
    console,
    window: {
      __ModuleLoader__: {
        load(def) {
          captured = def;
        },
      },
    },
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(src, sandbox, { filename: 'client.js' });
  assert.ok(captured, 'the bundle registers itself with __ModuleLoader__');
  assert.equal(captured.id, 'dsh-kjsjs-mcp');
  return captured.factory(name => {
    if (name === 'react') return React;
    throw new Error('unexpected require: ' + name);
  });
}

const registrations = [];
const ctx = {
  effect() {
    return () => {};
  },
  locale: {
    register() {},
    bind: () => key => 'T:' + key,
  },
  slots: {
    // Stand in for a shell that declares every slot the plugin asks for.
    inject(key, callback) {
      callback();
    },
    register(spec, component) {
      registrations.push({ spec, component });
      return () => {};
    },
  },
  remote: { settings: {}, mcpManager: {} },
};

const plugin = loadPlugin();
plugin.apply(ctx);

const bySlot = slot => registrations.find(r => r.spec.name === slot);

let passed = 0;
const ok = (label, fn) => { fn(); passed += 1; console.log('  ok  ' + label); };

function walk(node, visit) {
  if (node == null || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const child of node) walk(child, visit);
    return;
  }
  visit(node);
  for (const child of node.children || []) walk(child, visit);
}

function nodes(root, predicate) {
  const found = [];
  walk(root, node => { if (predicate(node)) found.push(node); });
  return found;
}

const textOf = node => (node.children || []).filter(c => typeof c === 'string' || typeof c === 'number').join('');

ok('the settings section is still registered', () => {
  const settings = bySlot('settings.section');
  assert.ok(settings, 'settings.section registration');
  assert.equal(settings.spec.id, 'custom-mcp');
  assert.deepEqual(Object.keys(settings.spec.inject()).sort(), ['ops', 't']);

  const rendered = settings.component(settings.spec.inject());
  const titles = nodes(rendered, n => n.props && n.props.className === 'cmm-title');
  assert.equal(titles.length, 1);
  assert.equal(textOf(titles[0]), 'T:title');
});

ok('a sidebar row is registered in the left column', () => {
  const row = bySlot('sidebar.panellist');
  assert.ok(row, 'sidebar.panellist registration');
  assert.equal(row.spec.id, 'custom-mcp');
  assert.equal(row.spec.order, 90);
  assert.equal(row.spec.locale, 'custom-mcp');
  assert.equal(row.spec.label(), 'T:nav');

  const glyph = row.component({ size: 16 });
  assert.equal(glyph.type, 'svg');
  assert.equal(glyph.props.width, 16);
  // Drawn with currentColor so the row's own state colours the glyph.
  assert.equal(nodes(glyph, n => n.props && n.props.stroke === 'currentColor').length > 0, true);
});

ok('the row and its page share one id', () => {
  const row = bySlot('sidebar.panellist');
  const page = bySlot('main');
  assert.ok(page, 'main registration');
  assert.equal(page.spec.key, row.spec.id, 'selectPanel(id) must find the main cell');
});

ok('the page renders the manager section inside the page shell', () => {
  const page = bySlot('main');
  const injected = page.spec.inject();
  assert.equal(typeof injected.ops.loadConfig, 'function');
  assert.equal(typeof injected.t, 'function');

  const rendered = page.component(injected);
  assert.equal(rendered.props.className, 'cmm-page');
  const inner = rendered.children[0];
  assert.equal(inner.props.className, 'cmm-pageInner');
  const section = inner.children[0];
  assert.equal(typeof section.type, 'function', 'the section component is mounted');
  assert.equal(section.props.ops, injected.ops);
  assert.equal(section.props.t, injected.t);
  assert.equal(nodes(section.type(section.props), n => n.props && n.props.className === 'cmm-section').length, 1);
});

ok('an undeclared seat registers nothing and does not throw', () => {
  registrations.length = 0;
  const bare = {
    effect: () => () => {},
    locale: { register() {}, bind: () => key => key },
    slots: { inject: () => () => {}, register: () => { throw new Error('must not register'); } },
    remote: { settings: {}, mcpManager: {} },
  };
  assert.doesNotThrow(() => plugin.apply(bare));
  assert.equal(registrations.length, 0);
});

console.log('\n' + passed + ' assertions passed');
