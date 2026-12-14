/**
 * Host half of the custom MCP manager bundle.
 *
 * The plugin owns one `servers` config (a profile user-patch entry, so Settings
 * can edit it). On every config change it reconciles the fleet by registering
 * each enabled server with the built-in `ctx.mcpManager`, which mounts the
 * `dsh-mcp-client` instance, connects, and publishes the tools. The client
 * half only writes that config and reads manager status/probe/restart.
 *
 * Alongside the fleet the plugin keeps a tool catalog per server: names with
 * descriptions, fetched by the plugin itself and cached in memory and on disk.
 * The Web UI reads that catalog over a loopback route, so expanding a server
 * row paints from the cache instead of waiting for a fresh `tools/list`
 * handshake, and a restart of DSH starts from the last catalog it wrote.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import z from '@deepseek-ai/schemastery'

/** One managed server entry; flat like the manager's, validated cross-field by the manager. */
const ServerEntrySchema = z.object({
  transport: z.union(['stdio', 'streamable-http']).default('streamable-http'),
  url: z.string().default(''),
  headers: z.dict(String).default({}),
  command: z.string().default(''),
  args: z.array(String).default([]),
  env: z.dict(String).default({}),
  cwd: z.string().default(''),
  enabled: z.boolean().default(true),
  // Deliberately without a default: the manager leaves the whole-attempt budget
  // unset, and imposing one here would time out servers whose initial tool sync
  // is merely slow.
  startupTimeoutMs: z.number().min(1),
})

export const Config = z.object({
  servers: z.dict(ServerEntrySchema).default({}).volatile(),
})

export const inject = ['mcpManager', 'webServer', 'tools']

/**
 * Same-origin catalog the Web UI reads to show tool descriptions.
 *
 * The `mcpManager` Remote only carries tool names, so descriptions — which live
 * in the Host tool registry — reach the page over this route instead. It is
 * read-only, answers loopback clients only, and returns nothing but the tool
 * names and descriptions of the servers this plugin registered.
 */
const TOOLS_ROUTE = '/dsh-kjsjs-mcp/tools'

/** Loopback-only guard: the route has no authentication of its own. */
export function isLoopback(req) {
  const address = req.socket && req.socket.remoteAddress
  return address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1'
}

/**
 * Extract the JSON-RPC response from an MCP reply, which is either plain JSON
 * or an SSE stream whose final `data:` line carries the result.
 */
export function parseMcpBody(text) {
  const trimmed = String(text || '').trim()
  if (!trimmed) return null
  if (trimmed.startsWith('{')) {
    try { return JSON.parse(trimmed) } catch { return null }
  }
  const lines = trimmed.split(/\r?\n/).filter(line => line.startsWith('data:'))
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    try {
      const value = JSON.parse(lines[i].slice(5).trim())
      if (value && (value.result !== undefined || value.error !== undefined)) return value
    } catch { /* keep scanning earlier frames */ }
  }
  return null
}

/** Version of the on-disk catalog shape; a different one is discarded, not migrated. */
export const CATALOG_VERSION = 1

/** A cached catalog younger than this is served without asking the server again. */
export const CATALOG_TTL_MS = 5 * 60_000

/** Upper bounds applied when reading the cache file back. */
const MAX_CACHED_SERVERS = 100
const MAX_CACHED_TOOLS = 500

/** Names the manager accepts, and the only keys the cache keeps. */
const SERVER_NAME_RE = /^[A-Za-z0-9_-]{1,32}$/

/**
 * Where the catalog cache lives.
 *
 * `DSH_HOME` is the user's DSH directory (it already holds `cache/` for other
 * plugins); `DSH_KJSJS_MCP_CATALOG` overrides the whole path, which is what the
 * tests use so they never touch a real profile.
 * @param env - environment to read; defaults to this process's.
 * @returns absolute path of the cache file.
 */
export function catalogFilePath(env = process.env) {
  const override = env.DSH_KJSJS_MCP_CATALOG
  if (override) return override
  const home = env.DSH_HOME || path.join(os.homedir(), '.dsh')
  return path.join(home, 'cache', 'dsh-kjsjs-mcp', 'tool-catalog.json')
}

