# Custom MCP servers

Manage custom MCP servers over Streamable HTTP on top of the built-in
`dsh-mcp-manager`.

## Install

Published on npm as [`dsh-kjsjs-mcp`](https://www.npmjs.com/package/dsh-kjsjs-mcp).
Add it to a DSH profile as a bundle, then install and restart DSH:

```json
{
  "dependencies": { "dsh-kjsjs-mcp": "^1.0.1" },
  "dsh": { "profile": { "bundles": ["dsh-kjsjs-mcp"] } }
}
```

## Usage

Open **Settings → MCP servers**. Add a server with a unique name (its tool
namespace, `[A-Za-z0-9_-]{1,32}`) and an MCP endpoint URL. Use the **Test**
button to connect, list tools, and close without enabling. Enable the server to
mount it; its tools then appear to the model as `mcp__<name>__<tool>`.

Headers are entered one per line as `Header: value`. Secret values can reference
the credentials provider instead of being stored in plain text, e.g.
`Authorization: Bearer ${credential:MY_TOKEN}`.

**Edit JSON** accepts a config pasted straight from an MCP page — either the
`{ "mcpServers": { "<name>": { … } } }` envelope or a single entry. `type` is
mapped to the transport (`http` → streamable HTTP, `stdio` keeps its command),
unknown fields such as `toolCallTimeoutMs` and `reconnect` are kept, and the
name field is a display name: leave it empty to use the key from the pasted JSON.

Expand a server row (the ▸, or its tool count) to list the tools it advertises,
each with its description. The manager Remote carries tool names only, so the
panel reads `/dsh-kjsjs-mcp/tools?server=<name>` — a read-only route this bundle
registers, answered for loopback clients only — which asks the endpoint for
`tools/list` itself. Results are cached for a minute and dropped when the live
connection's tool count changes, so expanding is cheap and **Refresh** re-reads
during use. A server whose headers use `${credential:...}` templates, or a page
that cannot reach the route, falls back to a probe with names only.

## Scope and limitations

- Streamable HTTP transport only (the entry shape keeps a `transport` field for
  future stdio support).
- Servers are stored in the global `dsh-mcp-manager` `servers` configuration,
  so they also appear in the standard MCP settings form and persist in the
  active profile.
- Connection, reconnect, timeout, and tool registration are handled entirely by
  the built-in `dsh-mcp-client` / `dsh-mcp-manager`; this plugin only provides
  the management surface and the configuration write path.

## License

MIT
