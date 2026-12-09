"use client";
import { useEffect, useRef, useState } from "react";
import type { Snapshot } from "@robotos-workshop/device-gateway/types";

type TriggerLog = { time: number; matched: string; action: string; outcome: string };

export function ActionMapper({ snapshot, connected }: { snapshot: Snapshot | null; connected: boolean }) {
  const [matchClass, setMatchClass] = useState("speaking");
  const [minScore, setMinScore] = useState(0);
  const [cooldownMs, setCooldownMs] = useState(3000);
  const [action, setAction] = useState<"browser" | "audio" | "led">("browser");
  const [armed, setArmed] = useState(true);
  const [logs, setLogs] = useState<TriggerLog[]>([]);
  const lastHandledAt = useRef<number>(0);
  const lastFiredAt = useRef<number>(0);

  const hasLed = ((snapshot?.board?.capabilities ?? 0) & 1) !== 0;

  useEffect(() => {
    const ev = snapshot?.ai;
    if (!connected || snapshot?.status !== "recent" || !ev || !armed) return;
    if (ev.receivedAt <= lastHandledAt.current) return;
    lastHandledAt.current = ev.receivedAt;

    const label = ev.className ?? ev.classId ?? "";
    const score = ev.score ?? 0;
    const now = Date.now();
    if (label.toLowerCase() !== matchClass.trim().toLowerCase() || score < minScore) return;
    if (now - lastFiredAt.current < cooldownMs) return;
    lastFiredAt.current = now;

    if (action === "browser") {
      setLogs(prev => [{ time: now, matched: `${label} (${score.toFixed(2)})`, action: "Browser banner", outcome: "triggered" }, ...prev].slice(0, 15));
      return;
    }

    const endpoint = action === "led" ? "/api/led" : "/api/audio";
    const payload = action === "led"
      ? { effect: 2, r: 0, g: 220, b: 120, intensity: 180, n: 2 }
      : { action: "play", frequencyHz: 523, amplitude: 0.06, durationMs: 250 };

    void fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).then(async res => {
      const data = await res.json() as { status?: string; error?: string };
      setLogs(prev => [{ time: now, matched: `${label} (${score.toFixed(2)})`, action, outcome: res.ok ? (data.status ?? "submitted") : (data.error ?? `HTTP ${res.status}`) }, ...prev].slice(0, 15));
    }).catch(() => {
      setLogs(prev => [{ time: now, matched: label, action, outcome: "network error" }, ...prev].slice(0, 15));
    });
  }, [snapshot, connected, armed, matchClass, minScore, cooldownMs, action]);

  return (
    <section className="mt-6 grid gap-4">
      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">AI Event → Action Rule (with Cooldown)</h2>
          <button
            onClick={() => setArmed(a => !a)}
            className={`rounded-full px-3 py-1 text-xs font-medium ${armed ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"}`}
          >
            {armed ? "Armed" : "Paused"}
          </button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <label className="text-sm">
            <span className="text-slate-600">Class ID / Name</span>
            <input value={matchClass} onChange={e => setMatchClass(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </label>
          <label className="text-sm">
            <span className="text-slate-600">Min Score (0..1)</span>
            <input type="number" step="0.05" min={0} max={1} value={minScore} onChange={e => setMinScore(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </label>
          <label className="text-sm">
            <span className="text-slate-600">Cooldown (ms)</span>
            <input type="number" step="500" min={1000} max={30000} value={cooldownMs} onChange={e => setCooldownMs(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </label>
          <label className="text-sm">
            <span className="text-slate-600">Output Action</span>
            <select value={action} onChange={e => setAction(e.target.value as "browser" | "audio" | "led")} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <option value="browser">Browser Alert</option>
              <option value="audio">Safe Tone (523 Hz, 250 ms)</option>
              <option value="led" disabled={!hasLed}>Green Blink LED {hasLed ? "" : "(ES3C28P only)"}</option>
            </select>
          </label>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Latest AI event: {snapshot?.ai ? `${snapshot.ai.className ?? snapshot.ai.classId} (score ${(snapshot.ai.score ?? 0).toFixed(2)})` : "none"}
        </p>
      </article>

      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">Rule Trigger Log</h2>
        {logs.length ? (
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {logs.map((l, i) => (
              <li key={`${l.time}-${i}`} className="flex flex-wrap justify-between gap-2 py-2">
                <span><strong>{l.matched}</strong> → {l.action}</span>
                <span className="text-xs text-slate-500">{l.outcome} · {new Date(l.time).toLocaleTimeString()}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-slate-500">No triggers yet.</p>
        )}
      </article>
    </section>
  );
}
