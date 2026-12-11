import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WORKSHOP_ROOT = path.resolve(__dirname, "..", "..");
const isWin = process.platform === "win32";
const binName = isWin ? "robotos-mcp.exe" : "robotos-mcp";

function resolveMcpBin(): string {
  const candidates = [
    path.join(WORKSHOP_ROOT, ".host-bundle", "bin", binName),
    path.resolve(WORKSHOP_ROOT, "..", "robotos-mcp", "target", "release", binName),
    path.resolve(WORKSHOP_ROOT, "..", "robotos", "target", "release", binName),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return candidates[0]!;
}

const mcpBin = resolveMcpBin();
const mcpBinPosix = mcpBin.replace(/\\/g, "/");
const args = ["--profile", "hw", "--allow-all-board-writes", "--confirm", "none"];
const env = {
  ROBOTOS_CONNECT: "tcp/127.0.0.1:7447",
  ROBOTOS_MULTICAST: "0",
};

const jsonServerBlock = {
  command: mcpBinPosix,
  args,
  env,
};

console.log("===============================================================");
console.log(" RobotOS MCP Host Configuration Helper");
console.log("===============================================================");
console.log(`Binary: ${mcpBinPosix} (${fs.existsSync(mcpBin) ? "FOUND" : "NOT FOUND — build or bundle robotos-mcp first"})`);
console.log("");

// 1. Claude Desktop
const claudeConfigPath = isWin
  ? path.join(process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"), "Claude", "claude_desktop_config.json")
  : process.platform === "darwin"
    ? path.join(os.homedir(), "Library", "Application Support", "Claude", "claude_desktop_config.json")
    : path.join(os.homedir(), ".config", "Claude", "claude_desktop_config.json");

console.log(`1) Claude Desktop (${claudeConfigPath}):`);
console.log(JSON.stringify({ mcpServers: { robotos: jsonServerBlock } }, null, 2));
console.log("");

// 2. OpenAI Codex
const codexConfigPath = path.join(os.homedir(), ".codex", "config.toml");
console.log(`2) OpenAI Codex (${codexConfigPath}):`);
console.log(`[mcp_servers.robotos]`);
console.log(`command = "${mcpBinPosix}"`);
console.log(`args = ${JSON.stringify(args)}`);
console.log(`env = { ROBOTOS_CONNECT = "tcp/127.0.0.1:7447", ROBOTOS_MULTICAST = "0" }`);
console.log("");

// 3. Cursor
const cursorConfigPath = path.join(os.homedir(), ".cursor", "mcp.json");
console.log(`3) Cursor (${cursorConfigPath}):`);
console.log(JSON.stringify({ mcpServers: { robotos: jsonServerBlock } }, null, 2));
console.log("");

// 4. Claude Code CLI
console.log("4) Claude Code CLI:");
console.log(
  `claude mcp add robotos -e ROBOTOS_CONNECT=tcp/127.0.0.1:7447 -e ROBOTOS_MULTICAST=0 -- "${mcpBinPosix}" ${args.join(" ")}`,
);
console.log("");

// 5. Antigravity
const antigravityConfigPath = path.join(os.homedir(), ".gemini", "antigravity", "mcp_config.json");
console.log(`5) Antigravity (${antigravityConfigPath}):`);
console.log(JSON.stringify({ mcpServers: { robotos: jsonServerBlock } }, null, 2));
console.log("");

function mergeJsonConfig(filePath: string) {
  let existing: Record<string, unknown> = {};
  if (fs.existsSync(filePath)) {
    try {
      existing = JSON.parse(fs.readFileSync(filePath, "utf8")) as Record<string, unknown>;
    } catch {
      existing = {};
    }
  }
  const servers = (existing.mcpServers && typeof existing.mcpServers === "object"
    ? existing.mcpServers
    : {}) as Record<string, unknown>;
  servers.robotos = jsonServerBlock;
  existing.mcpServers = servers;
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(existing, null, 2) + "\n", "utf8");
  console.log(`Updated ${filePath}`);
}

if (process.argv.includes("--write-claude")) {
  mergeJsonConfig(claudeConfigPath);
}
if (process.argv.includes("--write-cursor")) {
  mergeJsonConfig(cursorConfigPath);
}
if (process.argv.includes("--write-antigravity")) {
  mergeJsonConfig(antigravityConfigPath);
}
