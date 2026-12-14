/**
 * Regression test for the catalog panel.
 *
 * client.js is a loader bundle, so this evaluates it in a VM with a tiny React
 * (hooks kept between renders) and drives the section with a stubbed `ops`. It
 * covers what the panel does with the Host's answers: paint a cached catalog,
 * follow a stale one with `wait`, force a re-read from Refresh, and say so when
 * the catalog and the live tool count disagree.
 *
 * Run: node test/tool-panel.test.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SRC = new URL('../custom-mcp-manager/client.js', import.meta.url);
const src = readFileSync(SRC, 'utf8');

const TOOLS = [
  { name: 'alpha', description: 'First tool' },
  { name: 'beta', description: 'Second tool' },
];

/** A React stub whose hooks survive re-renders, which is all the section needs. */
function createReact() {
  const components = new WeakMap();
  let active = null;
  const React = {
    Fragment: Symbol('Fragment'),
    createElement(type, props, ...children) { return { type, props: props || {}, children: children.flat() }; },
    useState(initial) {
      const store = active;
      const index = store.cursor++;
      if (!(index in store.state)) store.state[index] = typeof initial === 'function' ? initial() : initial;
      return [store.state[index], (next) => {
        store.state[index] = typeof next === 'function' ? next(store.state[index]) : next;
        store.dirty = true;
      }];
    },
    useEffect(fn) {
      const store = active;
      const index = store.cursor++;
      if (!store.effects.has(index)) store.effects.set(index, fn);
    },
    useCallback(fn) { return fn; },
  };

  /** Render one component, letting effects and their promises settle, until it stops changing. */
  async function render(component, props) {
    let tree;
    for (let pass = 0; pass < 8; pass += 1) {
      const store = components.get(component) || { state: [], effects: new Map(), ran: new Set(), cursor: 0, dirty: false };
      components.set(component, store);
      store.cursor = 0;
      store.dirty = false;
      active = store;
      tree = component(props);
      active = null;
      for (const [index, effect] of store.effects) {
        if (store.ran.has(index)) continue;
        store.ran.add(index);
        effect();
      }
      await new Promise(resolve => setImmediate(resolve));
      await new Promise(resolve => setImmediate(resolve));
      if (!store.dirty) break;
    }
    return tree;
  }

  return { React, render };
}