/** One server's cached catalog. */
function normalizeRecord(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const at = Number(value.at)
  if (!Number.isFinite(at) || at <= 0) return null
  const url = typeof value.url === 'string' ? value.url : ''
  if (!Array.isArray(value.tools)) return null
  const tools = []
  for (const tool of value.tools.slice(0, MAX_CACHED_TOOLS)) {
    if (!tool || typeof tool !== 'object') continue
    if (typeof tool.name !== 'string' || !tool.name) continue
    tools.push({ name: tool.name, description: typeof tool.description === 'string' ? tool.description : '' })
  }
  return { at, url, tools }
}

/**
 * Read one cache file. Anything unrecognized is dropped rather than repaired:
 * a catalog is a cache, so a stale or foreign file only costs one refresh.
 * @param text - file contents.
 * @returns server name → record, empty for an unusable file.
 */
export function parseCatalog(text) {
  let parsed
  try { parsed = JSON.parse(String(text || '')) } catch { return {} }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
  if (parsed.version !== CATALOG_VERSION) return {}
  const servers = parsed.servers
  if (!servers || typeof servers !== 'object' || Array.isArray(servers)) return {}
  const out = {}
  for (const name of Object.keys(servers).slice(0, MAX_CACHED_SERVERS)) {
    if (!SERVER_NAME_RE.test(name)) continue
    const record = normalizeRecord(servers[name])
    if (record) out[name] = record
  }
  return out
}

/** Serialize the cache file for `records` (server name → record). */
export function serializeCatalog(records) {
  const servers = {}
  for (const name of Object.keys(records).slice(0, MAX_CACHED_SERVERS)) {
    if (!SERVER_NAME_RE.test(name)) continue
    const record = normalizeRecord(records[name])
    if (record) servers[name] = record
  }
  return JSON.stringify({ version: CATALOG_VERSION, servers }, null, 2)
}

/**
 * Whether a cached catalog is older than the refresh window.
 * @param at - epoch milliseconds of the last successful fetch.
 * @param now - current time, injectable for tests.
 * @param ttl - freshness window.
 */
export function catalogIsStale(at, now = Date.now(), ttl = CATALOG_TTL_MS) {
  const stamp = Number(at)
  if (!Number.isFinite(stamp) || stamp <= 0) return true
  return now - stamp >= ttl
}

/**
 * Read a server's tools, descriptions included, by asking the endpoint itself.
 *
 * The Host tool registry lists only globally registered tools, so a settings
 * route cannot enumerate a server's tools from it; `tools/list` is the same
 * call the manager's own probe makes, so this costs one connection and returns
 * the descriptions a probe drops.
 *
 * A server whose headers use `${credential:...}` templates is refused instead
 * of reported as tool-less: only the manager can resolve those, and the caller
 * falls back to a probe that does.
 */
async function fetchCatalog(entry) {
  const url = (entry && entry.url) || ''
  if (!url) throw new Error('no endpoint URL is configured for this server')
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
  }
  for (const [key, value] of Object.entries((entry && entry.headers) || {})) {
    // A credential template must be resolved by the manager, not guessed here.
    if (String(value).includes('${credential:')) throw new Error('this server resolves credentials through the manager; use Test to list its tools')
    headers[key] = String(value)
  }

  const call = async (body, sessionId) => {
    const requestHeaders = { ...headers }
    if (sessionId) requestHeaders['Mcp-Session-Id'] = sessionId
    const res = await fetch(url, {
      method: 'POST',
      headers: requestHeaders,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
    })
    if (!res.ok) throw new Error('HTTP ' + res.status)
    return { sessionId: res.headers.get('mcp-session-id') || sessionId, text: await res.text() }
  }

  const init = await call({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'dsh-kjsjs-mcp', version: '1' },
    },
  })
  await call({ jsonrpc: '2.0', method: 'notifications/initialized' }, init.sessionId)
  const listed = await call({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }, init.sessionId)

  const payload = parseMcpBody(listed.text)
  const raw = payload && payload.result && Array.isArray(payload.result.tools) ? payload.result.tools : []
  const tools = raw
    .filter(tool => tool && typeof tool.name === 'string' && tool.name)
    .slice(0, MAX_CACHED_TOOLS)
    .map(tool => ({
      name: tool.name,
      description: typeof tool.description === 'string' ? tool.description : '',
    }))
  tools.sort((a, b) => a.name.localeCompare(b.name))
  return tools
}

