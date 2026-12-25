#!/usr/bin/env node
/**
 * CursorMuse v0.1.1 Official Model Context Protocol (MCP) Server (Stdio JSON-RPC 2.0, MIT License).
 * Enables Antigravity, Claude Desktop, Codex, Cursor, or any MCP-compatible AI Agent to:
 *   1. Inspect live CursorMuse desktop telemetry & plugins
 *   2. Scaffold, validate, and hot-install self-developed pet / follower / cursor / preset packages
 *   3. Submit validated packages to the Open Aggregator Marketplace Gateway & poll review status
 *   4. Trigger live desktop demo actions for visual verification
 *
 * Zero external npm dependencies (runs on Node.js 18+ out of the box).
 */

import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";

const LOCAL_URL = (process.env.CURSORMUSE_LOCAL_URL || "http://127.0.0.1:17890").replace(/\/+$/, "");
const GATEWAY_URL = (process.env.CURSORMUSE_GATEWAY_URL || "").replace(/\/+$/, "");
const SUBMIT_TOKEN = process.env.CURSORMUSE_SUBMIT_TOKEN || "";

const ALLOWED_EXTS = new Set(["json", "png", "webp", "gif", "webm", "cur", "ani", "svg", "md", "txt"]);
const MAX_PLUGIN_BYTES = 32 * 1024 * 1024;

const TOOLS = [
  {
    name: "cursormuse_get_status",
    description: "获取本机正在运行的指尖灵境 CursorMuse 桌面端状态（版本、260Hz 实跑帧率、当前指针/陪伴/桌宠、已购 SKU 与插件数）。",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "cursormuse_list_plugins",
    description: "列出本机指尖灵境已接入的全部自研与工坊插件（含插件目录与 manifest 清单）。",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "cursormuse_scaffold_package",
    description: "在指定目录脚手架生成一个符合 CursorMuse Package Standard v1 规范的插件工程（支持 pet / follower / cursor / preset）。",
    inputSchema: {
      type: "object",
      required: ["dir", "id", "type", "name"],
      properties: {
        dir: { type: "string", description: "目标输出目录绝对路径" },
        id: { type: "string", description: "3-48位小写字母/数字/下划线/连字符唯一ID，如 studio_slime" },
        type: { type: "string", enum: ["pet", "follower", "cursor", "preset"] },
        name: { type: "string", description: "中文展示名称" },
        author: { type: "string", description: "作者或工作室名称" },
        license: { type: "string", description: "开源或版权协议，如 MIT / Custom" },
        renderKind: { type: "string", enum: ["webp", "webm", "sprite2d", "oneko", "cur"] },
        pixelArt: { type: "boolean" },
        priceCny: { type: "string", description: "建议零售价，免费填 '0'" },
        description: { type: "string" },
      },
    },
  },
  {
    name: "cursormuse_validate_package",
    description: "严格校验一个本地插件目录或 manifest.json 是否满足 CursorMuse Package Standard v1 上架安全与资源完整性门禁。",
    inputSchema: {
      type: "object",
      required: ["dir"],
      properties: {
        dir: { type: "string", description: "插件目录或 manifest.json 绝对路径" },
      },
    },
  },
  {
    name: "cursormuse_install_local",
    description: "校验并将本地自研插件热安装到本机指尖灵境桌面端（零重编即插即用，可选立即上桌预览）。",
    inputSchema: {
      type: "object",
      required: ["dir"],
      properties: {
        dir: { type: "string", description: "本地插件目录绝对路径（内含 manifest.json）" },
        autoEquip: { type: "boolean", description: "安装后是否立刻装备到桌面预览（默认 true）" },
      },
    },
  },
  {
    name: "cursormuse_uninstall_local",
    description: "从本机指尖灵境卸载一个用户/Agent 安装的插件。",
    inputSchema: {
      type: "object",
      required: ["id"],
      properties: {
        id: { type: "string", description: "插件 ID" },
      },
    },
  },
  {
    name: "cursormuse_submit_to_marketplace",
    description: "校验本地插件并将其清单提交至指尖灵境开放聚合网关（POST /api/v1/submissions）进入上架审核队列。",
    inputSchema: {
      type: "object",
      required: ["dir"],
      properties: {
        dir: { type: "string", description: "本地插件目录绝对路径" },
        gatewayUrl: { type: "string", description: "可选覆盖网关地址（默认读取 CURSORMUSE_GATEWAY_URL）" },
        downloadUrl: { type: "string", description: "可选 HTTPS 资源包下载地址" },
        previewUrl: { type: "string", description: "可选 HTTPS 预览图地址" },
        submittedBy: { type: "string", description: "提交者或 Agent 标识（默认 mcp-agent）" },
      },
    },
  },
  {
    name: "cursormuse_check_submission",
    description: "查询已提交作品的上架审核状态，或不传 id 直接浏览云端已上架开放广场列表。",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "可选 submissionId；留空则拉取云端广场列表" },
        type: { type: "string", enum: ["pet", "follower", "cursor", "preset"] },
        gatewayUrl: { type: "string" },
      },
    },
  },
  {
    name: "cursormuse_control_desktop",
    description: "远程触发本机指尖灵境的桌面互动动作、说话气泡、切换方案或暂停/恢复，用于 Agent 实机验收。",
    inputSchema: {
      type: "object",
      required: ["mode"],
      properties: {
        mode: { type: "string", enum: ["say", "action", "preset", "pause", "resume"] },
        text: { type: "string" },
        action: { type: "string" },
        presetId: { type: "string" },
      },
    },
  },
  {
    name: "cursormuse_notify_task_done",
    description: "当 Codex / Antigravity / CI 等 AI 代理完成长时间编码、构建或研究任务时，主动唤醒桌面的指针陪伴与桌宠欢呼播报完工。",
    inputSchema: {
      type: "object",
      required: ["task"],
      properties: {
        agent: { type: "string", description: "播报来源名，例如 Antigravity / Codex / BuildBot" },
        task: { type: "string", description: "简短的完工摘要，例如 'v10.0 发布与测试已全部通过'" },
      },
    },
  },
];

