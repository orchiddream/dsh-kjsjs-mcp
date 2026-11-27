window.__ModuleLoader__.load({
  id: 'dsh-kjsjs-mcp',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useCallback } = React;

    const NS = 'custom-mcp';

    const en = {
      nav: 'MCP servers',
      title: 'MCP servers',
      intro: 'Manage the Streamable HTTP MCP servers. Their tools appear to the model as mcp__<name>__<tool>.',
      add: 'Add server',
      edit: 'Edit',
      remove: 'Remove',
      test: 'Test',
      restart: 'Restart',
      enable: 'Enable',
      disable: 'Disable',
      name: 'Name',
      url: 'URL',
      headers: 'Headers',
      headersHint: 'One header per line: "Header: value". Secrets can use ${credential:NAME}.',
      enabled: 'Enabled',
      save: 'Save',
      cancel: 'Cancel',
      saving: 'Saving…',
      testing: 'Testing…',
      restarting: 'Restarting…',
      noServers: 'No MCP servers yet. Paste a config to add one.',
      confirmRemove: 'Remove this server?',
      statusConnected: 'Connected',
      statusConnecting: 'Connecting',
      statusReconnecting: 'Reconnecting',
      statusDisabled: 'Disabled',
      statusFailed: 'Failed',
      statusClosed: 'Closed',
      statusWaitingCredentials: 'Waiting for credentials',
      tools: 'tools',
      probeOk: 'Connected',
      probeFail: 'Test failed',
      loadError: 'Failed to load MCP settings',
      invalidName: 'Name must be 1–32 characters of A–Z a–z 0–9 _ -',
      invalidUrl: 'A URL is required',
      sseUnsupported: 'SSE transport is not supported yet. Use the streamable HTTP URL instead.',
      pickServer: 'The JSON holds several servers; name the one to edit',
      jsonMode: 'Edit JSON',
      formMode: 'Back to form',
      jsonHint: 'Paste the full server entry as JSON. Extra fields such as startupTimeoutMs, toolCallTimeoutMs, and reconnect are supported.',
      jsonInvalid: 'Invalid JSON',
      importTitle: 'Manual configuration',
      importHint: 'Paste MCP server config JSON from an MCP page (the "mcpServers" format). Multiple servers are imported at once.',
      importWarn: 'Confirm the source before configuring.',
      importEmpty: 'Paste a config first.',
      importConfirm: 'Import',
      importPlaceholder: '{\n  "mcpServers": {\n    "my-server": {\n      "url": "http://127.0.0.1:3000/mcp",\n      "headers": { "Authorization": "Bearer ..." }\n    }\n  }\n}',
      editTitle: 'Edit server',
      importInvalid: 'Invalid config: check the JSON and each server entry.',
      imported: 'Imported',
      toolsLoading: 'Listing tools…',
      toolsEmpty: 'This server advertises no tools.',
      toolsTruncated: 'The server advertises more tools than are shown.',
      refreshTools: 'Refresh',
      toolsCached: 'cached at',
      toolsRaw: 'Raw tool names; the model sees them as mcp__<name>__<tool>.',
    };

    const zh = {
      nav: 'MCP 服务器',
      title: 'MCP 服务器',
      intro: '管理 Streamable HTTP MCP 服务器。其工具以 mcp__<名称>__<工具> 的形式提供给模型。',
      add: '添加服务器',
      edit: '编辑',
      remove: '删除',
      test: '测试',
      restart: '重启',
      enable: '启用',
      disable: '停用',
      name: '名称',
      url: '地址',
      headers: '请求头',
      headersHint: '每行一个："Header: value"。密钥可用 ${credential:名称} 引用。',
      enabled: '启用',
      save: '保存',
      cancel: '取消',
      saving: '保存中…',
      testing: '测试中…',
      restarting: '重启中…',
      noServers: '还没有 MCP 服务器。粘贴一段配置即可添加。',
      confirmRemove: '删除这台服务器？',
      statusConnected: '已连接',
      statusConnecting: '连接中',
      statusReconnecting: '重连中',
      statusDisabled: '已停用',
      statusFailed: '失败',
      statusClosed: '已关闭',
      statusWaitingCredentials: '等待凭据',
      tools: '个工具',
      probeOk: '连接成功',
      probeFail: '测试失败',
      loadError: '加载 MCP 设置失败',
      invalidName: '名称需为 1–32 位 A–Z a–z 0–9 _ -',
      invalidUrl: '需要填写地址',
      sseUnsupported: '暂不支持 SSE 传输，请改用 streamable HTTP 地址。',
      pickServer: '这段 JSON 里有多台服务器，请指明要编辑哪一台',
      jsonMode: '编辑 JSON',
      formMode: '返回表单',
      jsonHint: '粘贴完整服务器配置 JSON。支持额外字段（startupTimeoutMs、toolCallTimeoutMs、reconnect…）。',
      jsonInvalid: 'JSON 无效',
      importTitle: '手动配置',
      importHint: '请从 MCP Servers 的介绍页面复制配置 JSON（mcpServers 格式，可一次导入多个），粘贴到输入框中。',
      importWarn: '配置前请确认来源，甄别风险。',
      importEmpty: '请先粘贴配置。',
      importConfirm: '确认',
      importPlaceholder: '{\n  "mcpServers": {\n    "my-server": {\n      "url": "http://127.0.0.1:3000/mcp",\n      "headers": { "Authorization": "Bearer ..." }\n    }\n  }\n}',
      editTitle: '编辑服务器',
      importInvalid: '配置无效：请检查 JSON 和每台服务器的字段。',
      imported: '已导入',
      toolsLoading: '正在列出工具…',
      toolsEmpty: '该服务器没有提供工具。',
      toolsTruncated: '该服务器的工具多于显示数量。',
      refreshTools: '刷新',
      toolsCached: '缓存于',
      toolsRaw: '以上为原始工具名，模型看到的是 mcp__<名称>__<工具>。',
    };

    const CSS = `
.cmm-section{max-width:720px;display:flex;flex-direction:column;gap:12px;color:var(--dsw-alias-label-primary)}
.cmm-title{margin:0;font-size:16px;font-weight:500;line-height:24px;color:var(--dsw-alias-label-primary)}
.cmm-intro{margin:0;font-size:14px;line-height:22px;color:var(--dsw-alias-label-tertiary)}
.cmm-msg{margin:0;font-size:12px;line-height:18px}
.cmm-msg--error{color:var(--dsw-alias-state-error-primary)}
.cmm-msg--ok{color:var(--dsw-alias-state-success-primary)}
.cmm-rows{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.cmm-empty{border:1px dashed var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-lg);padding:16px;font-size:13px;line-height:20px;color:var(--dsw-alias-label-tertiary);text-align:center}
.cmm-row{border:.5px solid var(--dsw-alias-settings-card-stroke);background:var(--dsw-alias-settings-card-fill);border-radius:var(--dsw-radius-xl);padding:10px 14px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.cmm-avatar{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex:none;width:28px;height:28px;border-radius:var(--dsw-radius-sm);color:#fff;font-size:13px;font-weight:600;line-height:1}
.cmm-rowMain{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.cmm-rowTitle{display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap}
.cmm-name{font-size:14px;font-weight:500;line-height:22px;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cmm-rowUrl{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cmm-pill{flex:none;padding:1px 7px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-xs);font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary)}
.cmm-pill--success{color:var(--dsw-alias-state-success-primary);border-color:var(--dsw-alias-state-success-primary)}
.cmm-pill--warn{color:var(--dsw-alias-state-warn-primary);border-color:var(--dsw-alias-state-warn-primary)}
.cmm-pill--error{color:var(--dsw-alias-state-error-primary);border-color:var(--dsw-alias-state-error-primary)}
.cmm-pill--idle{color:var(--dsw-alias-label-tertiary)}
.cmm-pill--action{cursor:pointer}
@media (hover:hover){.cmm-pill--action:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-label-secondary)}}
.cmm-rowActions{display:inline-flex;align-items:center;gap:4px;flex:none}
.cmm-btn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;border:none;border-radius:var(--dsw-radius-sm);font:inherit;cursor:pointer;background:transparent;color:var(--dsw-alias-label-primary)}
.cmm-btn--secondary{height:28px;padding:0 10px;font-size:12px;line-height:18px;border:.5px solid var(--dsw-alias-border-l3)}
.cmm-btn--danger{height:28px;padding:0 10px;font-size:12px;line-height:18px;color:var(--dsw-alias-state-error-primary)}
.cmm-btn--primary{height:32px;padding:0 14px;font-size:13px;line-height:20px;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground)}
.cmm-btn--add{height:44px;width:100%;border:1px dashed var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-lg);color:var(--dsw-alias-label-primary);font-size:13px}
.cmm-btn:disabled{opacity:.4;cursor:default}
@media (hover:hover){
.cmm-btn--secondary:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-solid)}
.cmm-btn--danger:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-danger)}
.cmm-btn--primary:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover)}
.cmm-btn--add:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
}
.cmm-iconBtn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex:none;width:28px;height:28px;padding:0;border:none;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:16px;line-height:1;cursor:pointer}
@media (hover:hover){.cmm-iconBtn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.cmm-switch{box-sizing:border-box;position:relative;flex:none;width:36px;height:20px;padding:0;border:none;border-radius:10px;background:var(--dsw-alias-state-idle-primary);cursor:pointer;transition:background .15s}
.cmm-switch--on{background:var(--dsw-alias-state-success-primary)}
.cmm-switchThumb{position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .15s}
.cmm-switch--on .cmm-switchThumb{transform:translateX(16px)}
.cmm-switch:disabled{opacity:.4;cursor:default}
.cmm-field{display:flex;flex-direction:column;gap:6px}
.cmm-label{font-size:12px;line-height:18px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.cmm-input{box-sizing:border-box;width:100%;padding:0 10px;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);font:inherit;font-size:13px;line-height:20px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary)}
input.cmm-input{height:32px}
textarea.cmm-input{padding:8px 10px;resize:vertical;font-family:inherit}
textarea.cmm-code{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:12px;line-height:18px;tab-size:2}
.cmm-input:focus{outline:none;border-color:var(--dsw-alias-state-business-primary)}
.cmm-input:disabled{opacity:.6}
.cmm-hint{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.cmm-check{display:inline-flex;align-items:center;gap:6px;font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary)}
.cmm-overlay{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.32);padding:24px}
.cmm-modal{width:min(680px,100%);max-height:calc(100vh - 48px);display:flex;flex-direction:column;background:var(--dsw-alias-bg-overlay);border-radius:var(--dsw-radius-xl);box-shadow:0 12px 48px rgba(0,0,0,.24);overflow:hidden}
.cmm-modalHead{display:flex;align-items:center;gap:12px;padding:14px 18px;border-bottom:.5px solid var(--dsw-alias-border-l2)}
.cmm-modalTitle{flex:1;font-size:15px;font-weight:600;line-height:22px;color:var(--dsw-alias-label-primary)}
.cmm-modalBody{padding:18px;overflow:auto;display:flex;flex-direction:column;gap:14px}
.cmm-modalFooter{display:flex;align-items:center;gap:8px;padding:12px 18px;border-top:.5px solid var(--dsw-alias-border-l2)}
.cmm-spacer{flex:1}
.cmm-warn{font-size:12px;line-height:18px;color:var(--dsw-alias-state-warn-primary)}
.cmm-disclosure{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex:none;width:16px;height:16px;padding:0;border:none;border-radius:var(--dsw-radius-xs);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:10px;line-height:1;cursor:pointer}
@media (hover:hover){.cmm-disclosure:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.cmm-tools{flex-basis:100%;margin-top:8px;padding-top:8px;border-top:.5px solid var(--dsw-alias-border-l2);display:flex;flex-direction:column;gap:6px}
.cmm-toolsNote{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.cmm-toolsNote--error{color:var(--dsw-alias-state-error-primary)}
.cmm-toolList{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px}
.cmm-tool{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:11px;line-height:16px;padding:1px 7px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-xs);color:var(--dsw-alias-label-secondary)}
.cmm-toolDefs{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px}
.cmm-toolDef{display:flex;flex-direction:column;gap:2px;padding:6px 8px;border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-layer-1)}
.cmm-toolName{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:11px;line-height:16px;color:var(--dsw-alias-label-primary)}
.cmm-toolDesc{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
@media (prefers-reduced-motion:reduce){.cmm-switch,.cmm-switchThumb{transition:none}}
`;

    if (typeof document !== 'undefined') {
      let tag = document.querySelector('style[data-cmm]');
      if (!tag) {
        tag = document.createElement('style');
        tag.setAttribute('data-cmm', '');
        document.head.appendChild(tag);
      }
      tag.textContent = CSS;
    }

    const NAME_RE = /^[A-Za-z0-9_-]{1,32}$/;

    /** Host route that serves tool names with descriptions; see index.js. */
    const TOOLS_ROUTE = '/dsh-kjsjs-mcp/tools';

    const AVATAR_COLORS = ['#f56a00', '#7265e6', '#ffbf00', '#00a2ae', '#1890ff', '#52c41a', '#eb2f96', '#722ed1', '#fa541c', '#13c2c2'];

    function avatarColor(name) {
      let hash = 0;
      for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
      return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
    }

    function resultOf(res) {
      if (res && typeof res === 'object' && 'ok' in res) return res;
      return { ok: true, value: res };
    }

    function createOps(ctx) {
      const settings = ctx.remote.settings;
      const mcp = ctx.remote.mcpManager;

      async function describe() {
        const r = resultOf(await settings.describe());
        if (!r.ok) throw new Error((r.error && r.error.message) || 'settings.describe failed');
        return r.value;
      }

      function findManager(namespaces) {
        const list = namespaces || [];
        // This plugin's own servers config (its profile entry id).
        const own = list.find(ns => ns.ns === 'custom-mcp-manager');
        if (own !== undefined) return own;
        // Fallback: any namespace whose schema exposes a volatile servers map.
        for (const ns of list) {
          const s = ns.schema;
          if (s && typeof s === 'object' && s.properties && s.properties.servers) return ns;
        }
        return null;
      }

      async function loadConfig() {
        const d = await describe();
        const ns = findManager(d.namespaces);
        if (!ns) return { ns: null, revision: undefined, servers: {} };
        const servers = (ns.value && ns.value.servers) || {};
        return { ns: ns.ns, revision: ns.revision, servers };
      }

      async function write(ops, revision) {
        const cfg = await loadConfig();
        if (!cfg.ns) throw new Error('MCP servers config not found in settings');
        const r = resultOf(await settings.mutate(cfg.ns, ops, revision));
        if (!r.ok) {
          const err = new Error((r.error && r.error.message) || 'settings write failed');
          err.code = r.error && r.error.code;
          throw err;
        }
        return r.value;
      }

      return {
        loadConfig,
        save(name, entry, revision) {
          return write([{ op: 'set', path: ['servers', name], value: entry }], revision);
        },
        remove(name, revision) {
          return write([{ op: 'unset', path: ['servers', name] }], revision);
        },
        setEnabled(name, enabled, revision) {
          return write([{ op: 'set', path: ['servers', name, 'enabled'], value: enabled }], revision);
        },
        saveMany(map, revision) {
          const ops = Object.keys(map).map(name => ({ op: 'set', path: ['servers', name], value: map[name] }));
          return write(ops, revision);
        },
        async probe(name) {
          const r = resultOf(await mcp.probe(name));
          return r.ok ? r.value
            : { ok: false, stage: 'connect', message: (r.error && r.error.message) || 'probe failed', closeConfirmed: false };
        },
        async restart(name) {
          const r = resultOf(await mcp.restart(name));
          if (!r.ok) throw new Error((r.error && r.error.message) || 'restart failed');
        },
        /**
         * Tool names with descriptions, from the plugin's own Host route. The
         * manager Remote carries names only, so this is the only way the page
         * can show what a tool does. Throws when the route is unreachable (for
         * example an Electron file:// page), and the caller falls back to probe.
         */
        async catalog(server) {
          const res = await fetch(TOOLS_ROUTE + '?server=' + encodeURIComponent(server), {
            headers: { Accept: 'application/json' },
            cache: 'no-store',
          });
          if (!res.ok) throw new Error('catalog HTTP ' + res.status);
          const data = await res.json();
          if (!data || !Array.isArray(data.tools)) throw new Error('catalog payload');
          return data.tools;
        },
        watch(onList, onError) {
          const ac = new AbortController();
          (async () => {
            try {
              for await (const chunk of mcp.watch(ac.signal)) {
                onList(Array.isArray(chunk) ? chunk : []);
              }
            } catch (e) {
              if (!ac.signal.aborted) onError(e);
            }
          })();
          return () => ac.abort();
        },
      };
    }

    /** Transport names accepted from pasted configs, keyed by the "type" they use. */
    const TRANSPORTS = {
      http: 'streamable-http',
      'streamable-http': 'streamable-http',
      streamablehttp: 'streamable-http',
      'streamable_http': 'streamable-http',
      stdio: 'stdio',
    };

    /**
     * Split a pasted config into a server map. Accepts the standard
     * `{ "mcpServers": { "<name>": {...} } }` envelope (also `servers`), or one
     * flat entry, so a config copied from an MCP page pastes as-is.
     * @param parsed - parsed JSON value.
     * @returns an object with `map` when the config is keyed, else `flat`.
     */
    function splitServers(parsed, t) {
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error(t('jsonInvalid'));
      for (const key of ['mcpServers', 'servers']) {
        const value = parsed[key];
        if (value && typeof value === 'object' && !Array.isArray(value)) return { map: value };
      }
      return { flat: parsed };
    }

    /**
     * Pick the one entry a single-server editor can hold, plus the name to file
     * it under. The name field is a display name: when it is empty, the key from
     * the pasted JSON wins; an explicit name always overrides.
     */
    function resolveSource(draft, t) {
      let parsed;
      try {
        parsed = JSON.parse(draft.jsonText || '{}');
      } catch (e) {
        throw new Error(t('jsonInvalid') + ': ' + ((e && e.message) || e));
      }
      const split = splitServers(parsed, t);
      const typed = (draft.name || '').trim();
      if (split.flat) {
        return { name: typed || (split.flat.name || '').toString().trim(), raw: split.flat };
      }
      const keys = Object.keys(split.map);
      if (keys.length === 0) throw new Error(t('importInvalid'));
      if (typed && keys.includes(typed)) return { name: typed, raw: split.map[typed] };
      if (keys.length === 1) return { name: typed || keys[0], raw: split.map[keys[0]] };
      throw new Error(t('pickServer') + ': ' + keys.join(', '));
    }

    /**
     * Normalize one entry: derive the transport from `type`/`transport`, coerce
     * header values to strings, and keep every other field (startupTimeoutMs,
     * toolCallTimeoutMs, reconnect, …) so nothing pasted is silently dropped.
     */
    function normalizeEntry(source, t) {
      if (!source || typeof source !== 'object' || Array.isArray(source)) throw new Error(t('importInvalid'));
      const entry = { ...source };
      const url = (entry.url || '').toString().trim();
      const command = (entry.command || '').toString().trim();
      const declared = (entry.type || entry.transport || '').toString().trim().toLowerCase();
      if (command) entry.transport = 'stdio';
      else if (!url) throw new Error(t('invalidUrl'));
      else if (declared === 'sse') throw new Error(t('sseUnsupported'));
      else entry.transport = TRANSPORTS[declared] || 'streamable-http';
      delete entry.type;
      delete entry.name;
      if (url) entry.url = url;
      if (entry.headers && typeof entry.headers === 'object' && !Array.isArray(entry.headers)) {
        const headers = {};
        for (const key of Object.keys(entry.headers)) {
          const name = unwrapQuotes(key);
          if (name) headers[name] = unwrapQuotes(entry.headers[key]);
        }
        entry.headers = headers;
      } else {
        delete entry.headers;
      }
      if (entry.enabled === undefined) entry.enabled = true;
      else entry.enabled = entry.enabled !== false;
      return entry;
    }

    /**
     * Build the entry to save.
     * @returns `{ name, entry }`, where `name` is the config key to file it under.
     */
    function buildEntry(d, t) {
      if (d.mode === 'json') {
        const { name, raw } = resolveSource(d, t);
        return { name, entry: normalizeEntry(raw, t) };
      }
      const url = (d.url || '').trim();
      if (!url) throw new Error(t('invalidUrl'));
      return {
        name: (d.name || '').trim(),
        entry: { transport: 'streamable-http', url, headers: parseHeaders(d.headersText), enabled: !!d.enabled },
      };
    }

    function parseImport(text, t) {
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch (e) {
        throw new Error(t('jsonInvalid') + ': ' + (e && e.message || e));
      }
      const split = splitServers(parsed, t);
      const out = {};
      const add = (name, raw) => {
        if (!NAME_RE.test(name)) throw new Error(t('invalidName') + ': ' + name);
        try {
          out[name] = normalizeEntry(raw, t);
        } catch (e) {
          throw new Error(name + ': ' + ((e && e.message) || e));
        }
      };
      if (split.flat) {
        const name = (split.flat.name || '').toString().trim();
        if (!NAME_RE.test(name)) throw new Error(t('invalidName'));
        add(name, split.flat);
        return out;
      }
      for (const name of Object.keys(split.map)) add(name, split.map[name]);
      if (Object.keys(out).length === 0) throw new Error(t('importInvalid'));
      return out;
    }

    /**
     * Strip one layer of literal quotes. Configs copied from a web page often
     * arrive with `"\"Authorization\"": "\"Bearer …\""`, which the manager would
     * otherwise send as a header literally named `"Authorization"`.
     */
    function unwrapQuotes(value) {
      const text = String(value == null ? '' : value).trim();
      if (text.length < 2) return text;
      const first = text[0];
      const last = text[text.length - 1];
      if (first !== last || (first !== '"' && first !== "'")) return text;
      const inner = text.slice(1, -1);
      return inner.includes(first) ? text : inner;
    }

    function parseHeaders(text) {
      const out = {};
      if (!text) return out;
      for (const line of String(text).split('\n')) {
        const s = line.trim();
        if (!s) continue;
        const idx = s.indexOf(':');
        if (idx <= 0) continue;
        const key = unwrapQuotes(s.slice(0, idx));
        const val = unwrapQuotes(s.slice(idx + 1));
        if (key) out[key] = val;
      }
      return out;
    }

    function headersToText(headers) {
      if (!headers) return '';
      return Object.keys(headers).map(k => k + ': ' + headers[k]).join('\n');
    }

    function statusInfo(status, t) {
      if (!status) return { text: '', tone: 'idle' };
      switch (status.state) {
        case 'connected': return { text: t('statusConnected'), tone: 'success' };
        case 'connecting': return { text: t('statusConnecting'), tone: 'warn' };
        case 'reconnecting': return { text: t('statusReconnecting'), tone: 'warn' };
        case 'disabled': return { text: t('statusDisabled'), tone: 'idle' };
        case 'failed': return { text: t('statusFailed'), tone: 'error' };
        case 'closed': return { text: t('statusClosed'), tone: 'idle' };
        case 'waiting-credentials': return { text: t('statusWaitingCredentials'), tone: 'warn' };
        default: return { text: status.state, tone: 'idle' };
      }
    }

    function Modal(props) {
      const { title, onClose, children, footer } = props;
      useEffect(() => {
        const onKey = e => { if (e.key === 'Escape') onClose(); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
      }, [onClose]);
      return h('div', {
        className: 'cmm-overlay',
        onMouseDown: e => { if (e.target === e.currentTarget) onClose(); },
      },
        h('div', { className: 'cmm-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
          h('div', { className: 'cmm-modalHead' },
            h('span', { className: 'cmm-modalTitle' }, title),
            h('button', { type: 'button', className: 'cmm-iconBtn', onClick: onClose, 'aria-label': 'Close' }, '×'),
          ),
          h('div', { className: 'cmm-modalBody' }, children),
          footer ? h('div', { className: 'cmm-modalFooter' }, footer) : null,
        ),
      );
    }

    function Toggle(props) {
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': props.checked,
        className: 'cmm-switch' + (props.checked ? ' cmm-switch--on' : ''),
        disabled: props.disabled,
        onClick: () => props.onChange(!props.checked),
      }, h('span', { className: 'cmm-switchThumb' }));
    }

    function Section(props) {
      const ops = props.ops;
      const t = props.t;

      const [config, setConfig] = useState({ ns: null, revision: undefined, servers: {} });
      const [views, setViews] = useState([]);
      const [probes, setProbes] = useState({});
      const [busy, setBusy] = useState(null);
      const [message, setMessage] = useState(null);
      const [modal, setModal] = useState(null);
      const [importText, setImportText] = useState('');
      const [draft, setDraft] = useState(null);
      const [openTools, setOpenTools] = useState({});
      const [toolCache, setToolCache] = useState({});

      const load = useCallback(async () => {
        try {
          const c = await ops.loadConfig();
          setConfig(c);
        } catch (e) {
          setMessage({ kind: 'error', text: t('loadError') + ': ' + (e && e.message || e) });
        }
      }, [ops, t]);

      useEffect(() => {
        load();
        const dispose = ops.watch(setViews, e => setMessage({ kind: 'error', text: String(e && e.message || e) }));
        return dispose;
      }, [ops, load]);

      const refetch = useCallback(async () => {
        const c = await ops.loadConfig();
        setConfig(c);
        return c;
      }, [ops]);

      const viewOf = name => views.find(v => v.name === name) || null;

      function showError(e) {
        if (e && e.code === 'settings/conflict') {
          refetch();
          setMessage({ kind: 'error', text: (e.message || 'configuration changed, retry') });
        } else {
          setMessage({ kind: 'error', text: (e && e.message) || String(e) });
        }
      }

      function closeModal() {
        setModal(null);
        setDraft(null);
        setImportText('');
      }

      async function doToggle(name, enabled) {
        setBusy('toggle:' + name);
        try {
          await ops.setEnabled(name, enabled, config.revision);
          await refetch();
        } catch (e) {
          showError(e);
        } finally { setBusy(null); }
      }

      async function doProbe(name) {
        setBusy('probe:' + name);
        try {
          const res = await ops.probe(name);
          setProbes(p => ({ ...p, [name]: res }));
          setMessage(null);
        } catch (e) {
          showError(e);
        } finally { setBusy(null); }
      }

      async function doImport() {
        const text = (importText || '').trim();
        if (!text) {
          setMessage({ kind: 'error', text: t('importEmpty') });
          return;
        }
        let map;
        try {
          map = parseImport(text, t);
        } catch (e) {
          setMessage({ kind: 'error', text: (e && e.message) || String(e) });
          return;
        }
        setBusy('import');
        try {
          await ops.saveMany(map, config.revision);
          await refetch();
          closeModal();
          setMessage({ kind: 'ok', text: t('imported') + ' · ' + Object.keys(map).length });
        } catch (e) {
          showError(e);
        } finally { setBusy(null); }
      }

      /**
       * Validate the draft into `{ name, entry }`, showing the reason inline and
       * returning null when it is unusable. The name may come from the pasted
       * JSON, so it is resolved before it is validated.
       */
      function resolveDraft(d) {
        const typed = (d.name || '').trim();
        if (typed && !NAME_RE.test(typed)) {
          setMessage({ kind: 'error', text: t('invalidName') });
          return null;
        }
        let built;
        try {
          built = buildEntry(d, t);
        } catch (e) {
          setMessage({ kind: 'error', text: (e && e.message) || String(e) });
          return null;
        }
        const name = (built.name || '').trim();
        if (!NAME_RE.test(name)) {
          setMessage({ kind: 'error', text: t('invalidName') });
          return null;
        }
        return { name, entry: built.entry };
      }

      async function doSave() {
        if (!draft) return;
        const resolved = resolveDraft(draft);
        if (!resolved) return;
        setBusy('save');
        try {
          await ops.save(resolved.name, resolved.entry, config.revision);
          await refetch();
          closeModal();
          setMessage(null);
        } catch (e) {
          showError(e);
        } finally { setBusy(null); }
      }

      async function doSaveAndTest() {
        if (!draft) return;
        const resolved = resolveDraft(draft);
        if (!resolved) return;
        setBusy('test');
        try {
          await ops.save(resolved.name, resolved.entry, config.revision);
          await refetch();
          const res = await ops.probe(resolved.name);
          setProbes(p => ({ ...p, [resolved.name]: res }));
        } catch (e) {
          showError(e);
        } finally { setBusy(null); }
      }

      async function doRemove(name) {
        if (!window.confirm(t('confirmRemove'))) return;
        setBusy('remove:' + name);
        try {
          await ops.remove(name, config.revision);
          await refetch();
          closeModal();
        } catch (e) {
          showError(e);
        } finally { setBusy(null); }
      }

      async function doRestart(name) {
        setBusy('restart:' + name);
        try {
          await ops.restart(name);
          await refetch();
        } catch (e) {
          showError(e);
        } finally { setBusy(null); }
      }

      function openEdit(name) {
        const entry = config.servers[name] || {};
        setDraft({
          name,
          url: entry.url || '',
          headersText: headersToText(entry.headers),
          enabled: entry.enabled !== false,
          isNew: false,
          mode: 'form',
          jsonText: JSON.stringify(entry, null, 2),
        });
        setMessage(null);
        setModal({ kind: 'edit', name });
      }

      function openAdd() {
        setImportText('');
        setMessage(null);
        setModal({ kind: 'add' });
      }

      function toggleMode() {
        if (!draft) return;
        if (draft.mode === 'json') {
          let resolved;
          try {
            resolved = resolveSource(draft, t);
          } catch (e) {
            setMessage({ kind: 'error', text: (e && e.message) || String(e) });
            return;
          }
          const { name, raw } = resolved;
          setDraft({
            ...draft,
            mode: 'form',
            name: name || draft.name,
            url: raw.url || '',
            headersText: headersToText(raw.headers),
            enabled: raw.enabled !== false,
          });
        } else {
          const entry = { transport: 'streamable-http', url: draft.url || '', headers: parseHeaders(draft.headersText || ''), enabled: !!draft.enabled };
          setDraft({ ...draft, mode: 'json', jsonText: JSON.stringify(entry, null, 2) });
        }
      }

      // A changed tool count means the server relisted its tools, so the cache is
      // stale: drop it and let the panel re-read during use.
      useEffect(() => {
        setToolCache(prev => {
          let changed = false;
          const next = { ...prev };
          for (const name of Object.keys(prev)) {
            const view = views.find(entry => entry.name === name);
            if (!view || !view.status || view.status.state !== 'connected') continue;
            const cached = prev[name];
            const known = cached.tools ? cached.tools.length : (cached.names ? cached.names.length : null);
            if (known !== null && known !== view.status.toolCount) {
              delete next[name];
              changed = true;
            }
          }
          return changed ? next : prev;
        });
      }, [views]);

      const names = Object.keys(config.servers || {});

      /**
       * List one server's tools with descriptions. The Host route reads the tool
       * registry, which is the only place a description exists; when that route
       * is unreachable (an Electron page over file://), fall back to a probe,
       * which returns names only. A probe connects, lists and closes without
       * registering anything, so it never disturbs a live connection.
       */
      async function loadTools(name) {
        setToolCache(prev => ({ ...prev, [name]: { loading: true } }));
        try {
          const tools = await ops.catalog(name);
          setToolCache(prev => ({ ...prev, [name]: { tools, at: Date.now() } }));
          return;
        } catch {
          // Fall through to the Remote, which can still list the tool names.
        }
        try {
          const res = await ops.probe(name);
          setToolCache(prev => ({
            ...prev,
            [name]: res && res.ok
              ? {
                  names: Array.isArray(res.toolNames) ? res.toolNames : [],
                  truncated: !!res.truncated,
                  serverInfo: res.serverInfo,
                  durationMs: res.durationMs,
                  at: Date.now(),
                }
              : { error: (res && res.message) || t('probeFail') },
          }));
        } catch (e) {
          setToolCache(prev => ({ ...prev, [name]: { error: (e && e.message) || String(e) } }));
        }
      }

      function toggleTools(name) {
        const open = !openTools[name];
        setOpenTools(prev => ({ ...prev, [name]: open }));
        if (open && !toolCache[name]) loadTools(name);
      }

      function toolPanel(name) {
        const tools = toolCache[name];
        const footer = h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
          h('button', { type: 'button', className: 'cmm-btn cmm-btn--secondary', onClick: () => loadTools(name) }, t('refreshTools')),
          tools && tools.at ? h('span', { className: 'cmm-toolsNote' }, t('toolsCached') + ' ' + new Date(tools.at).toLocaleTimeString()) : null,
        );
        if (!tools || tools.loading) {
          return h('div', { className: 'cmm-tools' }, h('p', { className: 'cmm-toolsNote' }, t('toolsLoading')));
        }
        if (tools.error) {
          return h('div', { className: 'cmm-tools' },
            h('p', { className: 'cmm-toolsNote cmm-toolsNote--error' }, tools.error),
            footer,
          );
        }
        // Described tools from the Host route, or bare names from a probe.
        if (tools.tools) {
          return h('div', { className: 'cmm-tools' },
            h('p', { className: 'cmm-toolsNote' }, tools.tools.length + ' ' + t('tools')),
            tools.tools.length > 0
              ? h('ul', { className: 'cmm-toolDefs' }, tools.tools.map(tool => h('li', { key: tool.name, className: 'cmm-toolDef' },
                  h('code', { className: 'cmm-toolName' }, tool.name),
                  tool.description ? h('span', { className: 'cmm-toolDesc' }, tool.description) : null,
                )))
              : h('p', { className: 'cmm-toolsNote' }, t('toolsEmpty')),
            h('p', { className: 'cmm-toolsNote' }, t('toolsRaw')),
            footer,
          );
        }
        const identity = tools.serverInfo
          ? (tools.serverInfo.name + ' ' + (tools.serverInfo.version || '')).trim() + ' · '
          : '';
        return h('div', { className: 'cmm-tools' },
          h('p', { className: 'cmm-toolsNote' },
            identity + tools.names.length + ' ' + t('tools') + (tools.durationMs ? ' · ' + tools.durationMs + 'ms' : ''),
          ),
          tools.names.length > 0
            ? h('ul', { className: 'cmm-toolList' }, tools.names.map(tool => h('li', { key: tool, className: 'cmm-tool' }, tool)))
            : h('p', { className: 'cmm-toolsNote' }, t('toolsEmpty')),
          tools.truncated ? h('p', { className: 'cmm-toolsNote' }, t('toolsTruncated')) : null,
          tools.names.length > 0 ? h('p', { className: 'cmm-toolsNote' }, t('toolsRaw')) : null,
          footer,
        );
      }

      const rows = names.map(name => {
        const entry = config.servers[name] || {};
        const view = viewOf(name);
        const enabled = entry.enabled !== false;
        const status = view ? view.status : (enabled ? { state: 'connecting' } : { state: 'disabled' });
        const info = statusInfo(status, t);
        const open = !!openTools[name];
        return h('li', { key: name, className: 'cmm-row' },
          h('button', {
            type: 'button',
            className: 'cmm-disclosure',
            'aria-expanded': open,
            'aria-label': t('tools'),
            title: t('tools'),
            onClick: () => toggleTools(name),
          }, open ? '▾' : '▸'),
          h('span', { className: 'cmm-avatar', style: { background: avatarColor(name) } }, (name[0] || '?').toUpperCase()),
          h('span', { className: 'cmm-rowMain' },
            h('span', { className: 'cmm-rowTitle' },
              h('span', { className: 'cmm-name' }, name),
              h('span', { className: 'cmm-pill cmm-pill--' + info.tone }, info.text),
              status.state === 'connected'
                ? h('span', { className: 'cmm-pill cmm-pill--idle cmm-pill--action', role: 'button', tabIndex: 0, onClick: () => toggleTools(name) }, status.toolCount + ' ' + t('tools'))
                : null,
            ),
            h('span', { className: 'cmm-rowUrl' }, entry.url || ''),
          ),
          h('span', { className: 'cmm-rowActions' },
            h('button', { type: 'button', className: 'cmm-btn cmm-btn--secondary', disabled: busy === ('probe:' + name), onClick: () => doProbe(name) }, busy === ('probe:' + name) ? t('testing') : t('test')),
            h('button', { type: 'button', className: 'cmm-btn cmm-btn--secondary', disabled: busy === ('restart:' + name), onClick: () => doRestart(name) }, busy === ('restart:' + name) ? t('restarting') : t('restart')),
            h('button', { type: 'button', className: 'cmm-btn cmm-btn--secondary', onClick: () => openEdit(name) }, t('edit')),
            h(Toggle, { checked: enabled, disabled: busy === ('toggle:' + name), onChange: v => doToggle(name, v) }),
          ),
          open ? toolPanel(name) : null,
        );
      });

      function editorFields(d) {
        const isJson = d.mode === 'json';
        return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
          h('div', { className: 'cmm-field' },
            h('span', { className: 'cmm-label' }, t('name')),
            h('input', { className: 'cmm-input', value: d.name, disabled: !d.isNew, placeholder: 'my-server', onChange: e => setDraft({ ...d, name: e.target.value }) }),
          ),
          isJson
            ? h('div', { className: 'cmm-field' },
                h('span', { className: 'cmm-label' }, 'JSON'),
                h('textarea', { className: 'cmm-input cmm-code', value: d.jsonText, rows: 10, spellCheck: false, onChange: e => setDraft({ ...d, jsonText: e.target.value }) }),
                h('span', { className: 'cmm-hint' }, t('jsonHint')),
              )
            : h('div', { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
                h('div', { className: 'cmm-field' },
                  h('span', { className: 'cmm-label' }, t('url')),
                  h('input', { className: 'cmm-input', value: d.url, placeholder: 'http://127.0.0.1:3000/mcp', onChange: e => setDraft({ ...d, url: e.target.value }) }),
                ),
                h('div', { className: 'cmm-field' },
                  h('span', { className: 'cmm-label' }, t('headers')),
                  h('textarea', { className: 'cmm-input', value: d.headersText, rows: 4, spellCheck: false, placeholder: 'Authorization: Bearer ...', onChange: e => setDraft({ ...d, headersText: e.target.value }) }),
                  h('span', { className: 'cmm-hint' }, t('headersHint')),
                ),
                h('label', { className: 'cmm-check' },
                  h('input', { type: 'checkbox', checked: !!d.enabled, onChange: e => setDraft({ ...d, enabled: e.target.checked }) }),
                  t('enabled'),
                ),
              ),
          h('div', null,
            h('button', { type: 'button', className: 'cmm-btn cmm-btn--secondary', onClick: toggleMode }, isJson ? t('formMode') : t('jsonMode')),
          ),
        );
      }

      return h('div', { className: 'cmm-section' },
        h('h2', { className: 'cmm-title' }, t('title')),
        h('p', { className: 'cmm-intro' }, t('intro')),
        message && !modal ? h('p', { className: 'cmm-msg ' + (message.kind === 'ok' ? 'cmm-msg--ok' : 'cmm-msg--error'), role: 'alert' }, message.text) : null,
        names.length > 0
          ? h('ul', { className: 'cmm-rows' }, rows)
          : h('div', { className: 'cmm-empty' }, t('noServers')),
        h('button', { type: 'button', className: 'cmm-btn cmm-btn--add', onClick: openAdd }, t('add')),

        modal && modal.kind === 'add'
          ? h(Modal, {
              title: t('importTitle'),
              onClose: closeModal,
              footer: [
                h('span', { key: 'warn', className: 'cmm-warn' }, '⚠ ' + t('importWarn')),
                h('span', { key: 'spacer', className: 'cmm-spacer' }),
                h('button', { key: 'cancel', type: 'button', className: 'cmm-btn cmm-btn--secondary', onClick: closeModal }, t('cancel')),
                h('button', { key: 'ok', type: 'button', className: 'cmm-btn cmm-btn--primary', disabled: !importText.trim() || busy === 'import', onClick: doImport }, busy === 'import' ? t('saving') : t('importConfirm')),
              ],
            },
            message && message.kind === 'error' ? h('p', { className: 'cmm-msg cmm-msg--error', role: 'alert' }, message.text) : null,
            h('p', { className: 'cmm-hint' }, t('importHint')),
            h('textarea', {
              className: 'cmm-input cmm-code',
              style: { minHeight: 320, resize: 'vertical' },
              value: importText,
              spellCheck: false,
              placeholder: t('importPlaceholder'),
              onChange: e => { setImportText(e.target.value); if (message) setMessage(null); },
            }),
          )
          : null,

        modal && modal.kind === 'edit'
          ? h(Modal, {
              title: t('editTitle') + ' · ' + modal.name,
              onClose: closeModal,
              footer: [
                h('button', { key: 'remove', type: 'button', className: 'cmm-btn cmm-btn--danger', disabled: busy === ('remove:' + modal.name), onClick: () => doRemove(modal.name) }, t('remove')),
                h('span', { key: 'spacer', className: 'cmm-spacer' }),
                h('button', { key: 'test', type: 'button', className: 'cmm-btn cmm-btn--secondary', disabled: busy === 'test', onClick: doSaveAndTest }, busy === 'test' ? t('testing') : t('test')),
                h('button', { key: 'save', type: 'button', className: 'cmm-btn cmm-btn--primary', disabled: busy === 'save', onClick: doSave }, busy === 'save' ? t('saving') : t('save')),
              ],
            },
            message && message.kind === 'error' ? h('p', { className: 'cmm-msg cmm-msg--error', role: 'alert' }, message.text) : null,
            draft ? editorFields(draft) : null,
          )
          : null,
      );
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote.settings', 'remote.mcpManager'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'custom-mcp: locale dictionaries');
        const t = ctx.locale.bind(NS);
        const ops = createOps(ctx);
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'custom-mcp',
          order: 60,
          label: () => t('nav'),
          inject: () => ({ ops, t }),
        }, Section));
      },
    };
  },
});
