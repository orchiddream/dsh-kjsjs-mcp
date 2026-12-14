/**
 * Rendering harness for the client bundle.
 *
 * client.js is a loader-registered bundle, not a module with exports, so the
 * tests evaluate it in a VM with a React stub whose hooks survive re-renders,
 * then drive the section through stubbed Remote operations. Both the catalog
 * panel and the Add/Edit editor use this. It lives outside `test/` so the test
 * runner does not treat it as a test file.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SRC = new URL('../client.js', import.meta.url);

/** The catalog every stubbed route returns unless a test overrides it. */
export const TOOLS = [
  { name: 'alpha', description: 'First tool' },
  { name: 'beta', description: 'Second tool' },
];

/** A React stub whose hooks survive re-renders, which is all the section needs. */
export function createReact() {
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
      // A catalog rejection is answered by a probe, so one render can trail two
      // promise hops behind the click that started it.
      await new Promise(resolve => setImmediate(resolve));
      if (!store.dirty) break;
    }
    return tree;
  }

  return { React, render };
}

/** Evaluate the bundle and return its plugin definition. */
export function loadPlugin(React, globals = {}) {
  let captured = null;
  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    ...globals,
    window: {
      __ModuleLoader__: {
        load(def) { captured = def; },
      },
    },
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(readFileSync(SRC, 'utf8'), sandbox, { filename: 'client.js' });
  assert.ok(captured, 'the bundle registers itself with __ModuleLoader__');
  return captured.factory(name => {
    if (name === 'react') return React;
    throw new Error('unexpected require: ' + name);
  });
}

export function walk(node, visit) {
  if (node == null || typeof node !== 'object') return;
  if (Array.isArray(node)) { for (const child of node) walk(child, visit); return; }
  visit(node);
  for (const child of node.children || []) walk(child, visit);
}

export function nodes(root, predicate) {
  const found = [];
  if (predicate) walk(root, (node) => { if (predicate(node)) found.push(node); });
  return found;
}

export const textOf = node => (node.children || []).filter(c => typeof c === 'string' || typeof c === 'number').join('');

export const byClass = (root, name) => nodes(root, node => node.props && node.props.className === name);

/** The modal currently rendered, or undefined. Modals are components, so this finds the element, not its output. */
export const modalNode = root => nodes(root, node => typeof node.type === 'function' && node.type.name === 'Modal')[0];

/** The body children of a modal element. */
export const modalBody = modal => modal.children || [];

/** The footer elements of a modal element. */
export const modalFooter = modal => modal.props.footer || [];

/** An input/textarea inside a rendered subtree, found by its placeholder. */
export const byPlaceholder = (root, placeholder) => nodes(root, node => node.props && node.props.placeholder === placeholder)[0];

/** A button whose text is exactly `text`. */
export const buttonWithText = (root, text) => nodes(root, node => node.type === 'button'
  && node.props && typeof node.props.className === 'string'
  && node.props.className.indexOf('cmm-btn') >= 0
  && textOf(node) === text)[0];

/** A Form/JSON tab button by its label. */
export const tabButton = (root, text) => nodes(root, node => node.type === 'button'
  && node.props && typeof node.props.className === 'string'
  && node.props.className.indexOf('cmm-tab') === 0
  && textOf(node) === text)[0];

/**
 * Render the settings section with stubbed Remote operations.
 * @param spec.servers - the configured server map.
 * @param spec.views - the manager's status list delivered to `watch`.
 * @param spec.catalog - override the catalog answer.
 * @returns the tree, a re-render, and the recorded calls.
 */
export async function mountSection(spec = {}) {
  const { React, render } = createReact();
  // The composer sources are registered by apply with its own ops, so the
  // read-only report has to answer through the sandbox's fetch as well.
  const fetchStub = async (url) => {
    if (String(url).split('?')[0] === '/dsh-kjsjs-mcp/external') {
      return { ok: true, status: 200, json: async () => ({ servers: spec.externalServers || [] }) };
    }
    throw new Error('unexpected fetch: ' + url);
  };
  const plugin = loadPlugin(React, { fetch: fetchStub });
  const registrations = [];
  const decorations = [];
  const issuedCommands = [];
  const sources = [];
  const insertedReferences = [];
  const inputStub = {
    addReferences(references) { insertedReferences.push(...references); return true; },
    insertReference() { return true; },
    setDraft() {},
    focus() {},
  };
  const liveSession = {
    async command(line) {
      issuedCommands.push(line);
      return { ok: true, value: { matched: true } };
    },
  };
  const ctx = {
    /** Run the registration the way Cordis would, and keep its disposer. */
    effect(fn) {
      const dispose = fn();
      return typeof dispose === 'function' ? dispose : () => {};
    },
    locale: { register() {}, bind: () => key => 'T:' + key },
    slots: {
      inject(key, callback) { callback(); },
      register(registration, component) { registrations.push({ spec: registration, component }); return () => {}; },
    },
    commandUi: {
      register() { return () => {}; },
      decorate(decoration) { decorations.push(decoration); return () => {}; },
      dismiss() {},
    },
    sessions: {
      binding() {
        return {
          session: liveSession,
          ctx: {
            get(name) {
              return name === 'conversation' ? { input: { for: () => inputStub } } : undefined;
            },
          },
        };
      },
    },
    inputTriggers: {
      registerSource(source) { sources.push(source); return () => {}; },
    },
    remote: {
      settings: {
        async describe() {
          return {
            namespaces: [{
              ns: 'custom-mcp-manager',
              revision: 1,
              schema: { properties: { servers: {} } },
              value: { servers },
            }],
          };
        },
        async mutate() { return { ok: true, value: {} }; },
      },
      mcpManager: {},
    },
  };
  ctx.inject = (deps, callback) => { callback(ctx); return () => {}; };
  plugin.apply(ctx);
  const section = registrations.find(entry => entry.spec.name === 'settings.section');
  assert.ok(section, 'the settings section is registered');

  const servers = spec.servers || { demo: { url: 'http://h/mcp', headers: {}, enabled: true } };
  const calls = { catalog: [], saved: [], savedMany: [], restarted: [], removed: [], toggled: [], probed: [], external: [] };
  const ops = {
    async loadConfig() { return { ns: 'custom-mcp-manager', revision: 1, servers }; },
    watch(onList) {
      onList(spec.views || []);
      return () => {};
    },
    async catalog(server, options) {
      calls.catalog.push({ server, options });
      if (spec.catalog) return spec.catalog(server, options);
      const stale = options && options.wait ? !!spec.staleAfterWait : !!spec.stale;
      return { server, tools: TOOLS, at: 1700000000000, stale };
    },
    async probe(name) {
      calls.probed.push(name);
      if (spec.probe) return spec.probe(name);
      throw new Error('the probe fallback must not run when the route answers');
    },
    /** The read-only report from other sources; the section reads it once on mount. */
    async external() {
      calls.external.push(true);
      if (spec.external) return spec.external();
      return spec.externalServers || [];
    },
    async save(name, entry) { calls.saved.push({ name, entry }); },
    async saveMany(map) { calls.savedMany.push(map); },
    async remove(name) { calls.removed.push(name); },
    async setEnabled(name, enabled) { calls.toggled.push({ name, enabled }); },
    async restart(name) { calls.restarted.push(name); },
  };

  const props = { ops, t: key => 'T:' + key };
  const tree = await render(section.component, props);
  return {
    tree,
    render: () => render(section.component, props),
    ops,
    calls,
    servers,
    decorations,
    issuedCommands,
    sources,
    insertedReferences,
    plugin,
  };
}
