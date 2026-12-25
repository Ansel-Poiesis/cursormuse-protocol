# CursorMuse Local HTTP Control & Hot-Install Protocol (`v0.1.1`)

> License: MIT

当 CursorMuse 桌面端运行时，默认在本机环回地址 `http://127.0.0.1:17890`（仅监听 `127.0.0.1`，不对外网暴露）提供轻量级 REST 控制接口，供创作者 CLI、MCP Server、CI 脚本与本地自动化工具调用。

## 端点一览

| 方法与路径 | 说明 | 请求体示例 |
| --- | --- | --- |
| `GET /status` | 获取实时版本、刷新率、FPS、帧耗时、当前三层组合与已装插件数 | 无 |
| `GET /plugins` | 列出本机已发现的全部内置与自研插件及清单 | 无 |
| `POST /plugins/install` | 从本地目录热安装 Package Standard v1 插件并自动校验 | `{"dir":"C:/path/to/pkg","autoEquip":true}` |
| `POST /plugins/reload` | 重新扫描插件目录并刷新三窗体缓存 | `{"equipId":"optional_id"}` |
| `POST /plugins/remove` | 卸载指定用户/Agent 安装的插件 | `{"id":"my_slime"}` |
| `POST /agent/done` | **AI 任务完工桌面播报**：唤醒当前启用的陪伴与桌宠弹窗欢呼 | `{"agent":"Codex","task":"回归测试已全部通过"}` |
| `POST /preset` | 一键切换内置桌面方案（`catcursor` / `deepseek` / `capybara` / `focus`） | `{"id":"catcursor"}` |
| `POST /say` | 触发指定文字气泡 | `{"text":"你好!","action":"follower"}` |
| `POST /action` | 触发动作（`pet` / `feed` / `work` / `dance` / `sleep` / `cat:roll` 等） | `{"action":"dance","text":"完成!"}` |
| `POST /config` | 热更新非授权类偏好字段 | `{"pomodoroMin":25,"waterRemindMin":45}` |
| `POST /pause` / `POST /resume` | 暂停或恢复全部桌面层 | 无 |
| `POST /show_manager` | 唤醒桌面端主控台窗口 | 无 |