function validatePackageDir(rawDir) {
  const errors = [];
  const warnings = [];
  const p = path.resolve(rawDir);
  const actualDir = fs.existsSync(p) && fs.statSync(p).isFile() ? path.dirname(p) : p;
  const mfPath = path.join(actualDir, "manifest.json");

  if (!fs.existsSync(mfPath)) {
    return { ok: false, dir: actualDir, errors: ["缺少 manifest.json"], warnings };
  }

  let mf;
  try {
    mf = JSON.parse(fs.readFileSync(mfPath, "utf8"));
  } catch (e) {
    return { ok: false, dir: actualDir, errors: [`manifest.json JSON 解析失败: ${e.message}`], warnings };
  }

  if (mf.schemaVersion !== 1) errors.push(`schemaVersion 必须为 1 (当前: ${mf.schemaVersion})`);
  if (!/^[a-z0-9][a-z0-9_-]{2,47}$/.test(String(mf.id || ""))) {
    errors.push("id 必须为 3-48 位小写字母、数字、下划线或连字符");
  }
  if (!["pet", "follower", "cursor", "preset"].includes(mf.type)) {
    errors.push(`type 无效: ${mf.type} (应为 pet/follower/cursor/preset)`);
  }
  if (!String(mf.name || "").trim()) errors.push("name 不能为空");

  const checkRel = (label, rel) => {
    if (!rel) return;
    if (rel.includes("..") || path.isAbsolute(rel) || rel.includes(":")) {
      errors.push(`${label} 含非法路径穿越: ${rel}`);
      return;
    }
    const full = path.join(actualDir, rel);
    if (!fs.existsSync(full)) {
      errors.push(`${label} 引用的资源文件不存在: ${rel}`);
    }
  };

  checkRel("thumb", mf.thumb);
  checkRel("preview", mf.preview);
  checkRel("arrowFile", mf.arrowFile);
  if (mf.clips && typeof mf.clips === "object") {
    for (const [k, v] of Object.entries(mf.clips)) checkRel(`clips.${k}`, v);
  }

  let totalBytes = 0;
  let fileCount = 0;
  const walk = (d) => {
    for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
      if (ent.name.startsWith(".")) continue;
      const fp = path.join(d, ent.name);
      if (ent.isDirectory()) walk(fp);
      else if (ent.isFile()) {
        const ext = path.extname(ent.name).slice(1).toLowerCase();
        if (!ALLOWED_EXTS.has(ext)) {
          warnings.push(`扩展名 .${ext} 将在安全拷贝时跳过: ${ent.name}`);
          continue;
        }
        totalBytes += fs.statSync(fp).size;
        fileCount++;
      }
    }
  };
  walk(actualDir);

  if (totalBytes > MAX_PLUGIN_BYTES) {
    errors.push(`包体总大小 ${(totalBytes / 1048576).toFixed(2)} MB 超过 32 MB 上限`);
  }
  if (!mf.license) warnings.push("建议填写 license 字段（如 MIT / Custom）");
  if (!mf.description) warnings.push("建议补充 description 以便云端广场展示");

  return {
    ok: errors.length === 0,
    dir: actualDir,
    id: mf.id,
    type: mf.type,
    name: mf.name,
    fileCount,
    totalKb: Number((totalBytes / 1024).toFixed(2)),
    errors,
    warnings,
    manifest: mf,
  };
}

