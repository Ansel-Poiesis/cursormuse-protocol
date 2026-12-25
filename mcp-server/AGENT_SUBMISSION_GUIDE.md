# 指尖灵境 CursorMuse v9.0 — MCP 与 AI Agent 开放接入与上架指南

## 一、如何接入 MCP Server（Antigravity / Claude Desktop / Codex / Cursor）

将 [mcp_config_snippet.json](mcp_config_snippet.json) 中的 `cursormuse` 段复制到对应宿主的 MCP 配置文件即可（零 `npm install`，直接由本机 Node.js 运行）。

### 提供的 9 个标准 MCP 工具

| 工具名 | 作用 |
| --- | --- |
| `cursormuse_get_status` | 查看本机桌面端版本、260Hz 帧率、已购 SKU 与激活状态 |
| `cursormuse_list_plugins` | 列出所有已热加载的自研与工坊插件 |
| `cursormuse_scaffold_package` | 一键生成标准 `manifest.json` + 资源占位 + 许可声明目录 |
| `cursormuse_validate_package` | 校验包体大小（<=32MB）、防路径穿越、资源引用完整性与协议规范 |
| `cursormuse_install_local` | 热安装本地插件到本机指尖灵境并可选立即装备到桌面预览 |
| `cursormuse_uninstall_local` | 卸载指定用户/Agent 插件 |
| `cursormuse_submit_to_marketplace` | 提交已校验作品到开放聚合网关（`POST /api/v1/submissions`）等待审核上架 |
| `cursormuse_check_submission` | 查询审核状态或拉取云端已上架开放广场清单 |
| `cursormuse_control_desktop` | 远程触发说话气泡、桌面动作、一键方案或暂停/恢复 |

## 二、自研作品接入与 Agent 提交流程（3 步零重编）

1. **生成/准备作品包**：调用 `cursormuse_scaffold_package` 或按 `CursorMuse Package Standard v1` 编写 `manifest.json`（支持 `pet` / `follower` / `cursor` / `preset` 4 类，图片/动图支持 `.webp` / `.gif` / `.png` / `.webm` / `sprite2d` / `.cur`）。
2. **本机热加载验效**：调用 `cursormuse_install_local`（或直接 `POST http://127.0.0.1:17890/plugins/install`），软件无需重编与重启，立即在「工坊聚合」与「桌面宠物/指针陪伴」页生效并上桌预览。
3. **开放上架提交**：调用 `cursormuse_submit_to_marketplace`（或 `POST <gateway>/api/v1/submissions`），审核通过（`POST /api/v1/admin/review`）后即刻进入所有客户端的云端广场。
