# CursorMuse Open Protocol (`v0.1.1`)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Version](https://img.shields.io/badge/Protocol-v0.1.1-green.svg)](CHANGELOG.md)

**指尖灵境 CursorMuse 开放协议与开发者生态套件（MIT License）**

本目录以 **MIT 开源协议** 向所有个人创作者、独立工作室与 AI Agent 开放 CursorMuse 的全部接入标准，涵盖插件包格式、JSON Schema、本机桌面端控制与热加载协议、云端聚合广场 OpenAPI 3.1，以及零依赖创作者 CLI 与官方 Stdio MCP Server。

> **Open-Core 边界声明**：本 `open-protocol/` 包及官方 MCP Server 为完全开源的 MIT 协议实现；CursorMuse 桌面端商业宿主与计费系统归工作室专有。任何开发者均可依据本协议自由构建插件、打包工具、AI 工作流或兼容本规范的第三方桌面宿主。

## 协议组成

| 模块 | 文件路径 | 用途 |
| --- | --- | --- |
| **Package Standard v1** | [`spec/package-v1.md`](spec/package-v1.md) | `pet` / `follower` / `cursor` / `preset` 四类插件目录结构、安全门禁与双根目录热加载约定 |
| **JSON Schema 2020-12** | [`spec/manifest.schema.json`](spec/manifest.schema.json) | `manifest.json` 形式化校验 Schema，支持 VS Code 自动补全与 CI 校验 |
| **Local HTTP Control API** | [`spec/local-http-api.md`](spec/local-http-api.md) | 本机 `127.0.0.1:17890` 状态遥测、热装卸载、方案切换与 AI 完工桌面播报（`/agent/done`） |
| **Cloud Aggregator OpenAPI 3.1** | [`spec/openapi-v0.1.1.json`](spec/openapi-v0.1.1.json) | 开放广场目录、人类/Agent 投稿上架、审核状态查询与 70/30 创作者分账查询规范 |
| **MCP 10 工具协议** | [`spec/mcp-protocol.md`](spec/mcp-protocol.md) + [`mcp-server/`](mcp-server/) | 零依赖 Stdio JSON-RPC 2.0 MCP Server（支持 Antigravity / Codex / Claude Desktop / Cursor） |
| **零依赖创作者 CLI** | [`cli/cursormuse-pkg.mjs`](cli/cursormuse-pkg.mjs) | `init` / `validate` / `install` / `submit` / `notify-done` 五大命令，无需 `npm install` |
| **官方 MIT 插件示例** | [`examples/cockatiel_buddy/`](examples/cockatiel_buddy/) | 玄凤鹦鹉小葵完整可运行桌宠插件包（零重编热装即用） |

## 30 秒快速上手（人类创作者 / AI Agent）

### 1. 用 CLI 创建一个新桌宠插件并热装上桌

```bash
# 1. 脚手架生成标准 Package v1 目录
node cli/cursormuse-pkg.mjs init ./my_slime --id my_slime --type pet --name "果冻史莱姆" --author "YourName"

# 2. 严格安全与资产完整性校验
node cli/cursormuse-pkg.mjs validate ./my_slime

# 3. 热安装到正在运行的 CursorMuse 桌面端并立刻上桌预览
node cli/cursormuse-pkg.mjs install ./my_slime

# 4. 提交至开放聚合广场审核上架（可选）
node cli/cursormuse-pkg.mjs submit ./my_slime --gateway https://pay-muse.keeppoiesis.com

# 5. AI 代理任务跑完时，一键唤醒桌面萌宠欢呼播报
node cli/cursormuse-pkg.mjs notify-done --agent "BuildBot" --task "版本编译与回归测试已全部通过"
```

### 2. 接入 AI Agent MCP（Antigravity / Codex / Claude Desktop）

```json
{
  "mcpServers": {
    "cursormuse": {
      "command": "node",
      "args": ["/path/to/open-protocol/mcp-server/src/server.mjs"],
      "env": {
        "CURSORMUSE_LOCAL_URL": "http://127.0.0.1:17890",
        "CURSORMUSE_GATEWAY_URL": "https://pay-muse.keeppoiesis.com"
      }
    }
  }
}
```

## 线上公共端点与试玩

- 免费网页 3D 试玩站：https://muse.keeppoiesis.com
- 开放聚合广场目录：`GET https://pay-muse.keeppoiesis.com/api/v1/catalog`
- OpenAPI 3.1 在线描述：`GET https://pay-muse.keeppoiesis.com/api/v1/openapi.json`

## 运行协议测试套件

```bash
npm test
# 或直接执行：
node test_protocol.mjs
```
