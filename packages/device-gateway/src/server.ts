import { createServer } from "node:http";
import { WebSocket, WebSocketServer } from "ws";
import { openSdk } from "./sdk";
import { createTelemetry } from "./state.mjs";
import type { StreamKind } from "./types";

export async function startGateway(name: string) {
  const state = createTelemetry();
  const sdk = await openSdk(name);
  try {
    for (const kind of ["board", "battery", "imu", "mic"] as StreamKind[]) {
      sdk.subscribe(kind, value => state.ingest(kind, value));
    }
  } catch (error) { await sdk.close(); throw error; }
  const host = "127.0.0.1";
  const port = 3001;
  const origin = "http://127.0.0.1:3000";
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 });
  const server = createServer((req, res) => {
    if (req.headers.host !== `${host}:${port}` || (req.headers.origin && req.headers.origin !== origin)) {
      res.writeHead(403).end(); return;
    }
    if (req.method !== "GET" || req.url !== "/snapshot") { res.writeHead(404).end(); return; }
    res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify(state.snapshot()));
  });
  server.on("upgrade", (req, socket, head) => {
    if (req.url !== "/ws" || req.headers.host !== `${host}:${port}` || req.headers.origin !== origin || wss.clients.size >= 8) {
      socket.end("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n"); return;
    }
    wss.handleUpgrade(req, socket, head, ws => {
      ws.on("error", () => ws.terminate());
      ws.on("message", () => ws.close(1008, "Read only"));
      ws.send(JSON.stringify(state.snapshot()));
    });
  });
  let timer: ReturnType<typeof setInterval> | undefined;
  let closing: Promise<void> | undefined;
  const close = () => closing ??= (async () => {
    clearInterval(timer);
    for (const ws of wss.clients) ws.terminate();
    wss.close();
    if (server.listening) await new Promise<void>((resolve, reject) => server.close(err => err ? reject(err) : resolve()));
    await sdk.close();
  })();
  try {
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(port, host, () => { server.removeListener("error", reject); resolve(); });
    });
  } catch (err) { await close(); throw err; }
  server.on("error", err => { console.error(err); process.exitCode = 1; void close().catch(console.error); });
  timer = setInterval(() => {
    const value = JSON.stringify(state.snapshot());
    for (const ws of wss.clients) {
      if (ws.readyState !== WebSocket.OPEN) continue;
      if (ws.bufferedAmount > 65536) ws.terminate();
      else ws.send(value);
    }
  }, 200); // UI snapshots at 5 Hz, NOT the MCU sampling frequency.
  const stop = () => { void close().catch(err => { console.error(err); process.exitCode = 1; }); };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  console.log(`Gateway http://${host}:${port} for robot ${sdk.robot}; awaiting real data`);
  return { close, snapshot: state.snapshot };
}