function loadPlugin(React) {
  let captured = null;
  const sandbox = {
    console,
    window: {
      __ModuleLoader__: {
        load(def) { captured = def; },
      },
    },
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(src, sandbox, { filename: 'client.js' });
  assert.ok(captured, 'the bundle registers itself with __ModuleLoader__');
  return captured.factory(name => {
    if (name === 'react') return React;
    throw new Error('unexpected require: ' + name);
  });
}

function walk(node, visit) {
  if (node == null || typeof node !== 'object') return;
  if (Array.isArray(node)) { for (const child of node) walk(child, visit); return; }
  visit(node);
  for (const child of node.children || []) walk(child, visit);
}

function nodes(root, predicate) {
  const found = [];
  walk(root, predicate && ((node) => { if (predicate(node)) found.push(node); }));
  return found;
}

const textOf = node => (node.children || []).filter(c => typeof c === 'string' || typeof c === 'number').join('');
const byClass = (root, name) => nodes(root, node => node.props && node.props.className === name);
const buttonWithText = (root, text) => nodes(root, node => node.type === 'button'
  && node.props && typeof node.props.className === 'string'
  && node.props.className.indexOf('cmm-btn') >= 0
  && textOf(node) === text)[0];

let passed = 0;
const ok = async (label, fn) => { await fn(); passed += 1; console.log('  ok  ' + label); };

/** A section renderer with stubbed Remote operations. */
async function mount(options) {
  const { React, render } = createReact();
  const plugin = loadPlugin(React);
  const registrations = [];
  const ctx = {
    effect: () => () => {},
    locale: { register() {}, bind: () => key => 'T:' + key },
    slots: {
      inject(key, callback) { callback(); },
      register(spec, component) { registrations.push({ spec, component }); return () => {}; },
    },
    remote: { settings: {}, mcpManager: {} },
  };
  plugin.apply(ctx);
  const section = registrations.find(entry => entry.spec.name === 'settings.section');

  const calls = [];
  const restarted = [];
  const ops = {
    async loadConfig() {
      return { ns: 'custom-mcp-manager', revision: 1, servers: { demo: { url: 'http://h/mcp', headers: {}, enabled: true } } };
    },
    watch(onList) {
      onList(options.views || []);
      return () => {};
    },
    async catalog(server, catalogOptions) {
      calls.push({ server, options: catalogOptions });
      const stale = catalogOptions && catalogOptions.wait ? (options.staleAfterWait || false) : !!options.stale;
      return { server, tools: TOOLS, at: 1700000000000, stale };
    },
    async probe() { throw new Error('the probe fallback must not run when the route answers'); },
    async restart(name) { restarted.push(name); },
  };
  const tree = await render(section.component, { ops, t: key => 'T:' + key });
  return { tree, render: () => render(section.component, { ops, t: key => 'T:' + key }), calls, restarted, ops };
}

await ok('a cached catalog paints the tools with their descriptions', async () => {
  const view = await mount({ views: [] });
  const rows = byClass(view.tree, 'cmm-row');
  assert.equal(rows.length, 1);

  const disclosure = byClass(view.tree, 'cmm-disclosure')[0];
  disclosure.props.onClick();
  const tree = await view.render();

  assert.deepEqual(view.calls[0], { server: 'demo', options: undefined });
  assert.deepEqual(byClass(tree, 'cmm-toolName').map(textOf), ['alpha', 'beta']);
  assert.deepEqual(byClass(tree, 'cmm-toolDesc').map(textOf), ['First tool', 'Second tool']);
  assert.equal(byClass(tree, 'cmm-toolsNote').map(textOf).some(text => text.indexOf('T:toolsCached') === 0), true);
});

await ok('Refresh forces a re-read instead of serving the cache', async () => {
  const view = await mount({ views: [] });
  byClass(view.tree, 'cmm-disclosure')[0].props.onClick();
  const opened = await view.render();
  const refresh = buttonWithText(opened, 'T:refreshTools');
  assert.ok(refresh, 'the footer offers Refresh');

  refresh.props.onClick();
  await view.render();
  assert.equal(view.calls[1].server, 'demo');
  assert.equal(view.calls[1].options && view.calls[1].options.refresh, true);
});

await ok('a stale catalog is followed by a waiting re-read', async () => {
  const view = await mount({ views: [], stale: true });
  byClass(view.tree, 'cmm-disclosure')[0].props.onClick();
  await view.render();
  assert.equal(view.calls.length, 2);
  assert.equal(view.calls[0].options, undefined);
  assert.equal(view.calls[1].options && view.calls[1].options.wait, true);
});

await ok('a catalog and a live count that disagree offer Restart', async () => {
  const view = await mount({ views: [{ name: 'demo', status: { state: 'connected', toolCount: 1 } }] });
  byClass(view.tree, 'cmm-disclosure')[0].props.onClick();
  const tree = await view.render();

  const note = byClass(tree, 'cmm-toolsNote').map(textOf).find(text => text === 'T:toolsDrift');
  assert.ok(note, 'the drift notice is shown');
  const restart = buttonWithText(tree, 'T:restart');
  assert.ok(restart, 'the notice offers Restart');
  restart.props.onClick();
  await view.render();
  assert.deepEqual(view.restarted, ['demo']);
});

await ok('matching counts show no drift notice', async () => {
  const view = await mount({ views: [{ name: 'demo', status: { state: 'connected', toolCount: 2 } }] });
  byClass(view.tree, 'cmm-disclosure')[0].props.onClick();
  const tree = await view.render();
  assert.equal(byClass(tree, 'cmm-toolsNote').map(textOf).includes('T:toolsDrift'), false);
});

console.log('\n' + passed + ' assertions passed');
