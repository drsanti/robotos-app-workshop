import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const BUNDLE_DIR = path.join(REPO_ROOT, ".host-bundle");
const TAG = process.env.ROBOTOS_BUNDLE_TAG || "v0.4.1-rc1";
const REPO = process.env.ROBOTOS_BUNDLE_REPO || "drsanti/robotos-app-workshop";

const assetName =
  process.platform === "win32"
    ? "host-bundle-windows-x64.zip"
    : process.platform === "darwin"
      ? "host-bundle-macos-universal.zip"
      : "host-bundle-linux-x64.zip";

const url = `https://github.com/${REPO}/releases/download/${TAG}/${assetName}`;
const tmpZip = path.join(REPO_ROOT, `.${assetName}.tmp.zip`);

console.log(`Downloading ${url}...`);
const res = await fetch(url, { redirect: "follow" });
if (!res.ok) {
  throw new Error(
    `Failed to download ${assetName} from ${url} (HTTP ${res.status}). Check https://github.com/${REPO}/releases`,
  );
}
const buf = Buffer.from(await res.arrayBuffer());
fs.writeFileSync(tmpZip, buf);

fs.rmSync(BUNDLE_DIR, { recursive: true, force: true });
fs.mkdirSync(BUNDLE_DIR, { recursive: true });
try {
  if (process.platform === "win32") {
    execFileSync(
      "powershell.exe",
      ["-NoProfile", "-Command", `Expand-Archive -Path '${tmpZip}' -DestinationPath '${BUNDLE_DIR}' -Force`],
      { stdio: "inherit" },
    );
  } else {
    execFileSync("unzip", ["-o", tmpZip, "-d", BUNDLE_DIR], { stdio: "inherit" });
    const binDir = path.join(BUNDLE_DIR, "bin");
    if (fs.existsSync(binDir)) {
      for (const entry of fs.readdirSync(binDir)) {
        const full = path.join(binDir, entry);
        if (fs.statSync(full).isFile()) {
          fs.chmodSync(full, 0o755);
        }
      }
    }
    if (process.platform === "darwin") {
      try {
        execFileSync("xattr", ["-dr", "com.apple.quarantine", BUNDLE_DIR], { stdio: "ignore" });
      } catch {
        /* ignore if no quarantine attribute is present */
      }
    }
  }
} finally {
  if (fs.existsSync(tmpZip)) fs.unlinkSync(tmpZip);
}

console.log(`Extracted ${assetName} into ${BUNDLE_DIR}`);
