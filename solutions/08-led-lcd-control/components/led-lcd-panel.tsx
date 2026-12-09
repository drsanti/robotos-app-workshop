"use client";
import { useState } from "react";
import type { Snapshot } from "@robotos-workshop/device-gateway/types";

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const n = Number.parseInt(clean.length === 6 ? clean : "0077ff", 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function LedLcdPanel({ snapshot, connected }: { snapshot: Snapshot | null; connected: boolean }) {
  const [hex, setHex] = useState("#10b981");
  const [effect, setEffect] = useState(1);
  const [intensity, setIntensity] = useState(180);
  const [text, setText] = useState("Hello ROBOTOS!");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const caps = snapshot?.board?.capabilities ?? 0;
  const hasLed = (caps & 1) !== 0;
  const online = connected && snapshot?.status === "recent";

  async function sendLed(eff: number) {
    const [r, g, b] = hexToRgb(hex);
    setStatusMsg("Sending LED command...");
    try {
      const res = await fetch("/api/led", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ effect: eff, r, g, b, intensity, n: 0 })
      });
      const json = await res.json() as { message?: string; error?: string };
      setStatusMsg(res.ok ? (json.message ?? "Submitted") : (json.error ?? `HTTP ${res.status}`));
    } catch {
      setStatusMsg("Request failed");
    }
  }

  async function sendDraw(mode: number) {
    setStatusMsg("Sending LCD DrawCmd...");
    try {
      const res = await fetch("/api/draw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, text, color: 0xffff, bgColor: 0x0841 })
      });
      const json = await res.json() as { message?: string; error?: string };
      setStatusMsg(res.ok ? (json.message ?? "Submitted") : (json.error ?? `HTTP ${res.status}`));
    } catch {
      setStatusMsg("Request failed");
    }
  }

  return (
    <section className="mt-6 grid gap-4 md:grid-cols-2">
      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">RGB LED Control (LedFx 0x8E)</h2>
          <span className="text-xs text-slate-500">{hasLed ? "Supported (ES3C28P)" : "Unsupported on this board"}</span>
        </div>
        <div className="mt-4 space-y-3">
          <label className="flex items-center justify-between text-sm">
            <span>Color</span>
            <input type="color" value={hex} onChange={e => setHex(e.target.value)} disabled={!hasLed || !online} className="h-9 w-16 cursor-pointer rounded border border-slate-300" />
          </label>
          <label className="flex items-center justify-between text-sm">
            <span>Effect</span>
            <select value={effect} onChange={e => setEffect(Number(e.target.value))} disabled={!hasLed || !online} className="rounded border border-slate-300 px-2 py-1">
              <option value={1}>Solid</option>
              <option value={2}>Blink</option>
              <option value={3}>Fade</option>
              <option value={4}>Rainbow</option>
            </select>
          </label>
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>Intensity ({intensity})</span>
            <input type="range" min={0} max={255} value={intensity} onChange={e => setIntensity(Number(e.target.value))} disabled={!hasLed || !online} />
          </label>
          <div className="flex gap-2 pt-2">
            <button onClick={() => void sendLed(effect)} disabled={!hasLed || !online} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-40">
              Apply LED
            </button>
            <button onClick={() => void sendLed(0)} disabled={!hasLed || !online} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium disabled:opacity-40">
              Turn Off
            </button>
          </div>
          <p className="text-xs text-slate-500">
            Shadow RGB: {snapshot?.led ? `${snapshot.led.r}, ${snapshot.led.g}, ${snapshot.led.b}` : "unavailable"}
          </p>
        </div>
      </article>

      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Remote LCD Canvas (DrawCmd 0x90)</h2>
          <span className="text-xs text-slate-500">{online ? "Ready" : "Waiting"}</span>
        </div>
        <div className="mt-4 space-y-3">
          <label className="block text-sm">
            <span className="text-slate-600">Canvas message (max 48 chars)</span>
            <input
              type="text"
              maxLength={48}
              value={text}
              onChange={e => setText(e.target.value)}
              disabled={!online}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
          <div className="flex gap-2 pt-2">
            <button onClick={() => void sendDraw(1)} disabled={!online} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-40">
              Draw &amp; Show Host Page
            </button>
            <button onClick={() => void sendDraw(2)} disabled={!online} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium disabled:opacity-40">
              Return to Local UI
            </button>
          </div>
          <p className="text-xs text-slate-500">
            Last ACK: {snapshot?.lastAck ? `type=0x${snapshot.lastAck.msgType.toString(16)} rc=${snapshot.lastAck.rc} ${snapshot.lastAck.detail}` : "none yet"}
          </p>
        </div>
      </article>

      {statusMsg && (
        <p className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 md:col-span-2">
          {statusMsg}
        </p>
      )}
    </section>
  );
}
