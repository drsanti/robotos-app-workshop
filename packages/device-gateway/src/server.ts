import { createServer } from "node:http";
import { WebSocket, WebSocketServer } from "ws";
import { openSdk } from "./sdk";
import { createTelemetry } from "./state.mjs";
import type { StreamKind } from "./types";
import { makeWaveCommand } from "./audio.mjs";

export async function startGateway(name: string, options: { allowAudio?: boolean } = {}) {
  const state = createTelemetry();
  const sdk = await openSdk(name);
  try {
    for (const kind of ["board", "battery", "imu", "mic"] as StreamKind[]) {
      sdk.subscribe(kind, value => state.ingest(kind, value));
    }
    if (options.allowAudio) sdk.prepareWave();
  } catch (error) { await sdk.close(); throw error; }
  const host = "127.0.0.1";
  const port = 3001;
  const origin = "http://127.0.0.1:3000";
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 });
  let lastCommand = 0;
  const server = createServer(async (req, res) => {
    if (req.headers.host !== `${host}:${port}` || (req.headers.origin && req.headers.origin !== origin)) {
      res.writeHead(403).end(); return;
    }
    if (req.method === "POST" && req.url === "/audio" && options.allowAudio) {
      const reply = (code: number, value: unknown) => {
        res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" });
        res.end(JSON.stringify(value));
      };
      if (req.headers["content-type"]?.split(";")[0].trim() !== "application/json") { reply(415, {error:"Expected JSON"}); return; }
      let body = "", bytes = 0;
      try {
        for await (const chunk of req) {
          bytes += Buffer.byteLength(chunk);
          if (bytes > 1024) { reply(413, {error:"Request too large"}); return; }
          body += chunk.toString();
        }
        const command = makeWaveCommand(JSON.parse(body));
        const snapshot = state.snapshot();
        if (snapshot.status !== "recent" || !["ws28p","es3c28p"].includes(snapshot.board?.model?.toLowerCase() ?? "")) {
          reply(503, {error:"No recent supported board telemetry"}); return;
        }
        if (command.enable && Date.now() - lastCommand < 750) { reply(429, {error:"Wait before playing again"}); return; }
        lastCommand = Date.now();
        try { sdk.publishWave(command); }
        catch { reply(503, {error:"Middleware rejected command"}); return; }
        reply(202, { status:"submitted", confirmed:false, message:"Submitted to middleware; MCU acknowledgement and physical output are unconfirmed." });
      } catch { if (!res.headersSent && !res.destroyed) reply(400, {error:"Invalid or incomplete audio command"}); }
      return;
    }
    if (req.method !== "GET" || req.url !== "/snapshot") { res.writeHead(404).end(); return; }
    res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify(state.snapshot()));
  });
  server.requestTimeout = 5000;
  server.headersTimeout = 5000;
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
