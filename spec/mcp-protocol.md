# CursorMuse MCP Protocol Specification (`v0.1.1`)

> License: MIT

CursorMuse 官方提供零外部依赖的 Stdio JSON-RPC 2.0 Model Context Protocol (MCP) Server（[`../mcp-server/src/server.mjs`](../mcp-server/src/server.mjs)），支持 Antigravity、Codex、Claude Desktop、Cursor 等任意 MCP 客户端直接操作桌面灵境与提交开放生态插件。

## 环境变量

- `CURSORMUSE_LOCAL_URL`：本机桌面控制地址，默认 `http://127.0.0.1:17890`
- `CURSORMUSE_GATEWAY_URL`：开放聚合网关地址，默认 `https://pay-muse.keeppoiesis.com`
- `CURSORMUSE_SUBMIT_TOKEN`：可选提交鉴权令牌（若自建私有网关启用了 `SUBMIT_TOKEN`）

## 10 个标准工具契约

| 工具名 | 必填参数 | 用途 |
| --- | --- | --- |
| `cursormuse_get_status` | 无 | 读取桌面端版本、FPS、刷新率、当前组合与插件统计 |
| `cursormuse_list_plugins` | 无 | 列出本机全部已接入插件与目录位置 |
| `cursormuse_scaffold_package` | `dir`, `id`, `type`, `name` | 生成符合 Package Standard v1 的标准插件目录骨架 |
| `cursormuse_validate_package` | `dir` | 执行 ID、路径穿越、扩展名白名单与 32MB 体积门禁校验 |
| `cursormuse_install_local` | `dir` | 校验并热安装本地插件至本机桌面端（零重编即刻上桌） |
| `cursormuse_uninstall_local` | `id` | 卸载本机用户插件 |
| `cursormuse_submit_to_marketplace` | `dir` | 校验并提交清单至开放聚合网关 `POST /api/v1/submissions` |
| `cursormuse_check_submission` | 无（可选 `id`, `type`） | 查询审核进度或浏览云端已上架作品列表 |
| `cursormuse_control_desktop` | `mode` | 远程触发气泡、动作、方案切换或暂停恢复 |
| `cursormuse_notify_task_done` | `task`（可选 `agent`） | AI 代理长任务完成后唤醒桌面萌宠欢呼播报 |