/** Delay before the first background refresh of the process. */
const WARM_DELAY_MS = 3_000
/** Extra stagger per server, so a fleet of slow servers is not asked at once. */
const WARM_STAGGER_MS = 1_500
/** Debounce for a status-driven refresh, long enough to coalesce a restart. */
const DRIFT_DELAY_MS = 800

/**
 * In-memory catalog with a debounced, atomic write to disk.
 *
 * One instance per plugin load. Reads never touch the network: a miss is
 * reported to the caller, which decides whether to wait for a refresh. A
 * refresh is deduplicated per server, so a route request, a status change, and
 * the startup warm-up that land together still open one connection.
 * @param ctx - plugin context, for logging.
 */
function createCatalogStore(ctx) {
  /** server name → { at, url, tools }. */
  const records = new Map()
  /** server name → in-flight refresh promise. */
  const refreshes = new Map()
  /** server name → pending background-refresh timer. */
  const timers = new Map()
  const file = catalogFilePath()

  try {
    const text = fs.readFileSync(file, 'utf8')
    for (const [name, record] of Object.entries(parseCatalog(text))) records.set(name, record)
  } catch (error) {
    if (error && error.code !== 'ENOENT') ctx.logger.warn('custom-mcp: ignoring the tool catalog cache: %s', error.message)
  }

  function pendingSave() {
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true })
      const temporary = file + '.tmp'
      fs.writeFileSync(temporary, serializeCatalog(Object.fromEntries(records)))
      fs.renameSync(temporary, file)
    } catch (error) {
      // A cache that cannot be written is still a working cache in memory.
      ctx.logger.warn('custom-mcp: cannot write the tool catalog cache: %s', error && error.message)
    }
  }

  const store = {
    /** The cached record for one server, if any. */
    get(name) { return records.get(name) },
    /** Drop one server's record, for a removed entry or a changed endpoint. */
    drop(name) {
      const timer = timers.get(name)
      if (timer) { clearTimeout(timer); timers.delete(name) }
      if (records.delete(name)) pendingSave()
    },
    /** Every cached server name, for the reconciliation pass. */
    names() { return [...records.keys()] },
    stale(record) { return record ? catalogIsStale(record.at) : true },
    /**
     * Fetch one server's catalog now. Concurrent callers share one attempt.
     * @param name - server key.
     * @param entry - its configuration.
     * @returns the fetched tools, also stored and written to disk.
     */
    refresh(name, entry) {
      const running = refreshes.get(name)
      if (running) return running
      const timer = timers.get(name)
      if (timer) { clearTimeout(timer); timers.delete(name) }
      const attempt = fetchCatalog(entry).then((tools) => {
        records.set(name, { at: Date.now(), url: (entry && entry.url) || '', tools })
        pendingSave()
        return tools
      }).finally(() => { refreshes.delete(name) })
      refreshes.set(name, attempt)
      return attempt
    },
    /**
     * Refresh one server in the background, coalescing rapid requests.
     * @param name - server key.
     * @param entry - its configuration.
     * @param delayMs - debounce window.
     */
    refreshLater(name, entry, delayMs = DRIFT_DELAY_MS) {
      if (refreshes.has(name)) return
      const timer = timers.get(name)
      if (timer) clearTimeout(timer)
      const handle = setTimeout(() => {
        timers.delete(name)
        store.refresh(name, entry).catch((error) => {
          ctx.logger.warn('custom-mcp: refreshing the tool catalog of "%s" failed: %s', name, error && error.message)
        })
      }, delayMs)
      if (typeof handle.unref === 'function') handle.unref()
      timers.set(name, handle)
    },
    /** Cancel pending timers; called when the plugin unloads. */
    dispose() {
      for (const timer of timers.values()) clearTimeout(timer)
      timers.clear()
    },
  }
  return store
}

/**
 * Detach one entry from its frozen config snapshot. The manager's `register`
 * parses the entry through its own schema, which assigns defaults into nested
 * objects; a frozen `headers` map from the volatile snapshot would throw
 * "Cannot assign to read only property". A JSON round-trip also drops
 * `undefined` members so the manager's defaults apply.
 *
 * Empty fields are dropped too: the plugin's schema fills every transport's
 * members, so a Streamable HTTP entry would otherwise carry `command: ''`,
 * `args: []`, `cwd: ''` into the manager's cross-transport validation.
 * @param entry - one server config entry.
 * @returns a plain, writable copy holding only the fields the user set.
 */
