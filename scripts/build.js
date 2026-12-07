// Builds the loadable extension and the demo site. The extension: copies src/extension/ to
// dist/extension/ and checks the manifest is Manifest V3; load dist/extension/ in
// chrome://extensions with "Load unpacked". The Firefox build: the same files in dist/firefox/
// with the manifest Firefox wants (see buildFirefox). The demo: copies site/ to dist/site/, which the
// Pages workflow publishes. src/matcher.js is copied into both, so the extension and the demo
// run the same file the eval scores (ADR-002).
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const matcher = join(root, "src", "matcher.js");

export function build(outDir = join(root, "dist", "extension")) {
  const manifest = JSON.parse(readFileSync(join(root, "src", "extension", "manifest.json"), "utf8"));
  if (manifest.manifest_version !== 3) throw new Error("manifest.json must be Manifest V3");
  rmSync(outDir, { recursive: true, force: true });
  cpSync(join(root, "src", "extension"), outDir, { recursive: true });
  if (existsSync(matcher)) cpSync(matcher, join(outDir, "matcher.js"));
  return { outDir, manifest };
}

// Firefox runs MV3 background scripts as an event page, not a service worker, and wants an
// add-on ID and a data-collection declaration (none: ADR-001). Everything else is the same files.
export const GECKO = {
  id: "receipts@ai-automation-tools.dev",
  strict_min_version: "142.0",
  data_collection_permissions: { required: ["none"] },
};

export function buildFirefox(outDir = join(root, "dist", "firefox")) {
  const { manifest } = build(outDir);
  const { service_worker, ...background } = manifest.background;
  const firefox = {
    ...manifest,
    background: { scripts: [service_worker], ...background },
    browser_specific_settings: { gecko: GECKO },
  };
  writeFileSync(join(outDir, "manifest.json"), JSON.stringify(firefox, null, 2) + "\n");
  return { outDir, manifest: firefox };
}

export function buildSite(outDir = join(root, "dist", "site")) {
  rmSync(outDir, { recursive: true, force: true });
  cpSync(join(root, "site"), outDir, { recursive: true });
  cpSync(matcher, join(outDir, "matcher.js"));
  return { outDir };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { outDir, manifest } = build();
  console.log(`Built ${manifest.name} ${manifest.version} to ${outDir}`);
  console.log(`Built the Firefox add-on to ${buildFirefox().outDir}`);
  console.log(`Built the demo to ${buildSite().outDir}`);
}
