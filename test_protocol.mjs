import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { initPackage, validatePackageDir } from "./cli/cursormuse-pkg.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));

// 1. Package metadata & MIT license check
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
assert.equal(pkg.version, "0.1.1");
assert.equal(pkg.license, "MIT");
assert.ok(fs.readFileSync(path.join(root, "LICENSE"), "utf8").includes("MIT License"));

// 2. JSON Schema & OpenAPI 3.1 contract check
const schema = JSON.parse(fs.readFileSync(path.join(root, "spec/manifest.schema.json"), "utf8"));
assert.equal(schema.properties.schemaVersion.const, 1);
assert.deepEqual(schema.properties.type.enum, ["pet", "follower", "cursor", "preset"]);

const openapi = JSON.parse(fs.readFileSync(path.join(root, "spec/openapi-v0.1.1.json"), "utf8"));
assert.equal(openapi.openapi, "3.1.0");
assert.equal(openapi.info.version, "0.1.1");
assert.ok(openapi.paths["/api/v1/submissions"]);

// 3. Official MIT example plugin validation
const exRes = validatePackageDir(path.join(root, "examples/cockatiel_buddy"));
assert.equal(exRes.ok, true, `Example plugin failed: ${JSON.stringify(exRes.errors)}`);
assert.equal(exRes.id, "cockatiel_buddy");

// 4. CLI init -> validate roundtrip + path traversal rejection
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cm-proto-"));
try {
  const created = initPackage(tmpDir, { id: "proto_slime_01", type: "pet", name: "协议测试小宠", author: "OpenTester" });
  assert.equal(created.ok, true);
  const v = validatePackageDir(tmpDir);
  assert.equal(v.ok, true);
  assert.equal(v.id, "proto_slime_01");

  // Mutate thumb to attempt traversal -> must reject!
  const mfPath = path.join(tmpDir, "manifest.json");
  const badMf = JSON.parse(fs.readFileSync(mfPath, "utf8"));
  badMf.thumb = "../escape.png";
  fs.writeFileSync(mfPath, JSON.stringify(badMf));
  const vBad = validatePackageDir(tmpDir);
  assert.equal(vBad.ok, false);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

console.log("[PASS] CursorMuse Open Protocol v0.1.1 (MIT) — schema, OpenAPI 3.1, example plugin, CLI & security gate verified!");