function scaffoldPackage(args) {
  const dir = path.resolve(args.dir);
  fs.mkdirSync(dir, { recursive: true });
  const kind = args.renderKind || (args.type === "cursor" ? "cur" : "webp");
  const mf = {
    schemaVersion: 1,
    id: args.id,
    type: args.type,
    name: args.name,
    subtitle: `${args.author || "自研工坊"} 出品`,
    version: "1.0.0",
    author: args.author || "Ansel Studio",
    license: args.license || "MIT",
    tier: args.priceCny && args.priceCny !== "0" ? "pro" : "free",
    priceCny: String(args.priceCny || "0"),
    sku: "",
    description: args.description || `${args.name} — 遵循 CursorMuse Package Standard v1 的开放聚合插件`,
    renderKind: kind,
    pixelArt: Boolean(args.pixelArt),
    thumb: args.type === "preset" ? "" : "thumb.png",
    preview: args.type === "preset" ? "" : "thumb.png",
    clips: args.type === "pet" ? { idle: "thumb.png", work: "thumb.png", wave: "thumb.png" } : {},
    quotes: {
      greet: [`${args.name} 上线啦!`],
      click: [`${args.name} 开心回应~`],
    },
  };
  if (args.type === "preset") {
    mf.presetConfig = { followerEnabled: true, followerId: "cat_black", followerMode: "shoulder", petEnabled: false };
  }
  // Write a valid 1x1 placeholder PNG so immediate validation passes while creator replaces art!
  if (args.type !== "preset" && !fs.existsSync(path.join(dir, "thumb.png"))) {
    const png1x1 = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
    fs.writeFileSync(path.join(dir, "thumb.png"), png1x1);
  }
  fs.writeFileSync(path.join(dir, "manifest.json"), JSON.stringify(mf, null, 2) + "\n", "utf8");
  fs.writeFileSync(
    path.join(dir, "THIRD_PARTY_NOTICES.md"),
    `# ${args.name} (${args.id})\n\n- Author: ${mf.author}\n- License: ${mf.license}\n`,
    "utf8"
  );
  return { ok: true, dir, manifestPath: path.join(dir, "manifest.json"), manifest: mf };
}

async function fetchJson(url, opts = {}) {
  const res = await fetch(url, { signal: AbortSignal.timeout(6000), ...opts });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { ok: res.ok, status: res.status, data: json };
}

