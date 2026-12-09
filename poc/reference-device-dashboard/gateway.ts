// Initial read-only POC. The approved native SDK and canonical .proto files
// must be provided by the maintainer; this does not emulate a device.
import { createServer } from "node:http";
import { resolve, isAbsolute, join } from "node:path";
import { pathToFileURL } from "node:url";
import protobuf from "protobufjs";
import { WebSocket, WebSocketServer } from "ws";
import type { Snapshot } from "./lib/types";

interface NativeNode {
  createSubscriber(topic: string, type: protobuf.Type): { onMessage(callback: (data: unknown) => void): void };
  close(): Promise<void>;
}
const entry = process.env.ROBOTOS_SDK_ENTRY;
const interfaces = process.env.ROBOTOS_INTERFACES;
if (!entry || !interfaces || !isAbsolute(entry) || !isAbsolute(interfaces)) {
  throw new Error("Set ROBOTOS_SDK_ENTRY to the approved SDK dist/index.js and ROBOTOS_INTERFACES to the absolute canonical interfaces directory.");
}
if (!process.env.ROBOTOS_CONNECT || process.env.ROBOTOS_LISTEN) {
  throw new Error("Start the separate serial bridge first; set ROBOTOS_CONNECT and unset ROBOTOS_LISTEN in the app terminal.");
}
const robot = process.env.ROBOTOS_ROBOT_ID ?? "01";
if (!/^[A-Za-z0-9_-]{1,32}$/.test(robot)) throw new Error("Invalid robot ID");
const host = "127.0.0.1";
const port = 3001;
const origin = "http://127.0.0.1:3000";
const sdk = await import(pathToFileURL(resolve(entry)).href) as { Node: new (name: string) => NativeNode };
const schemas = await protobuf.load(join(interfaces, "robotos", "serial", "v1", "serial.proto"));
const node = new sdk.Node("app_workshop_poc");
let board: Snapshot["board"] = null;
let battery: Snapshot["battery"] = null;
let receivedAt: number | null = null;
const record = (v: unknown): Record<string, unknown> => typeof v === "object" && v !== null ? v as Record<string, unknown> : {};
const str = (v: unknown) => typeof v === "string" && v.length > 0 ? v : null;
const num = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? v : null;
function snapshot(): Snapshot {
  return { source: "hardware", receivedAt, board, battery,
    status: receivedAt === null ? "waiting" : Date.now() - receivedAt > 10000 ? "stale" : "recent" };
}
try {
  node.createSubscriber(`/robot/${robot}/sys/board`, schemas.lookupType("robotos.serial.v1.BoardInfo")).onMessage(raw => {
    const d = record(raw);
    const ns = d.uptimeNs == null ? NaN : Number(d.uptimeNs);
    board = { model: str(d.hwModel), firmware: str(d.fwVersion),
      capabilities: num(d.caps), uptimeSeconds: Number.isFinite(ns) ? ns / 1e9 : null };
    receivedAt = Date.now();
  });
  node.createSubscriber(`/robot/${robot}/sensor/battery`, schemas.lookupType("robotos.serial.v1.BatteryStatus")).onMessage(raw => {
    const d = record(raw);
    const pct = num(d.pct);
    receivedAt = Date.now();
    battery = { percent: pct !== null && pct >= 0 && pct <= 100 ? pct : null,
      millivolts: num(d.mv), receivedAt };
  });
} catch (error) {
  await node.close();
  throw error;
}
const server = createServer((req, res) => {
  if (req.headers.host !== `${host}:${port}` || (req.headers.origin && req.headers.origin !== origin)) {
    res.writeHead(403).end(); return;
  }
  if (req.method !== "GET" || req.url !== "/snapshot") {
    res.writeHead(404).end(); return;
  }
  res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(snapshot()));
});
const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 });
server.on("upgrade", (req, socket, head) => {
  if (req.url !== "/ws" || req.headers.host !== `${host}:${port}` ||
      req.headers.origin !== origin || wss.clients.size >= 8) {
    socket.end("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n"); return;
  }
  wss.handleUpgrade(req, socket, head, ws => {
    ws.on("error", () => ws.terminate());
    ws.on("message", () => ws.close(1008, "Read only"));
    ws.send(JSON.stringify(snapshot()));
  });
});
const timer = setInterval(() => {
  const payload = JSON.stringify(snapshot());
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      if (client.bufferedAmount > 65536) client.terminate();
      else client.send(payload);
    }
  }
}, 500);
let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  clearInterval(timer);
  for (const client of wss.clients) client.terminate();
  wss.close();
  server.close();
  await node.close();
}
server.on("error", error => { console.error(error); process.exitCode = 1; void shutdown().catch(console.error); });
process.on("SIGINT", () => void shutdown().catch(error => { console.error(error); process.exitCode = 1; }));
process.on("SIGTERM", () => void shutdown().catch(error => { console.error(error); process.exitCode = 1; }));
server.listen(port, host, () => console.log(`Read-only gateway at http://${host}:${port}; waiting for real device data`));
