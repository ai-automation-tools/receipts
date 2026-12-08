import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build, buildFirefox } from "../scripts/build.js";

test("build copies a Manifest V3 extension to the output folder", () => {
  const outDir = join(mkdtempSync(join(tmpdir(), "receipts-")), "extension");
  const { manifest } = build(outDir);
  assert.equal(manifest.manifest_version, 3);
  assert.ok(existsSync(join(outDir, "manifest.json")));
});

test("build copies the shared matcher into the extension unchanged", () => {
  const outDir = join(mkdtempSync(join(tmpdir(), "receipts-")), "extension");
  build(outDir);
  const source = readFileSync(new URL("../src/matcher.js", import.meta.url), "utf8");
  assert.equal(readFileSync(join(outDir, "matcher.js"), "utf8"), source);
});

test("the Firefox build runs the same files with an event-page background and a gecko ID", () => {
  const outDir = join(mkdtempSync(join(tmpdir(), "receipts-")), "firefox");
  const { manifest } = buildFirefox(outDir);
  const source = JSON.parse(readFileSync(new URL("../src/extension/manifest.json", import.meta.url), "utf8"));
  const written = JSON.parse(readFileSync(join(outDir, "manifest.json"), "utf8"));
  assert.deepEqual(written, manifest);
  assert.deepEqual(manifest.background, { scripts: ["background.js"], type: "module" });
  assert.match(manifest.browser_specific_settings.gecko.id, /^[\w.-]+@[\w.-]+$/);
  assert.deepEqual(manifest.browser_specific_settings.gecko.data_collection_permissions, { required: ["none"] });
  // Nothing else differs: no permission Chrome and Edge don't also ask for.
  assert.deepEqual(
    { ...manifest, background: null, browser_specific_settings: null },
    { ...source, background: null, browser_specific_settings: null },
  );
  assert.equal(readFileSync(join(outDir, "matcher.js"), "utf8"), readFileSync(new URL("../src/matcher.js", import.meta.url), "utf8"));
});
