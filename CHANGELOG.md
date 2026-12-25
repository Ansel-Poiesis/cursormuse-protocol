# CursorMuse Open Protocol Changelog

## [0.1.1] - 2026-12-25
- 首次以 **MIT License** 独立发布 CursorMuse Open Protocol `v0.1.1`。
- 冻结 **Package Standard v1** 规范与 JSON Schema 2020-12（`spec/manifest.schema.json`），支持 `pet` / `follower` / `cursor` / `preset` 四类插件包与 32MB/白名单扩展名/防路径穿越安全门禁。
- 发布 **Local HTTP Control API**（含 `/plugins/*` 热装与 `/agent/done` 完工播报）和 **Cloud Aggregator OpenAPI 3.1**（含创作者 70/30 分账查询）。
- 发布零依赖创作者 CLI（`cli/cursormuse-pkg.mjs`）、10 工具 Stdio MCP Server（`mcp-server/src/server.mjs`）及官方 MIT 示例插件 `examples/cockatiel_buddy/`。
