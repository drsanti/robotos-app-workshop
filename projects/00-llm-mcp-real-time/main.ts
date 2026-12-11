import { openSdk } from "@robotos-workshop/device-gateway/sdk";

const sdk = await openSdk("workshop_00_mcp");
let stopping = false;
const keepAlive = setInterval(() => {}, 60_000);

const stop = async () => {
  if (stopping) return;
  stopping = true;
  clearInterval(keepAlive);
  await sdk.close();
};

const exit = () =>
  void stop().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });

process.once("SIGINT", exit);
process.once("SIGTERM", exit);

let lastImuPrint = 0;
let lastAudioPrint = 0;

try {
  console.log("===============================================================");
  console.log(` RobotOS Live Monitor + MCP Mesh (robot=${sdk.robot})`);
  console.log(" Mesh endpoint: tcp/127.0.0.1:7447");
  console.log(" Run `pnpm run setup-mcp` in another terminal to configure");
  console.log(" Claude Desktop, Codex, Cursor, or Claude Code.");
  console.log("===============================================================\n");

  sdk.subscribe("board", (data) => {
    console.log("[BoardInfo]", JSON.stringify(data));
  });

  sdk.subscribe("battery", (data) => {
    console.log("[BatteryStatus]", JSON.stringify(data));
  });

  sdk.subscribe("imu", (data) => {
    const now = Date.now();
    if (now - lastImuPrint < 1000) return;
    lastImuPrint = now;
    console.log("[Imu @1Hz]", JSON.stringify(data));
  });

  sdk.subscribe("audio", (data) => {
    const now = Date.now();
    if (now - lastAudioPrint < 1000) return;
    lastAudioPrint = now;
    console.log("[AudioLevel @1Hz]", JSON.stringify(data));
  });

  sdk.subscribe("ack", (data) => {
    console.log("[Command ACK]", JSON.stringify(data));
  });

  console.log("Listening for live telemetry & MCP commands (Ctrl+C to exit)...");
} catch (error) {
  await stop();
  throw error;
}
