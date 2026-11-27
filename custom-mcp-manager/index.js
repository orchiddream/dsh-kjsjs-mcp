/**
 * Host half of the custom MCP manager bundle.
 *
 * The plugin owns one `servers` config (a profile user-patch entry, so Settings
 * can edit it). On every config change it reconciles the fleet by registering
 * each enabled server with the built-in `ctx.mcpManager`, which mounts the
 * `dsh-mcp-client` instance, connects, and publishes the tools. The client
 * half only writes that config and reads manager status/probe/restart.
 */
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

/** Cache one catalog per server; a refresh within this window is served locally. */
const CATALOG_TTL_MS = 60_000
const catalogCache = new Map()

/**
 * Read a server's tools, descriptions included, by asking the endpoint itself.
 *
 * The Host tool registry lists only globally registered tools, and an MCP
 * client registers its tools per agent scope, so a settings route cannot see
 * them there. `tools/list` is the same call the manager's own probe makes, so
 * this costs one extra connection and returns the descriptions a probe drops.
 */
async function fetchCatalog(entry, server) {
  const url = (entry && entry.url) || ''
  if (!url) return []
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
  }
  for (const [key, value] of Object.entries((entry && entry.headers) || {})) {
    // A credential template must be resolved by the manager, not guessed here.
    if (String(value).includes('${credential:')) return []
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
    .map(tool => ({
      name: tool.name,
      description: typeof tool.description === 'string' ? tool.description : '',
    }))
  tools.sort((a, b) => a.name.localeCompare(b.name))
  return tools
}

/** Cached catalog for one configured server. */
async function catalogFor(entry, server) {
  const cached = catalogCache.get(server)
  if (cached && Date.now() - cached.at < CATALOG_TTL_MS) return cached.tools
  const tools = await fetchCatalog(entry, server)
  catalogCache.set(server, { at: Date.now(), tools })
  return tools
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

export function apply(ctx, config) {
  /** name → { dispose, snapshot } for every server registered on this plugin's life. */
  const registered = new Map()
  let reconciling = false

  const reconcile = (reason) => {
    if (reconciling) return
    reconciling = true
    try {
      const servers = config.servers.get() || {}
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
    } finally {
      reconciling = false
    }
  }

  ctx.effect(() => () => {
    for (const record of registered.values()) {
      try { record.dispose() } catch { /* disposal is best effort */ }
    }
    registered.clear()
  }, 'custom-mcp: server registrations')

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
      try {
        server = new URL(req.url || '/', 'http://localhost').searchParams.get('server') || ''
      } catch {
        server = ''
      }
      if (!/^[A-Za-z0-9_-]{1,32}$/.test(server)) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' })
        res.end(JSON.stringify({ error: 'invalid server name' }))
        return
      }
      let body
      try {
        const entry = (config.servers.get() || {})[server]
        body = JSON.stringify({ server, tools: await catalogFor(entry, server) })
      } catch (error) {
        res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' })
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
}
