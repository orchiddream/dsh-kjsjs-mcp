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
      jsonAll: 'All fields (JSON)',
      jsonHint: 'The complete entry. Leaving the field applies it to the form when the JSON is valid.',
      extrasKept: 'Also kept from the JSON: ',
      tabForm: 'Form',
      tabJson: 'JSON',
      transport: 'Transport',
      transportHttp: 'Streamable HTTP',
      transportStdio: 'stdio',
      command: 'Command',
      args: 'Arguments',
      argsHint: 'One argument per line.',
      enabledHint: 'Let the model use this server.',
      advanced: 'Advanced',
      timeout: 'Timeout (ms)',
      timeoutHint: 'Applied to each tool call and resource request.',
      createHint: 'Configure how the model connects to this server.',
      jsonInvalid: 'Invalid JSON',
      importTitle: 'Manual configuration',
      importHint: 'Paste MCP server config JSON from an MCP page (the "mcpServers" format). Multiple servers are imported at once.',
      importWarn: 'Confirm the source before configuring.',
      importEmpty: 'Paste a config first.',
      importConfirm: 'Import',
      importPlaceholder: '{\n  "mcpServers": {\n    "my-server": {\n      "url": "http://127.0.0.1:3000/mcp",\n      "headers": { "Authorization": "Bearer ..." }\n    }\n  }\n}',
      createTitle: 'Add server',
      batchImport: 'Paste several servers',
      editTitle: 'Edit server',
      importInvalid: 'Invalid config: check the JSON and each server entry.',
      imported: 'Imported',
      toolsLoading: 'Listing tools…',
      toolsEmpty: 'This server advertises no tools.',
      toolsTruncated: 'The server advertises more tools than are shown.',
      refreshTools: 'Refresh',
      toolsCached: 'cached at',
      toolsRefreshing: 'Refreshing…',
      toolsStale: 'outdated',
      toolsDrift: 'The server now lists a different set of tools than the model has mounted.',
      toolsRaw: 'Raw tool names; the model sees them as mcp__<name>__<tool>.',
      externalTitle: 'Servers managed elsewhere',
      externalHint: 'Read-only. These servers are declared outside this plugin, so their settings are not edited here.',
      externalRegistered: 'Registered by a plugin',
      externalConfigured: 'Manager config',
      externalComposition: 'Composition row',
      externalUnknownStatus: 'Status unknown',
      externalEmpty: 'No MCP servers from other sources.',
      externalLoadError: 'Failed to read servers from other sources',
      externalToolsEmpty: 'No tools were published for this server; it may not be connected.',
      externalReadOnly: 'Read-only: change this server where it is declared.',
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
      jsonAll: '全部字段（JSON）',
      jsonHint: '这里是完整条目；JSON 合法时，失焦会同步回表单。',
      extrasKept: '另外保留的 JSON 字段：',
      tabForm: '表单',
      tabJson: 'JSON',
      transport: '传输方式',
      transportHttp: 'Streamable HTTP',
      transportStdio: 'stdio',
      command: '命令',
      args: '参数',
      argsHint: '每行一个参数。',
      enabledHint: '允许模型使用这台服务器的工具。',
      advanced: '高级选项',
      timeout: '超时（毫秒）',
      timeoutHint: '作用于每次工具调用和资源请求。',
      createHint: '配置模型如何连接到这台服务器。',
      jsonInvalid: 'JSON 无效',
      importTitle: '手动配置',
      importHint: '请从 MCP Servers 的介绍页面复制配置 JSON（mcpServers 格式，可一次导入多个），粘贴到输入框中。',
      importWarn: '配置前请确认来源，甄别风险。',
      importEmpty: '请先粘贴配置。',
      importConfirm: '确认',
      importPlaceholder: '{\n  "mcpServers": {\n    "my-server": {\n      "url": "http://127.0.0.1:3000/mcp",\n      "headers": { "Authorization": "Bearer ..." }\n    }\n  }\n}',
      createTitle: '添加服务器',
      batchImport: '批量粘贴多个服务器',
      editTitle: '编辑服务器',
      importInvalid: '配置无效：请检查 JSON 和每台服务器的字段。',
      imported: '已导入',
      toolsLoading: '正在列出工具…',
      toolsEmpty: '该服务器没有提供工具。',
      toolsTruncated: '该服务器的工具多于显示数量。',
      refreshTools: '刷新',
      toolsCached: '缓存于',
      toolsRefreshing: '正在更新…',
      toolsStale: '已过期',
      toolsDrift: '服务端工具与模型当前挂载的不一致。',
      toolsRaw: '以上为原始工具名，模型看到的是 mcp__<名称>__<工具>。',
      externalTitle: '其他来源的服务器',
      externalHint: '只读。这些服务器由本插件之外的地方声明，配置不在这里修改。',
      externalRegistered: '插件注册',
      externalConfigured: '管理器配置',
      externalComposition: '组合文件',
      externalUnknownStatus: '状态未知',
      externalEmpty: '没有来自其他来源的 MCP 服务器。',
      externalLoadError: '读取其他来源的服务器失败',
      externalToolsEmpty: '这台服务器没有发布工具，可能尚未连接。',
      externalReadOnly: '只读：请到它自己的配置里修改。',
    };

    const CSS = `
/* Page: the settings/plugin-manager shape — 960px column on the base surface. */
.cmm-page{box-sizing:border-box;height:100%;min-height:0;overflow:auto;display:flex;justify-content:center;padding:0 24px;color:var(--dsw-alias-label-primary)}
.cmm-pageInner{box-sizing:border-box;width:100%;max-width:960px;display:flex;flex-direction:column;padding:28px 0 48px}
.cmm-section{display:flex;flex-direction:column;gap:24px;width:100%}
.cmm-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px}
.cmm-heading{display:flex;flex-direction:column;gap:4px;min-width:0}
.cmm-title{margin:0;font-size:20px;line-height:28px;font-weight:500;color:var(--dsw-alias-label-primary)}
.cmm-intro{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}
.cmm-headActions{display:flex;align-items:center;gap:8px;flex:none}
.cmm-msg{margin:0;font-size:12px;line-height:18px}
.cmm-msg--error{color:var(--dsw-alias-state-error-primary)}
.cmm-msg--ok{color:var(--dsw-alias-state-success-primary)}

/* List: hairline rows, the management-list pattern. */
.cmm-rows{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.cmm-row{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:12px 2px;border-bottom:.5px solid var(--dsw-alias-border-l2)}
.cmm-row:last-child{border-bottom:0}
.cmm-avatar{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex:none;width:40px;height:40px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md);color:var(--dsw-alias-label-secondary);font-size:14px;line-height:20px;font-weight:500}
.cmm-rowMain{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.cmm-rowTitle{display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap}
.cmm-name{font-size:13.5px;line-height:20px;font-weight:500;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cmm-rowUrl{font-family:var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px;line-height:16px;color:var(--dsw-alias-label-tertiary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cmm-rowActions{display:inline-flex;align-items:center;gap:8px;flex:none}

/* Tag: the status capsule, toned like the primitives' Tag. */
.cmm-tag{display:inline-flex;align-items:center;border:.5px solid transparent;border-radius:999px;corner-shape:round;padding:1px 8px;font-size:11px;line-height:17px;font-weight:500;white-space:nowrap}
.cmm-tag[data-tone='outline']{border-color:var(--dsw-alias-border-l4);color:var(--dsw-alias-label-tertiary)}
.cmm-tag[data-tone='neutral']{background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-secondary)}
.cmm-tag[data-tone='success']{background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 10%,transparent);color:var(--dsw-alias-state-success-primary)}
.cmm-tag[data-tone='warning']{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%,transparent);color:var(--dsw-alias-state-warn-primary)}
.cmm-tag[data-tone='danger']{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);color:var(--dsw-alias-state-error-primary)}
.cmm-tag--action{cursor:pointer}
@media (hover:hover){.cmm-tag--action:hover{color:var(--dsw-alias-label-primary)}}

/* Buttons: the primitives' Button — md 36px, sm 28px, primary / outline / ghost / danger. */
.cmm-btn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:4px;height:36px;padding:0 14px;border:none;border-radius:var(--dsw-radius-md);background:transparent;font:inherit;font-size:14px;line-height:22px;color:var(--dsw-alias-label-primary);cursor:pointer}
.cmm-btn:disabled{cursor:not-allowed;opacity:.4}
.cmm-btn--sm{height:28px;padding:0 10px;font-size:12px;line-height:18px;border-radius:var(--dsw-radius-sm)}
.cmm-btn--primary{background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground)}
@media (hover:hover){.cmm-btn--primary:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover)}}
.cmm-btn--secondary{border:.5px solid transparent;box-shadow:inset 0 0 0 var(--dsh-hairline-width,.5px) var(--dsh-button-outline-color,var(--dsw-alias-border-l3))}
@media (hover:hover){.cmm-btn--secondary:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}
.cmm-btn--danger{color:var(--dsw-alias-state-error-primary);border:.5px solid transparent;box-shadow:inset 0 0 0 var(--dsh-hairline-width,.5px) color-mix(in srgb,var(--dsw-alias-state-error-primary) 30%,transparent)}
@media (hover:hover){.cmm-btn--danger:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-danger)}}
.cmm-disclosure{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex:none;width:16px;height:16px;padding:0;border:none;border-radius:var(--dsw-radius-xs);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:10px;line-height:1;cursor:pointer}
@media (hover:hover){.cmm-disclosure:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.cmm-iconBtn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex:none;width:28px;height:28px;padding:0;border:none;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:16px;line-height:1;cursor:pointer}
@media (hover:hover){.cmm-iconBtn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}

/* Switch: the primitives' Switch, keyed off aria-checked. */
.cmm-switch{box-sizing:border-box;position:relative;flex:0 0 auto;width:36px;height:20px;padding:2px;border:0;border-radius:999px;corner-shape:round;background:var(--dsw-alias-border-l3);cursor:pointer}
.cmm-switch[aria-checked='true']{background:var(--dsw-alias-brand-primary)}
.cmm-switch:disabled{cursor:default;opacity:.5}
.cmm-switch:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
.cmm-switchThumb{display:block;width:16px;height:16px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-label-primary-foreground);transition:transform 120ms ease}
.cmm-switch[aria-checked='false'] .cmm-switchThumb{background:var(--dsw-alias-switch-thumb)}
.cmm-switch[aria-checked='true'] .cmm-switchThumb{transform:translateX(16px)}

/* Fields: the settings form's field geometry. */
.cmm-field{display:flex;flex-direction:column;gap:6px;min-width:0}
.cmm-label{font-size:13px;line-height:20px;font-weight:500;color:var(--dsw-alias-label-primary)}
.cmm-input{box-sizing:border-box;width:100%;padding:6px 12px;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px}
input.cmm-input,.cmm-select{box-sizing:border-box;width:100%;height:32px;padding:0 12px}
.cmm-select{border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-3);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px}
textarea.cmm-input{padding:8px 12px;resize:vertical}
textarea.cmm-code{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:12px;line-height:18px;tab-size:2}
.cmm-input:focus,.cmm-select:focus{outline:none;border-color:var(--dsw-alias-state-business-primary);box-shadow:inset 0 0 0 .5px var(--dsw-alias-state-business-primary)}
.cmm-input:disabled,.cmm-select:disabled{opacity:.6}
.cmm-hint{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.cmm-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}

/* Tabs: the primitives' SegmentedTabs — sliding indicator inside a module track. */
.cmm-tabs{position:relative;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-self:flex-start;padding:4px;border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-bg-module-platform)}
.cmm-tabsIndicator{position:absolute;inset:4px auto 4px 4px;box-sizing:border-box;width:calc((100% - 8px)/2);border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-3);transition:transform 180ms ease;pointer-events:none}
.cmm-tab{position:relative;height:34px;padding:0 12px;border:none;border-radius:var(--dsw-radius-md);background:transparent;font:inherit;font-size:14px;line-height:20px;color:var(--dsw-alias-label-secondary);cursor:pointer}
.cmm-tab[aria-selected='true']{color:var(--dsw-alias-label-primary);font-weight:500}
.cmm-tab:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}

/* Enabled row and advanced block: settings rows, hairline separated. */
.cmm-switchRow{display:flex;align-items:center;gap:12px;padding:12px 0;border-top:.5px solid var(--dsw-alias-border-l2)}
.cmm-switchText{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0}
.cmm-switchTitle{font-size:13px;line-height:20px;font-weight:500;color:var(--dsw-alias-label-primary)}
.cmm-advToggle{display:flex;align-items:center;gap:8px;width:100%;padding:12px 0;border:none;border-top:.5px solid var(--dsw-alias-border-l2);background:transparent;font:inherit;font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary);cursor:pointer;text-align:left}
.cmm-advMeta{margin-left:auto;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.cmm-advGlyph{flex:none;font-size:10px;color:var(--dsw-alias-label-tertiary)}
.cmm-advBody{display:flex;flex-direction:column;gap:14px;padding:4px 0 12px}

/* Catalog panel under an expanded row: indented past the icon, on a hairline. */
.cmm-tools{flex-basis:100%;margin:4px 0 0 54px;padding-top:12px;border-top:.5px solid var(--dsw-alias-border-l2);display:flex;flex-direction:column;gap:8px}
.cmm-toolsNote{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.cmm-toolsNote--error{color:var(--dsw-alias-state-error-primary)}
.cmm-toolList{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px}
.cmm-tool{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:11px;line-height:17px;padding:1px 8px;border:.5px solid var(--dsw-alias-border-l4);border-radius:999px;color:var(--dsw-alias-label-secondary)}
.cmm-toolDefs{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.cmm-toolDef{display:flex;flex-direction:column;gap:2px;padding:8px 0;border-bottom:.5px solid var(--dsw-alias-border-l2)}
.cmm-toolDef:last-child{border-bottom:0}
.cmm-toolName{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:12px;line-height:18px;color:var(--dsw-alias-label-primary)}
.cmm-toolDesc{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}

/* Read-only block: servers declared outside this plugin. */
.cmm-external{display:flex;flex-direction:column;gap:10px;padding-top:20px;border-top:.5px solid var(--dsw-alias-border-l2)}
.cmm-externalHead{display:flex;align-items:flex-start;justify-content:space-between;gap:16px}
.cmm-externalHeading{display:flex;flex-direction:column;gap:4px;min-width:0}
.cmm-externalTitle{margin:0;font-size:14px;line-height:22px;font-weight:500;color:var(--dsw-alias-label-primary)}

/* Empty state. */
.cmm-empty{box-sizing:border-box;padding:32px 16px;border:.5px dashed var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-xl);font-size:13px;line-height:20px;color:var(--dsw-alias-label-tertiary);text-align:center}

/* Modal: the primitives' Modal — blurred mask, layer-2 card, prominent elevation. */
.cmm-overlay{pointer-events:auto;position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:24px}
.cmm-overlay::before{content:'';position:absolute;inset:0;background:var(--dsw-alias-bg-mask-1);backdrop-filter:var(--dsw-mask-blur);animation:cmmFade var(--ds-transition-duration,150ms) ease}
.cmm-modal{position:relative;z-index:1;box-sizing:border-box;display:flex;flex-direction:column;width:min(560px,100%);max-height:min(800px,100%);overflow:hidden;border-radius:var(--dsw-radius-panel);background:var(--dsw-alias-bg-layer-2);box-shadow:var(--dsw-elevation-prominent);animation:cmmFade var(--ds-transition-duration,150ms) ease}
.cmm-modalHead{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:22px 24px 12px}
.cmm-modalTitle{margin:0;font-size:16px;line-height:24px;font-weight:500;color:var(--dsw-alias-label-primary)}
.cmm-modalBody{display:flex;flex-direction:column;gap:14px;min-width:0;min-height:0;margin-top:8px;padding:0 24px;overflow-y:auto}
.cmm-modalFooter{display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-top:20px;padding:0 24px 24px}
.cmm-spacer{flex:1}
.cmm-warn{font-size:12px;line-height:18px;color:var(--dsw-alias-state-warn-primary)}
@keyframes cmmFade{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion:reduce){.cmm-overlay::before,.cmm-modal,.cmm-switchThumb,.cmm-tabsIndicator{animation:none;transition:none}}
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

    /** Host route that serves the read-only report of servers owned elsewhere. */
    const EXTERNAL_ROUTE = '/dsh-kjsjs-mcp/external';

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
         *
         * The route answers from a cache the Host keeps on disk, so a plain
         * call paints at once. `refresh` forces a new `tools/list`, and `wait`
         * blocks until an outdated cache has been re-read.
         * @param server - server key.
         * @param options - `refresh` and/or `wait`.
         * @returns the payload: tools, the epoch ms they were read at, and
         *   whether they are older than the refresh window, plus a refresh
         *   error when a forced refresh failed against a usable cache.
         */
        async catalog(server, options) {
          const params = new URLSearchParams({ server });
          if (options && options.refresh) params.set('refresh', '1');
          if (options && options.wait) params.set('wait', '1');
          const res = await fetch(TOOLS_ROUTE + '?' + params.toString(), {
            headers: { Accept: 'application/json' },
            cache: 'no-store',
          });
          if (!res.ok) throw new Error('catalog HTTP ' + res.status);
          const data = await res.json();
          if (!data || !Array.isArray(data.tools)) throw new Error('catalog payload');
          return data;
        },
        /**
         * The read-only report of MCP servers this plugin does not manage.
         *
         * The manager Remote cannot answer it: `list()` covers only configured
         * entries and registrations, and a composition row is invisible there.
         * The Host route reads the Loader composition and the tool registry
         * instead, so this is the second loopback call the page makes.
         * @returns the server rows.
         */
        async external() {
          const res = await fetch(EXTERNAL_ROUTE, {
            headers: { Accept: 'application/json' },
            cache: 'no-store',
          });
          if (!res.ok) throw new Error('external HTTP ' + res.status);
          const data = await res.json();
          return data && Array.isArray(data.servers) ? data.servers : [];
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
     * @param source - the raw entry.
     * @param t - locale lookup.
     * @param options.faithful - editing an existing entry rather than importing
     *   a pasted one: keep `type` and `name` as they are, so the JSON view shows
     *   what is stored and a save stores what the view showed.
     */
    function normalizeEntry(source, t, options) {
      const faithful = !!(options && options.faithful);
      if (!source || typeof source !== 'object' || Array.isArray(source)) throw new Error(t('importInvalid'));
      const entry = { ...source };
      const url = (entry.url || '').toString().trim();
      const command = (entry.command || '').toString().trim();
      const declared = (entry.type || entry.transport || '').toString().trim().toLowerCase();
      if (command) entry.transport = 'stdio';
      else if (!url) throw new Error(t('invalidUrl'));
      else if (declared === 'sse') throw new Error(t('sseUnsupported'));
      else entry.transport = TRANSPORTS[declared] || 'streamable-http';
      if (!faithful) {
        delete entry.type;
        delete entry.name;
      }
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

    /** The keys the form edits itself; every other key of an entry is kept verbatim. */
    const FORM_FIELDS = ['transport', 'url', 'headers', 'enabled', 'toolCallTimeoutMs', 'command', 'args'];

    /**
     * Keys the form cannot show. They live only in the JSON view, so the form
     * names them instead of letting them disappear from sight.
     * @param base - the entry the editor was opened with.
     */
    function hiddenFields(base) {
      if (!base || typeof base !== 'object' || Array.isArray(base)) return [];
      return Object.keys(base).filter(key => FORM_FIELDS.indexOf(key) < 0);
    }

    /**
     * Build the entry the form describes. Every field the form has no input for
     * (type, startupTimeoutMs, reconnect, …) comes back untouched and in place,
     * so switching to JSON shows the whole entry and a save never drops one.
     *
     * The transport decides which fields apply: a stdio entry keeps
     * command/args and drops the HTTP ones, and a Streamable HTTP entry does the
     * reverse, so a flip between them cannot store a mixed entry.
     * @param d - the draft: `base` holds the stored entry, the rest the form.
     */
    function formEntry(d) {
      const source = d.base && typeof d.base === 'object' && !Array.isArray(d.base) ? d.base : {};
      const entry = { ...source };
      const transport = d.transport || entry.transport || 'streamable-http';
      entry.transport = transport;
      if (transport === 'stdio') {
        delete entry.url;
        delete entry.headers;
        if ('command' in d) {
          const command = String(d.command || '').trim();
          if (command) entry.command = command; else delete entry.command;
        }
        if ('argsText' in d) {
          const args = String(d.argsText || '').split('\n').map(line => line.trim()).filter(Boolean);
          if (args.length > 0) entry.args = args; else delete entry.args;
        }
      } else {
        delete entry.command;
        delete entry.args;
        delete entry.env;
        delete entry.cwd;
        if ('url' in d) {
          const url = String(d.url || '').trim();
          if (url) entry.url = url; else delete entry.url;
        }
        if ('headersText' in d) {
          const headers = parseHeaders(d.headersText);
          if (Object.keys(headers).length > 0) entry.headers = headers; else delete entry.headers;
        }
      }
      if ('enabled' in d) entry.enabled = !!d.enabled;
      if ('timeoutText' in d) {
        const raw = String(d.timeoutText || '').trim();
        const timeout = Number(raw);
        if (raw && Number.isFinite(timeout) && timeout > 0) entry.toolCallTimeoutMs = timeout;
        else delete entry.toolCallTimeoutMs;
      }
      return entry;
    }

    /**
     * Build the entry to save.
     * @returns `{ name, entry }`, where `name` is the config key to file it under.
     */
    function buildEntry(d, t) {
      if (d.mode === 'json') {
        const { name, raw } = resolveSource(d, t);
        return { name, entry: normalizeEntry(raw, t, { faithful: true }) };
      }
      const entry = formEntry(d);
      if (!entry.url && entry.transport !== 'stdio') throw new Error(t('invalidUrl'));
      return { name: (d.name || '').trim(), entry };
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

    /** The endpoint a reference line shows: a URL, or a stdio command line. */
    function endpointOf(entry) {
      if (!entry) return '';
      if (entry.transport === 'stdio') {
        const args = Array.isArray(entry.args) && entry.args.length > 0 ? ' ' + entry.args.join(' ') : '';
        return ((entry.command || '') + args).trim();
      }
      return entry.url || '';
    }

    function statusInfo(status, t) {
      if (!status) return { text: '', tone: 'outline' };
      switch (status.state) {
        case 'connected': return { text: t('statusConnected'), tone: 'success' };
        case 'connecting': return { text: t('statusConnecting'), tone: 'warning' };
        case 'reconnecting': return { text: t('statusReconnecting'), tone: 'warning' };
        case 'disabled': return { text: t('statusDisabled'), tone: 'outline' };
        case 'failed': return { text: t('statusFailed'), tone: 'danger' };
        case 'closed': return { text: t('statusClosed'), tone: 'outline' };
        case 'waiting-credentials': return { text: t('statusWaitingCredentials'), tone: 'warning' };
        default: return { text: status.state, tone: 'outline' };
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
            h('h2', { className: 'cmm-modalTitle' }, title),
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
        className: 'cmm-switch',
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
      const [external, setExternal] = useState({ state: 'idle', servers: [], error: null });
      const [externalOpen, setExternalOpen] = useState({});

      const load = useCallback(async () => {
        try {
          const c = await ops.loadConfig();
          setConfig(c);
        } catch (e) {
          setMessage({ kind: 'error', text: t('loadError') + ': ' + (e && e.message || e) });
        }
      }, [ops, t]);

      /**
       * Re-read the servers owned elsewhere. The Host answers from memory, so
       * this is a cheap call; it stays a manual button because a foreign
       * server's status changes without a page event.
       */
      const loadExternal = useCallback(async () => {
        setExternal(prev => ({ ...prev, state: prev.servers.length > 0 ? 'refreshing' : 'loading', error: null }));
        try {
          const servers = await ops.external();
          setExternal({ state: 'ready', servers, error: null });
        } catch (e) {
          setExternal(prev => ({ ...prev, state: 'error', error: (e && e.message) || String(e) }));
        }
      }, [ops]);

      useEffect(() => {
        load();
        loadExternal();
        const dispose = ops.watch(setViews, e => setMessage({ kind: 'error', text: String(e && e.message || e) }));
        return dispose;
      }, [ops, load, loadExternal]);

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

      /** The entry a new server starts from. */
      function blankEntry() {
        return { transport: 'streamable-http', enabled: true };
      }

      /**
       * Read a complete entry into the form fields, keeping the draft's own
       * state (name, tab, advanced, …).
       * @param current - the draft fields to keep.
       * @param entry - the entry to read; it also becomes the form's base, so
       *   the fields the form does not own survive the next save.
       */
      function draftFromEntry(current, entry) {
        return {
          ...current,
          transport: entry.transport === 'stdio' ? 'stdio' : 'streamable-http',
          url: entry.url || '',
          command: entry.command || '',
          argsText: Array.isArray(entry.args) ? entry.args.join('\n') : '',
          timeoutText: entry.toolCallTimeoutMs === undefined ? '' : String(entry.toolCallTimeoutMs),
          headersText: headersToText(entry.headers),
          enabled: entry.enabled !== false,
          base: entry,
          mode: 'form',
          jsonError: null,
        };
      }

      /**
       * One editor state for Add and Edit; `tab` says which pane is showing.
       * @param name - config key, empty while adding.
       * @param entry - the complete entry the editor starts from.
       * @param isNew - whether saving creates the server.
       */
      function draftOf(name, entry, isNew) {
        return draftFromEntry({
          name,
          isNew,
          tab: 'form',
          advanced: false,
          jsonText: JSON.stringify(entry, null, 2),
        }, entry);
      }

      function openEdit(name) {
        setDraft(draftOf(name, config.servers[name] || {}, false));
        setMessage(null);
        setModal({ kind: 'editor', name, isNew: false });
      }

      function openAdd() {
        setDraft(draftOf('', blankEntry(), true));
        setMessage(null);
        setModal({ kind: 'editor', name: '', isNew: true });
      }

      /** The batch path: paste one or more servers as `mcpServers` JSON. */
      function openImport() {
        setImportText('');
        setMessage(null);
        setModal({ kind: 'import' });
      }

      /**
       * Apply a form edit: merge it into the entry and re-render the JSON, so
       * the two panes never show different values.
       * @param patch - the form fields that changed.
       */
      function updateForm(patch) {
        if (!draft) return;
        let base = draft.base;
        // An edit typed into the JSON pane but not blurred yet still wins.
        if (draft.mode === 'json') {
          try {
            const parsed = JSON.parse(draft.jsonText);
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) base = parsed;
          } catch { /* the inline JSON error already reports it */ }
        }
        const next = { ...draft, ...patch, base, mode: 'form', jsonError: null };
        next.base = formEntry(next);
        next.jsonText = JSON.stringify(next.base, null, 2);
        setDraft(next);
      }

      /**
       * Switch the editor pane. The JSON is rebuilt from the form on the way
       * in; coming back, whatever parses is applied to the form again. JSON
       * that does not parse stays on screen but leaves the form in charge, so
       * a save cannot be blocked by text the form already reflects.
       * @param tab - 'form' or 'json'.
       */
      function showTab(tab) {
        if (!draft || draft.tab === tab) return;
        if (tab === 'json') {
          const base = formEntry(draft);
          setDraft({ ...draft, tab: 'json', base, mode: 'form', jsonText: JSON.stringify(base, null, 2), jsonError: null });
          return;
        }
        try {
          const { entry, name, flattened } = parseJsonEntry(draft.jsonText);
          setDraft({
            ...draftFromEntry(draft, entry),
            tab: 'form',
            name: draft.isNew && !draft.name && name ? name : draft.name,
            jsonText: flattened ? JSON.stringify(entry, null, 2) : draft.jsonText,
          });
        } catch (e) {
          setDraft({ ...draft, tab: 'form', mode: 'form', jsonError: (e && e.message) || t('jsonInvalid') });
        }
      }

      /**
       * Parse the JSON pane into one entry, accepting the `mcpServers` envelope
       * for a single server.
       * @param text - the JSON text.
       * @returns the entry, the name a pasted envelope carries, and whether it
       *   came from an envelope.
       * @throws when the text is not JSON, not an object, or an envelope with
       *   several servers (the batch importer owns that case).
       */
      function parseJsonEntry(text) {
        let parsed;
        try {
          parsed = JSON.parse(text);
        } catch (e) {
          throw new Error((e && e.message) || t('jsonInvalid'));
        }
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error(t('jsonInvalid'));
        const split = splitServers(parsed, t);
        if (!split.map) return { entry: parsed, name: undefined, flattened: false };
        const keys = Object.keys(split.map);
        if (keys.length !== 1) throw new Error(t('pickServer') + ': ' + keys.join(', '));
        return { entry: normalizeEntry(split.map[keys[0]], t, { faithful: true }), name: keys[0], flattened: true };
      }

      /**
       * Apply the JSON pane to the form when it parses, and report it inline
       * when it does not. Text that fails to parse stays on screen.
       * @param text - the JSON textarea's value; defaults to the draft's.
       */
      function applyJson(text) {
        if (!draft) return;
        const source = text === undefined ? draft.jsonText : text;
        const keep = (message) => setDraft({ ...draft, jsonText: source, mode: 'json', jsonError: message });
        let parsed;
        try {
          parsed = parseJsonEntry(source);
        } catch (e) {
          return keep((e && e.message) || t('jsonInvalid'));
        }
        const { entry, name, flattened } = parsed;

        setDraft({
          ...draftFromEntry(draft, entry),
          // A pasted entry may carry its own name; keep a typed one.
          name: draft.isNew && !draft.name && (name || typeof entry.name === 'string') ? (name || entry.name) : draft.name,
          jsonText: flattened ? JSON.stringify(entry, null, 2) : source,
        });
      }

      // A changed tool count means the server relisted its tools, so the catalog
      // the panel shows is behind the model: re-read it. The Host also refreshes
      // in the background on the same signal, so the two requests coalesce.
      useEffect(() => {
        for (const name of Object.keys(openTools)) {
          if (!openTools[name]) continue;
          const entry = config.servers[name] || {};
          if (entry.toolLoading === 'on-demand') continue;
          const view = views.find(item => item.name === name);
          if (!view || !view.status || view.status.state !== 'connected') continue;
          const cached = toolCache[name];
          const known = cached ? (cached.tools ? cached.tools.length : (cached.names ? cached.names.length : null)) : null;
          if (known !== null && known !== view.status.toolCount) loadTools(name);
        }
      }, [views]);

      const names = Object.keys(config.servers || {});

      /**
       * List one server's tools with descriptions.
       *
       * The Host keeps the catalog and serves it from a cache it also writes to
       * disk, so a plain call paints at once and a catalog older than the
       * refresh window is replaced when the Host's re-read lands (`wait`). The
       * Refresh button forces that re-read instead. When the route is
       * unreachable (an Electron page over file://), fall back to a probe, which
       * returns names only; a probe connects, lists and closes without
       * registering anything, so it never disturbs a live connection.
       * @param name - server key.
       * @param options.refresh - force a new `tools/list`.
       */
      async function loadTools(name, options) {
        const force = !!(options && options.refresh);
        setToolCache(prev => ({
          ...prev,
          // Keep whatever the panel already shows (tools, names, even an
          // error) until the new answer arrives: a load in flight must never
          // leave an entry that has nothing to render.
          [name]: { ...(prev[name] || {}), loading: !prev[name], refreshing: true },
        }));
        try {
          const data = await ops.catalog(name, force ? { refresh: true } : undefined);
          setToolCache(prev => ({
            ...prev,
            [name]: { tools: data.tools, at: data.at, stale: !!data.stale, refreshing: false, error: data.error || null },
          }));
          if (!force && data.stale) {
            const fresh = await ops.catalog(name, { wait: true });
            setToolCache(prev => ({
              ...prev,
              [name]: { ...prev[name], tools: fresh.tools, at: fresh.at, stale: !!fresh.stale, refreshing: false, error: fresh.error || null },
            }));
          }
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
                  refreshing: false,
                }
              // Keep what the panel already lists, and say why it is stale.
              : { ...(prev[name] || {}), loading: false, refreshing: false, error: (res && res.message) || t('probeFail') },
          }));
        } catch (e) {
          setToolCache(prev => ({ ...prev, [name]: { ...(prev[name] || {}), loading: false, refreshing: false, error: (e && e.message) || String(e) } }));
        }
      }

      function toggleTools(name) {
        const open = !openTools[name];
        setOpenTools(prev => ({ ...prev, [name]: open }));
        if (open && !toolCache[name]) loadTools(name);
      }

      /**
       * The catalog panel for one expanded row.
       * @param name - server key.
       * @param status - its live status, for the drift notice.
       */
      function toolPanel(name, status) {
        const tools = toolCache[name];
        const refreshing = !!(tools && tools.refreshing);
        const footer = h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
          h('button', {
            type: 'button',
            className: 'cmm-btn cmm-btn--secondary cmm-btn--sm',
            disabled: refreshing,
            onClick: () => loadTools(name, { refresh: true }),
          }, refreshing ? t('toolsRefreshing') : t('refreshTools')),
          tools && tools.at ? h('span', { className: 'cmm-toolsNote' }, t('toolsCached') + ' ' + new Date(tools.at).toLocaleTimeString()) : null,
          tools && tools.stale && !refreshing ? h('span', { className: 'cmm-toolsNote' }, t('toolsStale')) : null,
        );
        // The catalog and the model can disagree: the server listed a new set
        // after the live connection synced. Say so, and offer the one action
        // that makes the model see it.
        const entry = config.servers[name] || {};
        const drift = tools && tools.tools && status && status.state === 'connected'
          && entry.toolLoading !== 'on-demand'
          && typeof status.toolCount === 'number'
          && tools.tools.length !== status.toolCount
          ? h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
              h('span', { className: 'cmm-toolsNote' }, t('toolsDrift')),
              h('button', {
                type: 'button',
                className: 'cmm-btn cmm-btn--secondary cmm-btn--sm',
                disabled: busy === ('restart:' + name),
                onClick: () => doRestart(name),
              }, t('restart')),
            )
          : null;
        if (!tools || tools.loading) {
          return h('div', { className: 'cmm-tools' }, h('p', { className: 'cmm-toolsNote' }, t('toolsLoading')));
        }
        if (tools.error && !tools.tools) {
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
            tools.error ? h('p', { className: 'cmm-toolsNote cmm-toolsNote--error' }, tools.error) : null,
            drift,
            footer,
          );
        }
        // A probe may have failed or still be running; the panel keeps its
        // footer rather than reading fields the entry does not have.
        const probed = Array.isArray(tools.names) ? tools.names : [];
        const identity = tools.serverInfo
          ? (tools.serverInfo.name + ' ' + (tools.serverInfo.version || '')).trim() + ' · '
          : '';
        return h('div', { className: 'cmm-tools' },
          h('p', { className: 'cmm-toolsNote' },
            identity + probed.length + ' ' + t('tools') + (tools.durationMs ? ' · ' + tools.durationMs + 'ms' : ''),
          ),
          probed.length > 0
            ? h('ul', { className: 'cmm-toolList' }, probed.map(tool => h('li', { key: tool, className: 'cmm-tool' }, tool)))
            : h('p', { className: 'cmm-toolsNote' }, t('toolsEmpty')),
          tools.truncated ? h('p', { className: 'cmm-toolsNote' }, t('toolsTruncated')) : null,
          probed.length > 0 ? h('p', { className: 'cmm-toolsNote' }, t('toolsRaw')) : null,
          tools.error ? h('p', { className: 'cmm-toolsNote cmm-toolsNote--error' }, tools.error) : null,
          footer,
        );
      }

      /**
       * One row of the read-only block: a server this plugin does not manage.
       * Nothing here writes configuration — the entry lives in another
       * composition row or another plugin, so the row only reports.
       * @param row - one server from the Host report.
       */
      function externalRow(row) {
        const open = !!externalOpen[row.name];
        const toggle = () => setExternalOpen(prev => ({ ...prev, [row.name]: !open }));
        const sourceLabel = row.source === 'composition'
          ? t('externalComposition')
          : (row.configured ? t('externalConfigured') : t('externalRegistered'));
        const info = row.status ? statusInfo(row.status, t) : { text: t('externalUnknownStatus'), tone: 'outline' };
        const count = row.tools.length;
        return h('li', { key: row.name, className: 'cmm-row' },
          h('button', {
            type: 'button',
            className: 'cmm-disclosure',
            'aria-expanded': open,
            'aria-label': t('tools'),
            title: t('tools'),
            onClick: toggle,
          }, open ? '▾' : '▸'),
          h('span', { className: 'cmm-avatar' }, (row.name[0] || '?').toUpperCase()),
          h('span', { className: 'cmm-rowMain' },
            h('span', { className: 'cmm-rowTitle' },
              h('span', { className: 'cmm-name' }, row.name),
              h('span', { className: 'cmm-tag', 'data-tone': 'neutral' }, sourceLabel),
              h('span', { className: 'cmm-tag', 'data-tone': info.tone }, info.text),
              count > 0
                ? h('span', { className: 'cmm-tag cmm-tag--action', 'data-tone': 'outline', role: 'button', tabIndex: 0, onClick: toggle }, count + ' ' + t('tools'))
                : null,
              row.enabled === false ? h('span', { className: 'cmm-tag', 'data-tone': 'outline' }, t('statusDisabled')) : null,
            ),
            h('span', { className: 'cmm-rowUrl' }, row.endpoint || ''),
          ),
          open
            ? h('div', { className: 'cmm-tools' },
                count > 0
                  ? h('ul', { className: 'cmm-toolDefs' }, row.tools.map(tool => h('li', { key: tool.name, className: 'cmm-toolDef' },
                      h('code', { className: 'cmm-toolName' }, tool.name),
                      tool.description ? h('span', { className: 'cmm-toolDesc' }, tool.description) : null,
                    )))
                  : h('p', { className: 'cmm-toolsNote' }, t('externalToolsEmpty')),
                h('p', { className: 'cmm-toolsNote' }, t('externalReadOnly')),
              )
            : null,
        );
      }

      const externalBlock = h('div', { className: 'cmm-external' },
        h('div', { className: 'cmm-externalHead' },
          h('div', { className: 'cmm-externalHeading' },
            h('h3', { className: 'cmm-externalTitle' }, t('externalTitle')),
            h('p', { className: 'cmm-hint' }, t('externalHint')),
          ),
          h('button', {
            type: 'button',
            className: 'cmm-btn cmm-btn--secondary cmm-btn--sm',
            disabled: external.state === 'loading' || external.state === 'refreshing',
            onClick: loadExternal,
          }, external.state === 'loading' || external.state === 'refreshing' ? t('toolsRefreshing') : t('refreshTools')),
        ),
        external.error
          ? h('p', { className: 'cmm-msg cmm-msg--error', role: 'alert' }, t('externalLoadError') + ': ' + external.error)
          : null,
        external.servers.length > 0
          ? h('ul', { className: 'cmm-rows' }, external.servers.map(externalRow))
          : (external.state === 'idle' || external.state === 'loading' || external.state === 'refreshing')
            ? h('p', { className: 'cmm-hint' }, t('toolsLoading'))
            : (external.error ? null : h('p', { className: 'cmm-hint' }, t('externalEmpty'))),
      );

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
          h('span', { className: 'cmm-avatar' }, (name[0] || '?').toUpperCase()),
          h('span', { className: 'cmm-rowMain' },
            h('span', { className: 'cmm-rowTitle' },
              h('span', { className: 'cmm-name' }, name),
              h('span', { className: 'cmm-tag', 'data-tone': info.tone }, info.text),
              status.state === 'connected'
                ? h('span', { className: 'cmm-tag cmm-tag--action', 'data-tone': 'outline', role: 'button', tabIndex: 0, onClick: () => toggleTools(name) }, status.toolCount + ' ' + t('tools'))
                : null,
            ),
            h('span', { className: 'cmm-rowUrl' }, entry.url || ''),
          ),
          h('span', { className: 'cmm-rowActions' },
            h('button', { type: 'button', className: 'cmm-btn cmm-btn--secondary cmm-btn--sm', disabled: busy === ('probe:' + name), onClick: () => doProbe(name) }, busy === ('probe:' + name) ? t('testing') : t('test')),
            h('button', { type: 'button', className: 'cmm-btn cmm-btn--secondary cmm-btn--sm', disabled: busy === ('restart:' + name), onClick: () => doRestart(name) }, busy === ('restart:' + name) ? t('restarting') : t('restart')),
            h('button', { type: 'button', className: 'cmm-btn cmm-btn--secondary cmm-btn--sm', onClick: () => openEdit(name) }, t('edit')),
            h(Toggle, { checked: enabled, disabled: busy === ('toggle:' + name), onChange: v => doToggle(name, v) }),
          ),
          open ? toolPanel(name, status) : null,
        );
      });

      /** One labelled control with its optional hint. */
      function field(label, control, hint) {
        return h('div', { className: 'cmm-field' },
          h('span', { className: 'cmm-label' }, label),
          control,
          hint ? h('span', { className: 'cmm-hint' }, hint) : null,
        );
      }

      /**
       * The form pane: the fields someone usually edits, then the advanced
       * block. Everything the form does not own is named under it and lives in
       * the JSON pane, so nothing stored is out of sight.
       * @param d - the editor draft.
       */
      function formPanel(d) {
        const stdio = d.transport === 'stdio';
        const extras = hiddenFields(d.base);
        const headerCount = Object.keys(parseHeaders(d.headersText)).length;
        const advancedMeta = [
          !stdio && headerCount > 0 ? t('headers') + ' ' + headerCount : '',
          d.timeoutText ? t('timeout') + ' ' + d.timeoutText : '',
        ].filter(Boolean).join(' · ');
        return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
          h('div', { className: 'cmm-grid' },
            field(t('name'),
              h('input', { className: 'cmm-input', value: d.name, disabled: !d.isNew, placeholder: 'my-server', onChange: e => setDraft({ ...d, name: e.target.value }) })),
            field(t('transport'),
              h('select', {
                className: 'cmm-select',
                value: d.transport,
                onChange: e => updateForm({ transport: e.target.value }),
              },
                h('option', { value: 'streamable-http' }, t('transportHttp')),
                h('option', { value: 'stdio' }, t('transportStdio')),
              )),
          ),
          stdio
            ? field(t('command'),
                h('input', { className: 'cmm-input', value: d.command, placeholder: 'npx', onChange: e => updateForm({ command: e.target.value }) }))
            : field(t('url'),
                h('input', { className: 'cmm-input', value: d.url, placeholder: 'http://127.0.0.1:3000/mcp', onChange: e => updateForm({ url: e.target.value }) })),
          stdio
            ? field(t('args'),
                h('textarea', { className: 'cmm-input cmm-code', value: d.argsText, rows: 3, spellCheck: false, onChange: e => updateForm({ argsText: e.target.value }) }),
                t('argsHint'))
            : null,
          h('div', { className: 'cmm-switchRow' },
            h('span', { className: 'cmm-switchText' },
              h('span', { className: 'cmm-switchTitle' }, t('enabled')),
              h('span', { className: 'cmm-hint' }, t('enabledHint')),
            ),
            h(Toggle, { checked: !!d.enabled, onChange: v => updateForm({ enabled: v }) }),
          ),
          h('div', null,
            h('button', {
              type: 'button',
              className: 'cmm-advToggle',
              'aria-expanded': !!d.advanced,
              onClick: () => setDraft({ ...d, advanced: !d.advanced }),
            },
              h('span', null, t('advanced')),
              advancedMeta ? h('span', { className: 'cmm-advMeta' }, advancedMeta) : null,
              h('span', { className: 'cmm-advGlyph' }, d.advanced ? '▾' : '▸'),
            ),
            d.advanced
              ? h('div', { className: 'cmm-advBody' },
                  stdio
                    ? null
                    : field(t('headers'),
                        h('textarea', { className: 'cmm-input', value: d.headersText, rows: 4, spellCheck: false, placeholder: 'Authorization: Bearer ...', onChange: e => updateForm({ headersText: e.target.value }) }),
                        t('headersHint')),
                  field(t('timeout'),
                    h('input', { className: 'cmm-input', value: d.timeoutText, inputMode: 'numeric', placeholder: '30000', onChange: e => updateForm({ timeoutText: e.target.value }) }),
                    t('timeoutHint')),
                )
              : null,
          ),
          extras.length ? h('span', { className: 'cmm-hint' }, t('extrasKept') + extras.join(', ')) : null,
        );
      }

      /** The JSON pane: the complete entry, editable. */
      function jsonPanel(d) {
        return h('div', { className: 'cmm-field' },
          h('span', { className: 'cmm-label' }, t('jsonAll')),
          h('textarea', {
            className: 'cmm-input cmm-code',
            value: d.jsonText,
            rows: 16,
            spellCheck: false,
            onChange: e => setDraft({ ...d, jsonText: e.target.value, mode: 'json', jsonError: null }),
            onBlur: () => applyJson(),
          }),
          h('span', { className: 'cmm-hint' }, t('jsonHint')),
          d.jsonError ? h('p', { className: 'cmm-msg cmm-msg--error', role: 'alert' }, d.jsonError) : null,
        );
      }

      /**
       * The Add/Edit body: a Form/JSON tab bar over the two panes.
       * @param d - the editor draft.
       */
      function editorFields(d) {
        const tab = (id, label) => h('button', {
          type: 'button',
          role: 'tab',
          className: 'cmm-tab',
          'aria-selected': d.tab === id,
          onClick: () => showTab(id),
        }, label);
        return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
          h('div', { className: 'cmm-tabs', role: 'tablist' },
            h('span', { className: 'cmm-tabsIndicator', 'aria-hidden': 'true', style: { transform: d.tab === 'json' ? 'translateX(100%)' : 'none' } }),
            tab('form', t('tabForm')),
            tab('json', t('tabJson')),
          ),
          d.tab === 'json' ? jsonPanel(d) : formPanel(d),
        );
      }

      return h('div', { className: 'cmm-section' },
        h('div', { className: 'cmm-head' },
          h('div', { className: 'cmm-heading' },
            h('h2', { className: 'cmm-title' }, t('title')),
            h('p', { className: 'cmm-intro' }, t('intro')),
          ),
          h('div', { className: 'cmm-headActions' },
            h('button', { type: 'button', className: 'cmm-btn cmm-btn--primary', onClick: openAdd }, t('add')),
          ),
        ),
        message && !modal ? h('p', { className: 'cmm-msg ' + (message.kind === 'ok' ? 'cmm-msg--ok' : 'cmm-msg--error'), role: 'alert' }, message.text) : null,
        names.length > 0
          ? h('ul', { className: 'cmm-rows' }, rows)
          : h('div', { className: 'cmm-empty' }, t('noServers')),
        externalBlock,

        modal && modal.kind === 'editor'
          ? h(Modal, {
              title: modal.isNew ? t('createTitle') : t('editTitle') + ' · ' + modal.name,
              onClose: closeModal,
              footer: [
                modal.isNew
                  ? h('button', { key: 'batch', type: 'button', className: 'cmm-btn cmm-btn--secondary', onClick: openImport }, t('batchImport'))
                  : h('button', { key: 'remove', type: 'button', className: 'cmm-btn cmm-btn--danger', disabled: busy === ('remove:' + modal.name), onClick: () => doRemove(modal.name) }, t('remove')),
                h('span', { key: 'spacer', className: 'cmm-spacer' }),
                h('button', { key: 'cancel', type: 'button', className: 'cmm-btn cmm-btn--secondary', onClick: closeModal }, t('cancel')),
                h('button', { key: 'test', type: 'button', className: 'cmm-btn cmm-btn--secondary', disabled: busy === 'test', onClick: doSaveAndTest }, busy === 'test' ? t('testing') : t('test')),
                h('button', { key: 'save', type: 'button', className: 'cmm-btn cmm-btn--primary', disabled: busy === 'save', onClick: doSave }, busy === 'save' ? t('saving') : t('save')),
              ],
            },
            modal.isNew ? h('p', { className: 'cmm-hint' }, t('createHint')) : null,
            message && message.kind === 'error' ? h('p', { className: 'cmm-msg cmm-msg--error', role: 'alert' }, message.text) : null,
            draft ? editorFields(draft) : null,
          )
          : null,

        modal && modal.kind === 'import'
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
      );
    }

    /**
     * The left column's glyph.
     *
     * The sidebar row asks for a square edge in pixels and the bundle draws it,
     * so no icon name has to exist upstream. Geometry: a plug body with two
     * pins and a cable, which is what "MCP server" reads as at 16px.
     */
    function SidebarIcon(props) {
      const size = props && typeof props.size === 'number' ? props.size : 16;
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'none',
        'aria-hidden': 'true',
        style: { display: 'block' },
      },
        h('rect', { x: '3.4', y: '6.1', width: '6.4', height: '5.1', rx: '1.3', stroke: 'currentColor', strokeWidth: '1.2' }),
        h('path', { d: 'M6.1 6.1V3.9M8.9 6.1V3.9', stroke: 'currentColor', strokeWidth: '1.2', strokeLinecap: 'round' }),
        h('path', { d: 'M9.8 8.65h2.8', stroke: 'currentColor', strokeWidth: '1.2', strokeLinecap: 'round' }),
      );
    }

    /**
     * The manager page behind the sidebar row.
     *
     * The row and this page share one id: clicking the row selects the panel by
     * id, and the `main` cell registered under the same key renders here. The
     * page is sessionless, so it opens on the New Session page too.
     */
    function ManagerPanel(props) {
      return h('div', { className: 'cmm-page' },
        h('div', { className: 'cmm-pageInner' },
          h(Section, { ops: props.ops, t: props.t }),
        ),
      );
    }

    return {
      // `commandUi` and `sessions` are declared rather than looked up at
      // runtime: a dynamic client plugin's ctx is a whitelist facade that does
      // not expose ctx.inject, so a service used by apply must be declared here.
      inject: ['slots', 'locale', 'remote', 'remote.settings', 'remote.mcpManager', 'inputTriggers'],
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
        // The left column's row and the central page it opens: two halves under
        // one id, which is what the sidebar's click (selectPanel(id)) pairs up.
        // Additive: a shell without either seat simply never runs the callback,
        // and a rejected registration must not take the Settings section down.
        try {
          ctx.slots.inject('main', () => ctx.slots.register({
            name: 'main',
            key: 'custom-mcp',
            locale: NS,
            inject: () => ({ ops, t }),
          }, ManagerPanel));
          ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
            name: 'sidebar.panellist',
            id: 'custom-mcp',
            order: 90,
            label: () => t('nav'),
            locale: NS,
          }, SidebarIcon));
        } catch (error) {
          if (typeof console !== 'undefined') console.warn('[dsh-kjsjs-mcp] cannot add the sidebar entry', error);
        }

        // MCP servers as references. `/` is the command trigger, so typing the
        // server prefix there lists them right in the menu — no command row to
        // pick first; `@` lists the same servers among the other reference
        // sources. A pick inserts a reference chip, and the codec is what the
        // model receives for it.
        const serverRows = async () => {
          const config = await ops.loadConfig();
          const servers = config.servers || {};
          const rows = Object.keys(servers)
            .filter(name => (servers[name] || {}).enabled !== false)
            .map((name) => {
              const entry = servers[name] || {};
              return {
                name,
                transport: entry.transport === 'stdio' ? 'stdio' : 'Streamable HTTP',
                endpoint: endpointOf(entry),
              };
            });
          // Servers owned elsewhere are referenceable too: the reference is only
          // text the model receives, and their tools are already mounted. A
          // disabled composition row is not loaded, so it is left out.
          const seen = new Set(rows.map(row => row.name));
          let external = [];
          try { external = await ops.external(); } catch { /* the report is optional here */ }
          for (const row of external) {
            if (!row || row.enabled === false || seen.has(row.name)) continue;
            seen.add(row.name);
            rows.push({
              name: row.name,
              transport: row.transport === 'stdio' ? 'stdio' : (row.transport === 'streamable-http' ? 'Streamable HTTP' : ''),
              endpoint: row.endpoint || '',
            });
          }
          return rows
            .sort((left, right) => left.name.localeCompare(right.name))
            .map(row => ({
              name: row.name,
              detail: [row.transport, row.endpoint].filter(Boolean).join(' · ') || '其他来源',
            }));
        };
        const referenceFor = name => ({ source: 'mcp', ref: name, label: name, clipboardText: '@' + name });
        const codec = {
          clipboardText: ref => '@' + ref,
          serialize: async (ref) => {
            const config = await ops.loadConfig();
            const entry = (config.servers || {})[ref];
            if (entry !== undefined) {
              const transport = entry.transport === 'stdio' ? 'stdio' : 'Streamable HTTP';
              return 'MCP 服务器 ' + ref + '（' + transport + '）';
            }
            // A reference can name a server owned elsewhere; its transport comes
            // from the read-only report when the report knows one.
            let label = '';
            try {
              const row = (await ops.external()).find(item => item && item.name === ref);
              if (row && row.transport === 'stdio') label = 'stdio';
              else if (row && row.transport === 'streamable-http') label = 'Streamable HTTP';
            } catch { /* fall through to the bare name */ }
            return label ? 'MCP 服务器 ' + ref + '（' + label + '）' : 'MCP 服务器 ' + ref;
          },
        };
        ctx.effect(() => ctx.inputTriggers.registerSource({
          trigger: '/',
          name: 'mcp',
          order: -1,
          showGroupTitle: true,
          async candidates(_session, { query, signal }) {
            const needle = String(query || '').toLowerCase();
            // Only the `/mc…` prefix belongs to this source, so every other
            // command keeps its own menu.
            if (needle.length < 2 || !'mcp'.startsWith(needle)) return [];
            const rows = await serverRows();
            if (signal.aborted) return [];
            return rows.map(row => ({
              name: 'mcp:' + row.name,
              label: row.name,
              description: row.detail,
              section: 'MCP 服务器',
              value: row.name,
            }));
          },
          onPick({ candidate }) {
            return candidate.value === undefined ? undefined : { insert: referenceFor(candidate.value) };
          },
          codec,
        }), 'custom-mcp: / mcp server source');
        ctx.effect(() => ctx.inputTriggers.registerSource({
          trigger: '@',
          name: 'mcp',
          order: 2,
          showGroupTitle: true,
          async candidates(_session, { query, signal }) {
            const needle = String(query || '').trim().toLowerCase();
            const rows = await serverRows();
            if (signal.aborted) return [];
            return rows
              .filter(row => needle === '' || row.name.toLowerCase().includes(needle))
              .map(row => ({
                name: row.name,
                label: row.name,
                description: row.detail,
                section: 'MCP 服务器',
                value: row.name,
              }));
          },
          onPick({ candidate }) {
            return candidate.value === undefined ? undefined : { insert: referenceFor(candidate.value) };
          },
          codec,
        }), 'custom-mcp: @ mcp server source');
      },
    };
  },
});
