import { spawn, execSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const BUNDLE_DIR = path.join(REPO_ROOT, ".host-bundle");
const CWD = process.cwd();
const isWin = process.platform === "win32";

function findFfiLib() {
  const libDir = path.join(BUNDLE_DIR, "lib");
  if (!fs.existsSync(libDir)) return null;
  const ext = isWin ? ".dll" : process.platform === "darwin" ? ".dylib" : ".so";
  const match = fs.readdirSync(libDir).find((f) => f.endsWith(ext));
  return match ? path.join(libDir, match) : null;
}

function isPortOpen(port, host = "127.0.0.1") {
  return new Promise((resolve) => {
    const sock = net.createConnection({ port, host });
    sock.setTimeout(400);
    sock.on("connect", () => {
      sock.destroy();
      resolve(true);
    });
    sock.on("error", () => resolve(false));
    sock.on("timeout", () => {
      sock.destroy();
      resolve(false);
    });
  });
}

async function waitForPort(port, timeoutMs = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await isPortOpen(port)) return true;
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
}

function killTree(child) {
  if (!child || child.killed || child.pid == null) return;
  try {
    if (isWin) {
      execSync(`taskkill /PID ${child.pid} /T /F`, { stdio: "ignore" });
    } else {
      child.kill("SIGTERM");
    }
  } catch {}
}

// 1. Auto-configure ROBOTOS env from .host-bundle if present
const binDir = path.join(BUNDLE_DIR, "bin");
const sdkEntry = path.join(BUNDLE_DIR, "sdk", "index.js");
const interfacesDir = path.join(BUNDLE_DIR, "interfaces");
const ffiLib = findFfiLib();

const baseEnv = { ...process.env };
if (fs.existsSync(sdkEntry) && !baseEnv.ROBOTOS_SDK_ENTRY) baseEnv.ROBOTOS_SDK_ENTRY = sdkEntry;
if (fs.existsSync(interfacesDir) && !baseEnv.ROBOTOS_INTERFACES) baseEnv.ROBOTOS_INTERFACES = interfacesDir;
if (ffiLib && !baseEnv.ROBOTOS_FFI_LIB) baseEnv.ROBOTOS_FFI_LIB = ffiLib;
if (!baseEnv.ROBOTOS_ROBOT_ID) baseEnv.ROBOTOS_ROBOT_ID = "01";
if (fs.existsSync(binDir)) {
  const sep = isWin ? ";" : ":";
  const pathKey = Object.keys(baseEnv).find((k) => k.toUpperCase() === "PATH") || "PATH";
  const nodeDir = path.dirname(process.execPath);
  baseEnv[pathKey] = `${binDir}${sep}${nodeDir}${sep}${baseEnv[pathKey] || ""}`;
}

const children = [];
let shuttingDown = false;
function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const c of children.reverse()) killTree(c);
  process.exit(code);
}
process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

// 2. Auto-start serial-bridge on :7447 if nothing is already listening there
const bridgeAlreadyRunning = await isPortOpen(7447);
const bridgeBin = path.join(binDir, isWin ? "serial-bridge.exe" : "serial-bridge");

if (!bridgeAlreadyRunning && fs.existsSync(bridgeBin)) {
  const portArg = process.env.ROBOTOS_PORT || "auto";
  const bridgeEnv = { ...baseEnv, ROBOTOS_LISTEN: "tcp/127.0.0.1:7447" };
  delete bridgeEnv.ROBOTOS_CONNECT;

  console.log(`[run-lab] Starting serial-bridge (--port ${portArg} --cmd-topic all)...`);
  const bridge = spawn(bridgeBin, ["--port", portArg, "--cmd-topic", "all"], {
    cwd: CWD,
    env: bridgeEnv,
    stdio: ["ignore", "pipe", "pipe"],
  });
  children.push(bridge);

  bridge.stdout.on("data", (d) => {
    for (const line of d.toString().split(/\r?\n/)) {
      if (!line) continue;
      if (process.env.ROBOTOS_VERBOSE_BRIDGE === "1" || line.startsWith("serial-bridge:")) {
        console.log(`[bridge] ${line}`);
      }
    }
  });
  bridge.stderr.on("data", (d) => {
    for (const line of d.toString().split(/\r?\n/)) {
      if (!line) continue;
      if (process.env.ROBOTOS_VERBOSE_BRIDGE === "1" || (!line.startsWith("[mcu]") && !line.startsWith("[stats]"))) {
        process.stderr.write(`[bridge] ${line}\n`);
      }
    }
  });
  bridge.on("exit", (code) => {
    if (!shuttingDown && code !== 0) {
      console.error(`[run-lab] serial-bridge exited with code ${code}. Check USB connection or close other serial monitors.`);
    }
  });

  const ready = await waitForPort(7447, 12000);
  if (!ready) {
    console.warn("[run-lab] serial-bridge did not bind :7447 within 12s; continuing so app can wait/retry...");
  }
} else if (bridgeAlreadyRunning) {
  console.log("[run-lab] Reusing existing serial-bridge on 127.0.0.1:7447");
}

// 3. Launch the lab's application in client mode (ROBOTOS_CONNECT=tcp/127.0.0.1:7447)
const appEnv = { ...baseEnv, ROBOTOS_CONNECT: baseEnv.ROBOTOS_CONNECT || "tcp/127.0.0.1:7447" };
delete appEnv.ROBOTOS_LISTEN;

const mode = process.argv[2] || "next";
const binExt = isWin ? ".cmd" : "";
const tsxBin = path.join(CWD, "node_modules", ".bin", `tsx${binExt}`);
const nextBin = path.join(CWD, "node_modules", ".bin", `next${binExt}`);

function spawnLocal(bin, args) {
  return spawn(bin, args, { cwd: CWD, env: appEnv, stdio: "inherit", shell: isWin });
}

if (mode === "cli") {
  const entry = process.argv[3] || "main.ts";
  const app = spawnLocal(tsxBin, [entry]);
  children.push(app);
  app.on("exit", (code) => shutdown(code ?? 0));
} else if (mode === "ws-cli") {
  console.log("[run-lab] Starting WebSocket gateway (:3001) + client...");
  const gw = spawnLocal(tsxBin, ["gateway.ts"]);
  children.push(gw);
  await waitForPort(3001, 8000);
  const cl = spawnLocal(tsxBin, ["client.ts"]);
  children.push(cl);
  gw.on("exit", (code) => shutdown(code ?? 0));
  cl.on("exit", (code) => shutdown(code ?? 0));
} else {
  console.log("[run-lab] Starting gateway (:3001) + Next.js UI (http://127.0.0.1:3000)...");
  const gw = spawnLocal(tsxBin, ["gateway.ts"]);
  const ui = spawnLocal(nextBin, ["dev", "--hostname", "127.0.0.1", "--port", "3000"]);
  children.push(gw, ui);
  gw.on("exit", (code) => shutdown(code ?? 0));
  ui.on("exit", (code) => shutdown(code ?? 0));
}
