# 自定义 MCP 服务器

在 DeepSeek Harness 里管理自定义 MCP 服务器：新增、编辑、测试、启停、重启、删除，并查看每台服务器提供哪些工具。连接、重连、超时和工具注册由内置的 `dsh-mcp-client` / `dsh-mcp-manager` 负责，本插件只提供管理界面和配置写入。

## 功能

- 支持 Streamable HTTP 与 stdio 两种传输
- 表单 / JSON 双页签编辑：表单放常用字段，JSON 始终是完整条目
- 批量粘贴 `mcpServers` 配置，一次导入多台
- 展开即看工具名与描述，带磁盘缓存、后台刷新和手动刷新
- 服务端新增了工具而模型尚未挂载时，面板提示并可一键重启
- 只读列出「其他来源」的服务器：别的插件注册的、以及 profile 组合文件里直接声明的
- 对话里用 `/mc`（或 `@`）把已启用的服务器作为引用插进提示词

## 安装

已发布到 npm：[`dsh-kjsjs-mcp`](https://www.npmjs.com/package/dsh-kjsjs-mcp)。

打开左侧导航的「插件」，点「添加插件」→「安装第三方插件」，在「包名或地址」里粘贴：

```
dsh-kjsjs-mcp
```

安装后按提示重启 DSH 生效。这里也支持 GitHub 地址和本地目录；源码仓库：<https://github.com/orchiddream/dsh-kjsjs-mcp>。

## 使用

**入口**：设置 → MCP 服务器，或左侧导航里的「MCP 服务器」，两处编辑的是同一份配置。

**添加与编辑**：名称是工具命名空间（`[A-Za-z0-9_-]{1,32}`），启用后工具以 `mcp__<名称>__<工具名>` 暴露给模型。表单里选传输方式（Streamable HTTP / stdio），stdio 填命令与参数；「高级选项」放请求头和单次调用超时。切到 JSON 页签能看到并编辑完整条目，两个页签互相同步，JSON 写错只在下方报错、不会丢输入。

请求头每行一个 `Header: value`，密钥可引用凭据服务：

```
Authorization: Bearer ${credential:MY_TOKEN}
```

**批量导入**：「添加服务器」左下角的「批量粘贴多个服务器」，接受 MCP 介绍页的 `mcpServers` 配置（也接受单条），`type` 会自动映射到传输。

**查看工具**：展开服务器行即可看到工具与描述。目录缓存在 `$DSH_HOME/cache/dsh-kjsjs-mcp/tool-catalog.json`（只存 URL、工具名和描述，不含请求头与密钥），新鲜期 5 分钟，并在启动、已连接服务器的工具数变化、配置改动和点「刷新」时更新。目录与模型挂载的工具数不一致时，面板会提示并提供「重启」。stdio 服务器、请求头使用凭据模板的服务器会回退到 probe，只列工具名。

**引用服务器**：在输入框打 `/mc` 或 `/mcp`，菜单里直接列出已启用的服务器，选中即插入引用块（如 `@itom`），可以连续引用多台；打 `@` 也会在引用来源里列出它们。发送后模型收到的是 `MCP server "itom" (Streamable HTTP · http://…)` 这样一行。

**其他来源的服务器**：页面底部会只读列出不属于本插件的 MCP 服务器，标出来源——

- 「插件注册」：别的插件调用 `mcpManager.register()` 挂的服务，或 `@deepseek-ai/dsh-mcp-manager/server` 行；
- 「管理器配置」：直接写在管理器自身 `servers` 里的条目；
- 「组合文件」：profile / bundle 的 `cordis.patch.yml` 里以 `@deepseek-ai/dsh-mcp-client` 直接声明的行（例如本机 DBX 的 `mcp-dbx`）。

前两种由管理器上报，所以有实时状态；第三种管理器既不列出也不治理，只能读到配置（名称、传输方式、端点或命令行），状态显示为「状态未知」，工具清单取自 Host 已有的工具注册表，可能为空。这些行不能编辑、启停或重启——要改就去它自己的配置里改，或者把条目迁进本插件。

## 存储与限制

- 条目存放在 `dsh-mcp-manager` 的 `servers` 配置里，随 profile 持久化，标准 MCP 设置表单也能看到。
- 只支持 Streamable HTTP 与 stdio，SSE 会在导入时明确报错。
- 工具目录只读；启动时的后台刷新会给每台启用服务器各开一次 `tools/list` 连接。
- 「其他来源」是只读报表：组合文件里的静态客户端行不向管理器汇报状态，因此无法显示连接中/失败，也不能从这里重启。

## 许可证

MIT
