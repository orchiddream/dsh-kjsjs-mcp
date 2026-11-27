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

export const inject = ['mcpManager']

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
