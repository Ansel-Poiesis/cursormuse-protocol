#!/usr/bin/env node
/**
 * CursorMuse Open Protocol CLI (v0.1.1, MIT License, zero dependencies).
 * Commands:
 *   cursormuse-pkg init <dir> --id <id> --type <pet|follower|cursor|preset> --name <name> [--author <name>] [--price <0>]
 *   cursormuse-pkg validate <dir>
 *   cursormuse-pkg install <dir> [--local http://127.0.0.1:17890] [--no-equip]
 *   cursormuse-pkg submit <dir> [--gateway https://...] [--download https://...] [--author <name>]
 *   cursormuse-pkg notify-done --task <msg> [--agent <name>] [--local http://127.0.0.1:17890]
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ALLOWED_EXTS = new Set(["json", "png", "webp", "gif", "webm", "cur", "ani", "svg", "md", "txt"]);
const MAX_PLUGIN_BYTES = 32 * 1024 * 1024;
const DEFAULT_LOCAL = (process.env.CURSORMUSE_LOCAL_URL || "http://127.0.0.1:17890").replace(/\/+$/, "");
const DEFAULT_GW = (
  process.env.CURSORMUSE_GATEWAY_URL || "https://pay-muse.keeppoiesis.com"
).replace(/\/+$/, "");

function parseArgs(argv) {
  const pos = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        flags[k] = true;
      } else {
        flags[k] = next;
        i++;
      }
    } else {
      pos.push(a);
    }
  }
  return { cmd: pos[0] || "help", pos: pos.slice(1), flags };
}

export function validatePackageDir(rawDir) {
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
    return { ok: false, dir: actualDir, errors: [`manifest.json 解析失败: ${e.message}`], warnings };
  }

  if (mf.schemaVersion !== 1) errors.push(`schemaVersion 必须为 1 (当前: ${mf.schemaVersion})`);
  if (!/^[a-z0-9][a-z0-9_-]{2,47}$/.test(String(mf.id || ""))) {
    errors.push("id 必须为 3-48 位小写字母、数字、下划线或连字符");
  }
  if (!["pet", "follower", "cursor", "preset"].includes(mf.type)) {
    errors.push(`type 无效: ${mf.type}`);
  }
  if (!String(mf.name || "").trim()) errors.push("name 不能为空");

  const checkRel = (label, rel) => {
    if (!rel) return;
    if (rel.includes("..") || path.isAbsolute(rel) || rel.includes(":")) {
      errors.push(`${label} 含非法路径穿越: ${rel}`);
      return;
    }
    if (!fs.existsSync(path.join(actualDir, rel))) {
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
          warnings.push(`扩展名 .${ext} 不在白名单中，安装时将跳过: ${ent.name}`);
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

export function initPackage(rawDir, opts) {
  const dir = path.resolve(rawDir);
  fs.mkdirSync(dir, { recursive: true });
  const id = String(opts.id || "").trim().toLowerCase();
  const type = String(opts.type || "pet").trim();
  const name = String(opts.name || id || "自研作品").trim();
  const author = String(opts.author || "Community Creator").trim();
  const priceCny = String(opts.price || "0").trim();
  const renderKind = type === "cursor" ? "cur" : "webp";

  const mf = {
    schemaVersion: 1,
    id,
    type,
    name,
    subtitle: `${author} 出品`,
    version: "0.1.1",
    author,
    license: String(opts.license || "MIT"),
    tier: priceCny !== "0" ? "pro" : "free",
    priceCny,
    sku: "",
    description: `${name} — 遵循 CursorMuse Package Standard v1 的开放插件包`,
    renderKind: type === "preset" ? "" : renderKind,
    pixelArt: Boolean(opts.pixel),
    thumb: type === "preset" ? "" : "thumb.png",
    preview: type === "preset" ? "" : "thumb.png",
    clips: type === "pet" ? { idle: "thumb.png", work: "thumb.png", wave: "thumb.png" } : {},
    quotes: {
      greet: [`${name} 已通过开放协议上线!`],
      click: [`${name} 开心回应~`],
    },
  };
  if (type === "preset") {
    mf.presetConfig = { followerEnabled: true, followerId: "cat_black", followerMode: "shoulder", petEnabled: false };
  }
  if (type !== "preset" && !fs.existsSync(path.join(dir, "thumb.png"))) {
    const png1x1 = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      "base64"
    );
    fs.writeFileSync(path.join(dir, "thumb.png"), png1x1);
  }
  fs.writeFileSync(path.join(dir, "manifest.json"), JSON.stringify(mf, null, 2) + "\n", "utf8");
  fs.writeFileSync(
    path.join(dir, "THIRD_PARTY_NOTICES.md"),
    `# ${name} (${id})\n\n- Author: ${author}\n- License: ${mf.license}\n`,
    "utf8"
  );
  return { ok: true, dir, manifest: mf };
}

async function main() {
  const { cmd, pos, flags } = parseArgs(process.argv.slice(2));
  if (cmd === "init") {
    const dir = pos[0];
    if (!dir || !flags.id) {
      console.error("Usage: cursormuse-pkg init <dir> --id <id> --type <pet|follower|cursor|preset> --name <name>");
      process.exit(1);
    }
    const out = initPackage(dir, flags);
    console.log(JSON.stringify(out, null, 2));
    return;
  }
  if (cmd === "validate") {
    const dir = pos[0] || ".";
    const res = validatePackageDir(dir);
    console.log(JSON.stringify(res, null, 2));
    process.exit(res.ok ? 0 : 1);
  }
  if (cmd === "install") {
    const dir = pos[0] || ".";
    const check = validatePackageDir(dir);
    if (!check.ok) {
      console.error(JSON.stringify(check, null, 2));
      process.exit(1);
    }
    const localUrl = String(flags.local || DEFAULT_LOCAL).replace(/\/+$/, "");
    const r = await fetch(`${localUrl}/plugins/install`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dir: check.dir, autoEquip: !flags["no-equip"] }),
    });
    const d = await r.json();
    console.log(JSON.stringify(d, null, 2));
    process.exit(r.ok ? 0 : 1);
  }
  if (cmd === "submit") {
    const dir = pos[0] || ".";
    const check = validatePackageDir(dir);
    if (!check.ok) {
      console.error(JSON.stringify(check, null, 2));
      process.exit(1);
    }
    const gw = String(flags.gateway || DEFAULT_GW).replace(/\/+$/, "");
    const r = await fetch(`${gw}/api/v1/submissions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        manifest: check.manifest,
        downloadUrl: String(flags.download || ""),
        previewUrl: String(flags.preview || ""),
        submittedBy: String(flags.author || check.manifest.author || "cli-creator"),
        submitChannel: "cli",
      }),
    });
    const d = await r.json();
    console.log(JSON.stringify(d, null, 2));
    process.exit(r.ok ? 0 : 1);
  }
  if (cmd === "notify-done") {
    const localUrl = String(flags.local || DEFAULT_LOCAL).replace(/\/+$/, "");
    const r = await fetch(`${localUrl}/agent/done`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        agent: String(flags.agent || "CLI"),
        task: String(flags.task || "构建与测试已全部通过"),
      }),
    });
    const d = await r.json();
    console.log(JSON.stringify(d, null, 2));
    process.exit(r.ok ? 0 : 1);
  }
  console.log("CursorMuse Open Protocol CLI v0.1.1 (MIT)\nCommands: init | validate | install | submit | notify-done");
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main().catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
}