export function detach(entry) {
  const copy = JSON.parse(JSON.stringify(entry))
  for (const key of Object.keys(copy)) {
    const value = copy[key]
    const empty = value === undefined
      || value === ''
      || (Array.isArray(value) && value.length === 0)
      || (value !== null && typeof value === 'object' && Object.keys(value).length === 0)
    if (empty) delete copy[key]
  }
  return copy
}

/** Human labels for the manager's connection states, used by the `/mcp` command. */
const STATE_LABELS = {
  connected: '已连接',
  connecting: '连接中',
  reconnecting: '重连中',
  disabled: '已停用',
  failed: '失败',
  closed: '已关闭',
  'waiting-credentials': '等待凭据',
  'waiting-authorization': '等待授权',
}

/** Label one entry's transport. */
function transportLabel(entry) {
  return entry && entry.transport === 'stdio' ? 'stdio' : 'Streamable HTTP'
}

/** Render one entry's endpoint: a URL, or a stdio command line. */
function endpointLabel(entry) {
  if (!entry) return ''
  if (entry.transport === 'stdio') {
    const args = Array.isArray(entry.args) && entry.args.length > 0 ? ' ' + entry.args.join(' ') : ''
    return `${entry.command || ''}${args}`.trim()
  }
  return entry.url || ''
}

/** At most this many tools are spelled out by one `/mcp <name>` reply. */
const COMMAND_TOOL_LIMIT = 40

/**
 * Render one `/mcp` invocation for the transcript.
 *
 * With no argument it lists the enabled servers; with a server name it shows
 * that server's connection state and the tools the catalog already knows.
 * @param rawInput - the text after the command name.
 * @param servers - configured entries, keyed by server name.
 * @param statusFor - reads one server's live status, if the manager knows it.
 * @param toolsFor - reads one server's cached catalog tools, if any.
 * @returns the command result the registry settles.
 */
export function renderMcpCommand(rawInput, servers, statusFor, toolsFor) {
  const entries = Object.entries(servers || {}).sort(([left], [right]) => left.localeCompare(right))
  const enabled = entries.filter(([, entry]) => entry && entry.enabled !== false)
  const name = String(rawInput || '').trim()

  if (name === '') {
    if (enabled.length === 0) {
      return { kind: 'success', text: '还没有启用的 MCP 服务器。先在「MCP 服务器」页添加并启用。' }
    }
    const lines = enabled.map(([server, entry]) => {
      const status = statusFor(server)
      const tools = toolsFor(server)
      const state = status && STATE_LABELS[status.state] ? STATE_LABELS[status.state] : '未知'
      const count = status && Number.isFinite(Number(status.toolCount)) ? Number(status.toolCount) : tools && tools.length
      return `- ${server} · ${transportLabel(entry)} · ${state}${Number.isFinite(count) ? ` · ${count} 个工具` : ''}`
    })
    return {
      kind: 'success',
      text: [`已启用 ${enabled.length} 台 MCP 服务器：`, ...lines, '', '查看某台的详情：/mcp <名称>'].join('\n'),
    }
  }

  const entry = (servers || {})[name]
  if (!entry) {
    const known = enabled.map(([server]) => server)
    return {
      kind: 'error',
      text: `没有名为「${name}」的 MCP 服务器。`
        + (known.length > 0 ? `可用：${known.join('、')}` : '当前没有启用的服务器。'),
    }
  }

  const status = statusFor(name)
  const tools = toolsFor(name)
  const state = entry.enabled === false
    ? '已停用'
    : status && STATE_LABELS[status.state] ? STATE_LABELS[status.state] : '未知'
  const lines = [
    `MCP 服务器 ${name}`,
    `传输：${transportLabel(entry)}`,
    `地址：${endpointLabel(entry) || '—'}`,
    `状态：${state}`,
  ]
  if (!tools) {
    lines.push('工具：还没有缓存，在「MCP 服务器」页展开该服务器或点「刷新」后再试。')
  } else if (tools.length === 0) {
    lines.push('工具：该服务器没有提供工具。')
  } else {
    lines.push(`工具（${tools.length}）：`)
    for (const tool of tools.slice(0, COMMAND_TOOL_LIMIT)) {
      lines.push(tool.description ? `- ${tool.name} — ${tool.description}` : `- ${tool.name}`)
    }
    if (tools.length > COMMAND_TOOL_LIMIT) lines.push(`… 还有 ${tools.length - COMMAND_TOOL_LIMIT} 个`)
  }
  return { kind: 'success', text: lines.join('\n') }
}

