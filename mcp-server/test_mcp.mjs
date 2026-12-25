import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";

const serverPath = path.resolve("src/server.mjs");
const child = spawn(process.execPath, [serverPath], { stdio: ["pipe", "pipe", "inherit"] });
const rl = readline.createInterface({ input: child.stdout });

const pending = new Map();
let seq = 1;
rl.on("line", (line) => {
  const msg = JSON.parse(line);
  if (msg.id && pending.has(msg.id)) {
    const resolve = pending.get(msg.id);
    pending.delete(msg.id);
    resolve(msg);
  }
});

function rpc(method, params = {}) {
  const id = seq++;
  return new Promise((resolve) => {
    pending.set(id, resolve);
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
  });
}

try {
  // 1. MCP Handshake
  const init = await rpc("initialize", { protocolVersion: "2024-11-05", clientInfo: { name: "test-agent", version: "1.0" } });
  assert.equal(init.result.serverInfo.name, "cursormuse-mcp");

  // 2. Tools discovery
  const list = await rpc("tools/list");
  assert.equal(list.result.tools.length, 10);
  assert.ok(list.result.tools.some((t) => t.name === "cursormuse_notify_task_done"));
  console.log("[PASS] MCP handshake & 10 tools discovered (incl. cursormuse_notify_task_done)");

  // 3. Agent scaffolds a brand-new custom pet package
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cm-mcp-test-"));
  const scaf = await rpc("tools/call", {
    name: "cursormuse_scaffold_package",
    arguments: { dir: tmpDir, id: "agent_demo_pet", type: "pet", name: "Agent 演示小宠", author: "TestAgent", license: "MIT" },
  });
  const scafData = JSON.parse(scaf.result.content[0].text);
  assert.equal(scafData.ok, true);

  // 4. Agent validates the generated package
  const val = await rpc("tools/call", {
    name: "cursormuse_validate_package",
    arguments: { dir: tmpDir },
  });
  const valData = JSON.parse(val.result.content[0].text);
  assert.equal(valData.ok, true);
  assert.equal(valData.id, "agent_demo_pet");
  console.log("[PASS] MCP scaffold + strict Package v1 validation passed");

  fs.rmSync(tmpDir, { recursive: true, force: true });
} finally {
  child.kill();
}
