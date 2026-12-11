"use client";
import { useEffect, useState } from "react";
import type { Snapshot } from "@robotos-workshop/device-gateway/types";

export function CapstoneDashboard({ snapshot, connected }: { snapshot: Snapshot | null; connected: boolean }) {
  const [note, setNote] = useState("ROBOTOS Live");
  const [cmdMsg, setCmdMsg] = useState<string | null>(null);
  const [logCount, setLogCount] = useState(0);
  const caps = snapshot?.board?.capabilities ?? 0;
  const online = connected && snapshot?.status === "recent";
  const hasLed = (caps & 1) !== 0;

  useEffect(() => {
    void fetch("/api/log", { cache: "no-store" })
      .then(r => (r.ok ? r.json() : null))
      .then((d: { total?: number } | null) => { if (d?.total != null) setLogCount(d.total); });
  }, []);

  async function post(url: string, body: unknown) {
    setCmdMsg("Sending...");
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = (await r.json()) as { message?: string; error?: string; total?: number };
      if (j.total != null) setLogCount(j.total);
      setCmdMsg(r.ok ? (j.message ?? "OK") : (j.error ?? `HTTP ${r.status}`));
    } catch { setCmdMsg("Request failed"); }
  }

  return (
    <section className="mt-6 grid gap-4 md:grid-cols-2">
      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">Controls (Audio, LED &amp; LCD)</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={() => void post("/api/audio", { action: "play", frequencyHz: 440, amplitude: 0.07, durationMs: 250 })} disabled={!online} className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm text-white disabled:opacity-40">
            Play 440 Hz
          </button>
          <button onClick={() => void post("/api/audio", { action: "stop" })} disabled={!online} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40">
            Stop Audio
          </button>
          <button onClick={() => void post("/api/led", { effect: 1, r: 0, g: 180, b: 255, intensity: 180, n: 0 })} disabled={!online || !hasLed} className="rounded-lg bg-sky-600 px-3 py-1.5 text-sm text-white disabled:opacity-40">
            Cyan LED {hasLed ? "" : "(ES3C28P)"}
          </button>
          <button onClick={() => void post("/api/led", { effect: 0, r: 0, g: 0, b: 0, intensity: 0, n: 0 })} disabled={!online || !hasLed} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40">
            LED Off
          </button>
        </div>
        <div className="mt-3 flex gap-2">
          <input value={note} maxLength={48} onChange={e => setNote(e.target.value)} className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
          <button onClick={() => void post("/api/draw", { mode: 1, text: note, color: 0xffff, bgColor: 0x0841 })} disabled={!online} className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm text-white disabled:opacity-40">
            LCD Text
          </button>
        </div>
        {cmdMsg && <p className="mt-2 text-xs text-slate-600">{cmdMsg}</p>}
      </article>

      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">AI &amp; SQLite Snapshot</h2>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-slate-500">Latest AI</dt><dd className="font-medium">{snapshot?.ai ? `${snapshot.ai.className ?? snapshot.ai.classId} (${(snapshot.ai.score ?? 0).toFixed(2)})` : "none"}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Last ACK</dt><dd className="font-mono text-xs">{snapshot?.lastAck ? `0x${snapshot.lastAck.msgType.toString(16)} rc=${snapshot.lastAck.rc}` : "none"}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">SQLite rows</dt><dd className="font-semibold">{logCount}</dd></div>
        </dl>
        <div className="mt-4 flex gap-2">
          <button onClick={() => void post("/api/log", { action: "sample" })} disabled={!online} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm text-white disabled:opacity-40">
            Save Snapshot
          </button>
          <button onClick={() => void post("/api/log", { action: "clear" })} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-rose-700">
            Clear DB
          </button>
        </div>
      </article>
    </section>
  );
}
