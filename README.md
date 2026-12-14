# Custom MCP servers

Manage custom MCP servers over Streamable HTTP on top of the built-in
`dsh-mcp-manager`.

## Install

Published on npm as [`dsh-kjsjs-mcp`](https://www.npmjs.com/package/dsh-kjsjs-mcp).
Add it to a DSH profile as a bundle, then install and restart DSH:

```json
{
  "dependencies": { "dsh-kjsjs-mcp": "^1.4.2" },
  "dsh": { "profile": { "bundles": ["dsh-kjsjs-mcp"] } }
}
```

## Usage

Open **Settings → MCP servers**. Add a server with a unique name (its tool
namespace, `[A-Za-z0-9_-]{1,32}`) and an MCP endpoint URL. Use the **Test**
button to connect, list tools, and close without enabling. Enable the server to
mount it; its tools then appear to the model as `mcp__<name>__<tool>`.

The same page also has a row in the left column — **MCP servers**, in the
navigation list above the Workspace section — which opens the manager in the
centre of the window. That page is sessionless, so it opens before any session
exists; both entry points edit the same stored configuration.

Headers are entered one per line as `Header: value`. Secret values can reference
the credentials provider instead of being stored in plain text, e.g.
`Authorization: Bearer ${credential:MY_TOKEN}`.

**Edit JSON** accepts a config pasted straight from an MCP page — either the
`{ "mcpServers": { "<name>": { … } } }` envelope or a single entry. `type` is
mapped to the transport (`http` → streamable HTTP, `stdio` keeps its command),
unknown fields such as `toolCallTimeoutMs` and `reconnect` are kept, and the
name field is a display name: leave it empty to use the key from the pasted JSON.

Editing an existing server shows the whole stored entry: the JSON view holds
every field, including the ones an older config still carries (`type`, say), and
the form names the fields it has no input for, so a save from either view keeps
them. A config pasted into the import box is normalized on the way in.

Expand a server row (the ▸, or its tool count) to list the tools it advertises,
each with its description. The manager Remote carries tool names only, so the
panel reads `/dsh-kjsjs-mcp/tools?server=<name>` — a read-only route this bundle
registers, answered for loopback clients only.

That route serves a catalog the Host keeps for every server: the names and
descriptions returned by one `tools/list`, cached in memory and in
`$DSH_HOME/cache/dsh-kjsjs-mcp/tool-catalog.json` (stale entries are re-read
after five minutes). Expanding a row therefore paints from the cache instead of
waiting for a handshake, and a DSH restart starts from the catalog the previous
run wrote. The cache refreshes itself in three cases: once at startup for every
enabled server whose entry is missing or older than that window, when a live
connection reports a different tool count (an MCP
`tools/list_changed`, a reconnect, or a restart), and after a configuration
change. **Refresh** forces a re-read on demand; a row whose catalog and live
tool count disagree also offers **Restart**, which is what makes the model pick
up tools the server added without notifying. A server whose headers use
`${credential:...}` templates, or a page that cannot reach the route, falls back
to a probe with names only.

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
