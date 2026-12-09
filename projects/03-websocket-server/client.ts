import WebSocket from "ws";
import type { Snapshot } from "@robotos-workshop/device-gateway/types";
const ws = new WebSocket("ws://127.0.0.1:3001/ws", { origin: "http://127.0.0.1:3000" });
ws.on("message", bytes => {
  // Learning task: filter IMU or microphone samples and print actual units.
  const snapshot = JSON.parse(bytes.toString()) as Snapshot;
  console.log(snapshot.status, snapshot.board?.model ?? "waiting", snapshot.imu ?? snapshot.mic ?? "no sensor data");
});
ws.on("error", err => { console.error(err.message); process.exitCode = 1; });
process.once("SIGINT", () => ws.close());
