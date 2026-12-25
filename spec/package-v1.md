# CursorMuse Package Standard v1 (`v0.1.1`)

> License: MIT

CursorMuse Package Standard v1 定义了桌面宠物（`pet`）、指针陪伴（`follower`）、硬件指针套件（`cursor`）与桌面组合方案（`preset`）四种开放作品包的统一目录结构、清单格式与安全校验门禁。任何符合本规范的文件夹或 `.zip` 包均可被 CursorMuse 桌面端**零重编热加载**，也可通过开放网关进入云端工坊广场。

## 1. 目录结构与加载根

```text
<plugin_id>/
├── manifest.json             # 必填，符合 spec/manifest.schema.json
├── THIRD_PARTY_NOTICES.md    # 推荐，署名与素材开源协议说明
├── thumb.webp / idle.gif     # 缩略图与动画素材（禁止越级引用）
└── ...                       # 其他状态帧、精灵图、透明 WebM 或 .cur/.ani
```

桌面宿主扫描以下两个根目录（后者可覆盖同 ID 内置示例）：
1. **内置示例根**：`<AppDir>/assets/plugins/<plugin_id>/`
2. **用户与工坊热装根**：
   - Windows：`%APPDATA%\CursorMuse\plugins\<plugin_id>\`
   - macOS：`~/Library/Application Support/CursorMuse/plugins/<plugin_id>/`

## 2. 安全校验硬门禁

宿主在安装或加载任意插件包前**必须**执行以下拒绝策略：
1. **ID 合法性**：`manifest.id` 必须匹配 `^[a-z0-9][a-z0-9_-]{2,47}$`。
2. **严禁路径穿越**：`thumb`、`preview`、`arrowFile`、`clips.*`、`tracks.*` 等所有资源路径严禁包含 `..`、盘符 `:`、或以 `/` / `\` 开头；解析后必须严格位于插件目录内部。
3. **扩展名白名单**：仅允许 `.json`、`.png`、`.webp`、`.gif`、`.webm`、`.cur`、`.ani`、`.svg`、`.md`、`.txt`，严禁包含 `.exe`、`.dll`、`.ps1`、`.bat`、`.cmd`、`.js`、`.mjs`、`.html` 等可执行或脚本文件。
4. **体积上限**：单个插件包解包后总大小不得超过 **32 MB**。
5. **传输安全**：云端 `.zip` 安装地址必须为 `https://`（本地调试仅允许 `http://127.0.0.1` / `http://localhost`）。

## 3. 四类插件渲染约定

| `type` | 推荐 `renderKind` | 必填资源字段 | 宿主行为 |
| --- | --- | --- | --- |
| `pet` | `webp` / `webm` / `sprite2d` | `thumb`、`clips.idle` | 注入「桌面宠物 -> 工坊自研」及独立透明桌宠窗，支持 `actionLabels` 与 `quotes` 自定义 |
| `follower` | `webp` / `sprite2d` / `oneko` | `thumb`、`preview` | 注入「指针陪伴 -> 工坊自研」及 260Hz 陪伴层，支持 `shoulder` / `chase` / `patrol` |
| `cursor` | `cur` | `arrowFile` (`.cur` / `.ani`) | 注册为系统硬件指针主题，零延迟硬件加载 |
| `preset` | 留空 | `presetConfig` 对象 | 触发后原子应用多维度桌面方案补丁 |