async function runTool(name, args = {}) {
  switch (name) {
    case "cursormuse_get_status":
      return await fetchJson(`${LOCAL_URL}/status`);
    case "cursormuse_list_plugins":
      return await fetchJson(`${LOCAL_URL}/plugins`);
    case "cursormuse_scaffold_package":
      return scaffoldPackage(args);
    case "cursormuse_validate_package":
      return validatePackageDir(args.dir);
    case "cursormuse_install_local": {
      const check = validatePackageDir(args.dir);
      if (!check.ok) return { ok: false, stage: "validate", errors: check.errors, warnings: check.warnings };
      return await fetchJson(`${LOCAL_URL}/plugins/install`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dir: check.dir, autoEquip: args.autoEquip !== false }),
      });
    }
    case "cursormuse_uninstall_local":
      return await fetchJson(`${LOCAL_URL}/plugins/remove`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: args.id }),
      });
    case "cursormuse_submit_to_marketplace": {
      const check = validatePackageDir(args.dir);
      if (!check.ok) return { ok: false, stage: "validate", errors: check.errors };
      const gw = (args.gatewayUrl || GATEWAY_URL).replace(/\/+$/, "");
      if (!gw) {
        return {
          ok: false,
          error: "未配置 gatewayUrl（请传入 gatewayUrl 参数或设置环境变量 CURSORMUSE_GATEWAY_URL）",
          validatedManifest: check.manifest,
        };
      }
      const headers = { "Content-Type": "application/json" };
      if (SUBMIT_TOKEN) headers["X-Submit-Token"] = SUBMIT_TOKEN;
      return await fetchJson(`${gw}/api/v1/submissions`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          manifest: check.manifest,
          downloadUrl: args.downloadUrl || "",
          previewUrl: args.previewUrl || "",
          submittedBy: args.submittedBy || "mcp-agent",
          submitChannel: "mcp-agent",
        }),
      });
    }
    case "cursormuse_check_submission": {
      const gw = (args.gatewayUrl || GATEWAY_URL).replace(/\/+$/, "");
      if (!gw) return { ok: false, error: "未配置 gatewayUrl" };
      if (args.id) return await fetchJson(`${gw}/api/v1/submissions/${encodeURIComponent(args.id)}`);
      const q = args.type ? `?type=${encodeURIComponent(args.type)}` : "";
      return await fetchJson(`${gw}/api/v1/catalog${q}`);
    }
    case "cursormuse_control_desktop": {
      if (args.mode === "pause") return await fetchJson(`${LOCAL_URL}/pause`, { method: "POST" });
      if (args.mode === "resume") return await fetchJson(`${LOCAL_URL}/resume`, { method: "POST" });
      if (args.mode === "preset") {
        return await fetchJson(`${LOCAL_URL}/preset`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: args.presetId || "catcursor" }),
        });
      }
      if (args.mode === "say") {
        return await fetchJson(`${LOCAL_URL}/say`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: args.text || "你好!", action: args.action || "follower" }),
        });
      }
      return await fetchJson(`${LOCAL_URL}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: args.action || "pet", text: args.text || "" }),
      });
    }
    case "cursormuse_notify_task_done":
      return await fetchJson(`${LOCAL_URL}/agent/done`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agent: args.agent || "AI Agent", task: args.task || "任务已完成" }),
      });
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    return;
  }
  const { id, method, params } = req;
  if (method === "notifications/initialized") return;

  try {
    if (method === "initialize") {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: params?.protocolVersion || "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: "cursormuse-mcp", version: "0.1.1" },
        },
      });
      return;
    }
    if (method === "ping") {
      send({ jsonrpc: "2.0", id, result: {} });
      return;
    }
    if (method === "tools/list") {
      send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
      return;
    }
    if (method === "tools/call") {
      const toolName = params?.name;
      const toolArgs = params?.arguments || {};
      const out = await runTool(toolName, toolArgs);
      send({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(out, null, 2) }],
          isError: out && out.ok === false,
        },
      });
      return;
    }
    if (id !== undefined) {
      send({ jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } });
    }
  } catch (err) {
    if (id !== undefined) {
      send({ jsonrpc: "2.0", id, error: { code: -32000, message: err?.message || String(err) } });
    }
  }
});
