import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WORKSHOP_ROOT = path.resolve(__dirname, "..", "..");
const binName = process.platform === "win32" ? "robotos-mcp.exe" : "robotos-mcp";
const mcpBin = path.join(WORKSHOP_ROOT, ".host-bundle", "bin", binName);

if (!fs.existsSync(mcpBin)) {
  console.error(`Missing MCP binary at ${mcpBin}`);
  process.exit(1);
}

const child = spawn(
  mcpBin,
  ["--bridge", "off", "--profile", "hw", "--allow-all-board-writes", "--confirm", "none"],
  {
    stdio: ["pipe", "pipe", "pipe"],
    env: {
      ...process.env,
      ROBOTOS_CONNECT: "tcp/127.0.0.1:7447",
      ROBOTOS_MULTICAST: "0",
    },
  },
);

const pending = new Map<number, (msg: Record<string, unknown>) => void>();
let buf = "";

child.stdout.on("data", (chunk: Buffer) => {
  buf += chunk.toString("utf8");
  let idx: number;
  while ((idx = buf.indexOf("\n")) >= 0) {
    const line = buf.slice(0, idx).trim();
    buf = buf.slice(idx + 1);
    if (!line) continue;
    const msg = JSON.parse(line) as Record<string, unknown>;
    if (typeof msg.id === "number" && pending.has(msg.id)) {
      const resolve = pending.get(msg.id)!;
      pending.delete(msg.id);
      resolve(msg);
    }
  }
});

let nextId = 1;
function rpc(method: string, params: Record<string, unknown> = {}) {
  const id = nextId++;
  return new Promise<Record<string, unknown>>((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`Timeout waiting for ${method}`));
    }, 8000);
    pending.set(id, (msg) => {
      clearTimeout(timer);
      resolve(msg);
    });
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
  });
}

try {
  const initRes = await rpc("initialize", {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "workshop-smoke", version: "0.1.0" },
  });
  console.log("PASS initialize:", JSON.stringify((initRes.result as Record<string, unknown>)?.serverInfo));

  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");

  const toolsRes = await rpc("tools/list");
  const tools = ((toolsRes.result as { tools?: Array<{ name: string }> })?.tools ?? []).map((t) => t.name);
  const expected = ["board_list", "board_info", "board_read", "get_imu", "get_battery", "led_fx", "sound_play", "display_text"];
  const missing = expected.filter((name) => !tools.includes(name));
  if (missing.length > 0) {
    throw new Error(`Missing expected MCP tools: ${missing.join(", ")}`);
  }
  console.log(`PASS tools/list (${tools.length} tools available): ${expected.join(", ")}`);

  const listRes = await rpc("tools/call", { name: "board_list", arguments: {} });
  console.log("PASS board_list:", JSON.stringify(listRes.result));
} finally {
  child.kill();
}