export function apply(ctx, config) {
  /** name → { dispose, snapshot } for every server registered on this plugin's life. */
  const registered = new Map()
  let reconciling = false
  const catalog = createCatalogStore(ctx)

  const serversOf = () => config.servers.get() || {}

  const reconcile = (reason) => {
    if (reconciling) return
    reconciling = true
    try {
      const servers = serversOf()
      // A removed entry takes its catalog with it; a changed endpoint means the
      // cached tools describe something else.
      for (const name of catalog.names()) {
        const entry = servers[name]
        if (!entry) catalog.drop(name)
        else if ((entry.url || '') !== ((catalog.get(name) || {}).url || '')) catalog.drop(name)
      }
      // Drop entries that disappeared or were disabled.
      for (const [name, record] of [...registered]) {
        const entry = servers[name]
        if (!entry || entry.enabled === false) {
          try { record.dispose() } catch (error) { ctx.logger.warn('custom-mcp: dispose "%s" failed: %s', name, error && error.message) }
          registered.delete(name)
          ctx.logger.info('custom-mcp: unregistered "%s" (%s)', name, reason)
        }
      }
      // Register new entries and rebuild changed ones (whole-entry identity).
      for (const [name, entry] of Object.entries(servers)) {
        if (!entry || entry.enabled === false) continue
        const snapshot = JSON.stringify(entry)
        const record = registered.get(name)
        if (record && record.snapshot === snapshot) continue
        if (record) {
          try { record.dispose() } catch (error) { ctx.logger.warn('custom-mcp: dispose "%s" failed: %s', name, error && error.message) }
          registered.delete(name)
        }
        try {
          const { enabled, ...registration } = detach(entry)
          registered.set(name, { dispose: ctx.mcpManager.register(name, registration), snapshot })
          ctx.logger.info('custom-mcp: registered "%s" (%s)', name, reason)
        } catch (error) {
          ctx.logger.warn('custom-mcp: register "%s" failed: %s', name, error && error.message)
        }
      }
      // A newly written or renamed entry has no catalog yet: fetch it in the
      // background instead of waiting for the panel to be expanded.
      if (reason !== 'initial') {
        for (const [name, entry] of Object.entries(servers)) {
          if (!entry || entry.enabled === false || !entry.url) continue
          if (catalog.get(name)) continue
          catalog.refreshLater(name, entry)
        }
      }
    } finally {
      reconciling = false
    }
  }

  /**
   * Answer the Web UI's catalog request.
   *
   * A cache hit returns immediately, so expanding a row paints at once; a stale
   * hit also starts a background refresh and, with `wait=1`, blocks until that
   * refresh settles. `refresh=1` forces the fetch and is what the Refresh button
   * sends. A failed forced refresh keeps the previous tools and reports why.
   */
  async function catalogPayload(server, entry, options) {
    const endpoint = (entry && entry.url) || ''
    const cached = catalog.get(server)
    if (cached && cached.url !== endpoint) catalog.drop(server)
    const known = catalog.get(server)

    const attempt = options.force || known === undefined
    if (attempt) {
      try {
        const tools = await catalog.refresh(server, entry)
        return { server, tools, at: catalog.get(server).at, stale: false }
      } catch (error) {
        if (!known) throw error
        return { server, tools: known.tools, at: known.at, stale: true, error: (error && error.message) || 'catalog refresh failed' }
      }
    }

    const stale = catalog.stale(known)
    if (stale) catalog.refreshLater(server, entry)
    if (options.wait && stale) {
      try { await catalog.refresh(server, entry) } catch { /* keep the cached tools */ }
    }
    const record = catalog.get(server) || known
    return { server, tools: record.tools, at: record.at, stale: catalog.stale(record) }
  }

  ctx.effect(() => () => {
    for (const record of registered.values()) {
      try { record.dispose() } catch { /* disposal is best effort */ }
    }
    registered.clear()
  }, 'custom-mcp: server registrations')

  ctx.effect(() => () => { catalog.dispose() }, 'custom-mcp: catalog timers')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: TOOLS_ROUTE,
    async handler(req, res) {
      if (!isLoopback(req)) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' })
        res.end('forbidden')
        return
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, { Allow: 'GET, HEAD' })
        res.end()
        return
      }
      let server = ''
      let forced = false
      let waited = false
      try {
        const query = new URL(req.url || '/', 'http://localhost').searchParams
        server = query.get('server') || ''
        forced = query.get('refresh') === '1'
        waited = query.get('wait') === '1'
      } catch {
        server = ''
      }
      if (!SERVER_NAME_RE.test(server)) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' })
        res.end(JSON.stringify({ error: 'invalid server name' }))
        return
      }
      const entry = serversOf()[server]
      if (!entry) {
        res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' })
        res.end(JSON.stringify({ error: 'unknown server' }))
        return
      }
      let body
      try {
        body = JSON.stringify(await catalogPayload(server, entry, { force: forced, wait: waited }))
      } catch (error) {
        res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' })
        res.end(JSON.stringify({ error: (error && error.message) || 'catalog failed' }))
        return
      }
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
      res.end(req.method === 'HEAD' ? undefined : body)
    },
  }), 'custom-mcp: tool catalog route')

  reconcile('initial')

  // A Settings write updates the volatile config in place; reconcile on that,
  // and once more on the ordinary reload path.
  ctx.on('loader/volatile-update', () => { reconcile('volatile update') })
  ctx.on('internal/config', (fiber, next) => {
    const raw = next()
    if (fiber === ctx.fiber) reconcile('config change')
    return raw
  })

  // A live connection reports how many tools it registered. A different count
  // than the cached catalog means the server relisted its tools — an MCP
  // `tools/list_changed`, a reconnect, or a restart — so re-read descriptions
  // in the background. On-demand servers register one loader tool instead, so
  // their status count says nothing about the catalog. The manager emits this
  // on the shared Host event bus, so a plain listener hears it.
  ctx.on('mcp-manager/status', (name, status) => {
    if (typeof name !== 'string' || !status || status.state !== 'connected') return
    const entry = serversOf()[name]
    if (!entry || entry.toolLoading === 'on-demand') return
    const count = Number(status.toolCount)
    if (!Number.isFinite(count) || count <= 0) return
    const known = catalog.get(name)
    if (known && known.tools.length === count) return
    catalog.refreshLater(name, entry)
  })

  // `/mcp` lists the enabled servers, and `/mcp <name>` shows one server's
  // state and cached tools. The Web UI decorates this command with a picker
  // (client.js), so there a bare invocation opens the list instead of printing
  // it; both paths settle in this handler.
  if (typeof ctx.inject === 'function') {
    ctx.inject(['commands'], (scope) => {
      scope.effect(() => scope.commands.register({
        name: 'mcp',
        description: '列出已启用的 MCP 服务器，或查看某台的工具（/mcp <名称>）',
        input: { hint: '<名称>' },
        handler: (invocation) => {
          const statuses = new Map()
          try {
            for (const view of scope.mcpManager.list()) statuses.set(view.name, view.status)
          } catch (error) {
            // Status is advisory: the command still reports the configuration.
            ctx.logger.warn('custom-mcp: /mcp could not read manager status: %s', error && error.message)
          }
          return renderMcpCommand(
            invocation.rawInput,
            serversOf(),
            name => statuses.get(name),
            (name) => {
              const record = catalog.get(name)
              return record ? record.tools : undefined
            },
          )
        },
      }), 'custom-mcp: /mcp command')
    })
  }

  // Warm the catalog once per process so the first panel open — and the first
  // start after a DSH upgrade — shows tools without a handshake.
  // `DSH_KJSJS_MCP_WARM_DELAY_MS` is a test seam: the suite counts connections.
  const warmDelay = Number(process.env.DSH_KJSJS_MCP_WARM_DELAY_MS) || WARM_DELAY_MS
  const warmTimer = setTimeout(() => {
    Object.entries(serversOf()).forEach(([name, entry], index) => {
      if (!entry || entry.enabled === false || !entry.url) return
      // A connection that settled during startup may already have refreshed it.
      const known = catalog.get(name)
      if (known && !catalog.stale(known)) return
      catalog.refreshLater(name, entry, index * WARM_STAGGER_MS)
    })
  }, warmDelay)
  if (typeof warmTimer.unref === 'function') warmTimer.unref()
  ctx.effect(() => () => clearTimeout(warmTimer), 'custom-mcp: catalog warm-up')
}
