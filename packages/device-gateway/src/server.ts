import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { WebSocket, WebSocketServer } from "ws";
import { openSdk } from "./sdk";
import { createTelemetry } from "./state.mjs";
import type { StreamKind } from "./types";
import { makeWaveCommand } from "./audio.mjs";

const ALLOWED_PARAMS: Record<string, (v: string) => boolean> = {
  "mic.gain": v => /^\d+$/.test(v) && Number(v) >= 0 && Number(v) <= 100,
  "kws.thresh": v => /^\d+(\.\d+)?$/.test(v) && Number(v) >= 0.1 && Number(v) <= 0.9,
  "uplink": v => ["1", "2", "3", "7"].includes(v)
};

async function readJsonBody(req: IncomingMessage, res: ServerResponse): Promise<unknown | null> {
  const reply = (code: number, value: unknown) => {
    res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify(value));
  };
  if (req.headers["content-type"]?.split(";")[0].trim() !== "application/json") {
    reply(415, { error: "Expected JSON" });
    return null;
  }
  let body = "", bytes = 0;
  for await (const chunk of req) {
    bytes += Buffer.byteLength(chunk);
    if (bytes > 1024) { reply(413, { error: "Request too large" }); return null; }
    body += chunk.toString();
  }
  return JSON.parse(body);
}

export async function startGateway(
  name: string,
  options: { allowAudio?: boolean; allowLed?: boolean; allowDraw?: boolean; allowParams?: boolean } = {}
) {
  const state = createTelemetry();
  const sdk = await openSdk(name);
  try {
    for (const kind of ["board", "battery", "imu", "mic", "ai", "ledState", "paramEvent", "cmdAck"] as StreamKind[]) {
      sdk.subscribe(kind, value => state.ingest(kind, value));
    }
    if (options.allowAudio) sdk.prepareWave();
    if (options.allowLed) sdk.prepareLed();
    if (options.allowDraw) sdk.prepareDraw();
    if (options.allowParams) sdk.prepareParam();
  } catch (error) { await sdk.close(); throw error; }

  const host = "127.0.0.1";
  const port = 3001;
  const origin = "http://127.0.0.1:3000";
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 });
  let lastCommand = 0;

  const server = createServer(async (req, res) => {
    const reply = (code: number, value: unknown) => {
      res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify(value));
    };
    if (req.headers.host !== `${host}:${port}` || (req.headers.origin && req.headers.origin !== origin)) {
      res.writeHead(403).end(); return;
    }

    if (req.method === "POST" && req.url === "/audio" && options.allowAudio) {
      try {
        const parsed = await readJsonBody(req, res);
        if (parsed === null) return;
        const command = makeWaveCommand(parsed);
        const snapshot = state.snapshot();
        if (snapshot.status !== "recent" || !["ws28p", "es3c28p"].includes(snapshot.board?.model?.toLowerCase() ?? "")) {
          reply(503, { error: "No recent supported board telemetry" }); return;
        }
        if (command.enable && Date.now() - lastCommand < 750) { reply(429, { error: "Wait before playing again" }); return; }
        lastCommand = Date.now();
        try { sdk.publishWave(command); }
        catch { reply(503, { error: "Middleware rejected command" }); return; }
        reply(202, { status: "submitted", confirmed: false, message: "Submitted to middleware; MCU acknowledgement and physical output are unconfirmed." });
      } catch { if (!res.headersSent && !res.destroyed) reply(400, { error: "Invalid or incomplete audio command" }); }
      return;
    }

    if (req.method === "POST" && req.url === "/led" && options.allowLed) {
      try {
        const parsed = await readJsonBody(req, res) as Record<string, unknown> | null;
        if (parsed === null) return;
        const snapshot = state.snapshot();
        if (snapshot.status !== "recent" || ((snapshot.board?.capabilities ?? 0) & 1) === 0) {
          reply(503, { error: "Board offline or LED capability unavailable" }); return;
        }
        const effect = Number(parsed.effect ?? 1);
        const r = Number(parsed.r ?? 0), g = Number(parsed.g ?? 0), b = Number(parsed.b ?? 0);
        const intensity = Number(parsed.intensity ?? 200);
        const n = Number(parsed.n ?? 0);
        const validByte = (x: number) => Number.isInteger(x) && x >= 0 && x <= 255;
        if (!Number.isInteger(effect) || effect < 0 || effect > 4 || !validByte(r) || !validByte(g) || !validByte(b) || !validByte(intensity) || !Number.isInteger(n) || n < 0 || n > 10) {
          reply(400, { error: "Invalid LED parameters" }); return;
        }
        sdk.publishLedFx({ effect, r, g, b, n, delayMs: 0, onMs: 350, offMs: 350, endMs: 100, intensity });
        reply(202, { status: "submitted", confirmed: false, message: "LED command submitted to middleware; check led shadow state / cmdAck." });
      } catch { if (!res.headersSent && !res.destroyed) reply(400, { error: "Invalid LED request" }); }
      return;
    }

    if (req.method === "POST" && req.url === "/draw" && options.allowDraw) {
      try {
        const parsed = await readJsonBody(req, res) as Record<string, unknown> | null;
        if (parsed === null) return;
        const snapshot = state.snapshot();
        if (snapshot.status !== "recent") { reply(503, { error: "No recent board telemetry" }); return; }
        const mode = Number(parsed.mode ?? 1);
        const text = typeof parsed.text === "string" ? parsed.text.slice(0, 48) : "";
        const color = Number(parsed.color ?? 0xffff);
        const bgColor = Number(parsed.bgColor ?? 0x0841);
        if (![0, 1, 2].includes(mode) || !Number.isInteger(color) || color < 0 || color > 65535 || !Number.isInteger(bgColor) || bgColor < 0 || bgColor > 65535) {
          reply(400, { error: "Invalid draw parameters" }); return;
        }
        const ops = mode === 2 ? [] : [
          { op: 0, color: bgColor },
          ...(text ? [{ op: 2, x: 16, y: 110, color, text }] : [])
        ];
        sdk.publishDraw({ mode, pageId: 0, ops });
        reply(202, { status: "submitted", confirmed: false, message: "Draw command submitted to middleware." });
      } catch { if (!res.headersSent && !res.destroyed) reply(400, { error: "Invalid draw request" }); }
      return;
    }

    if (req.method === "GET" && req.url?.startsWith("/params") && options.allowParams) {
      if (req.url.includes("refresh=1")) {
        const name = new URL(`http://127.0.0.1${req.url}`).searchParams.get("name") ?? "";
        try {
          if (name && ALLOWED_PARAMS[name]) sdk.publishParam({ op: 0, name });
          else sdk.publishParam({ op: 2, name: "" });
        } catch { /* ignore */ }
      }
      reply(200, { params: state.snapshot().params, lastAck: state.snapshot().lastAck });
      return;
    }

    if (req.method === "POST" && req.url === "/params" && options.allowParams) {
      try {
        const parsed = await readJsonBody(req, res) as Record<string, unknown> | null;
        if (parsed === null) return;
        const snapshot = state.snapshot();
        if (snapshot.status !== "recent") { reply(503, { error: "No recent board telemetry" }); return; }
        const name = typeof parsed.name === "string" ? parsed.name : "";
        const value = typeof parsed.value === "string" ? parsed.value : String(parsed.value ?? "");
        const validator = ALLOWED_PARAMS[name];
        if (!validator || !validator(value)) {
          reply(400, { error: `Parameter not allowlisted or invalid value: ${name}` }); return;
        }
        sdk.publishParam({ op: 1, name, value }); // op=1 runtime non-persistent
        reply(202, { status: "submitted", confirmed: false, name, value });
      } catch { if (!res.headersSent && !res.destroyed) reply(400, { error: "Invalid parameter request" }); }
      return;
    }

    if (req.method !== "GET" || req.url !== "/snapshot") { res.writeHead(404).end(); return; }
    reply(200, state.snapshot());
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
  }, 200);

  const stop = () => { void close().catch(err => { console.error(err); process.exitCode = 1; }); };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  console.log(`Gateway http://${host}:${port} for robot ${sdk.robot}; awaiting real data`);
  return { close, snapshot: state.snapshot };
}
