"use client";
import type { Snapshot } from "@robotos-workshop/device-gateway/types";

export function SpeechAiPanel({ snapshot, connected }: { snapshot: Snapshot | null; connected: boolean }) {
  const caps = snapshot?.board?.capabilities ?? 0;
  const hasMic = (caps & 2) !== 0;
  const ai = snapshot?.ai?.modality === "kws" ? snapshot.ai : null;
  const history = (snapshot?.aiHistory ?? []).filter(ev => ev.modality === "kws");
  const dbfs = snapshot?.mic?.dbfs ?? -60;
  const levelPct = snapshot?.mic?.dbfs != null ? Math.max(0, Math.min(100, ((dbfs + 60) / 60) * 100)) : 0;

  return (
    <section className="mt-6 grid gap-4">
      {!hasMic && snapshot?.board && (
        <article className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Connected board ({snapshot.board.model ?? "unknown"}) does not advertise Microphone capability (`caps &amp; 2`). Connect ES3C28P for Speech AI.
        </article>
      )}

      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Live Speech / KWS Stream</h2>
          <span className="text-xs text-slate-500">
            {!connected ? "Gateway offline" : snapshot?.mic?.dbfs != null ? `${snapshot.mic.dbfs.toFixed(1)} dBFS` : "Mic level unavailable"}
          </span>
        </div>
        <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-100">
          <div className="h-full bg-emerald-500 transition-all" style={{ width: `${levelPct}%` }} />
        </div>

        {ai ? (
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-4 border-t border-slate-100 pt-4">
            <div>
              <p className="text-3xl font-semibold">{ai.className ?? ai.classId ?? "—"}</p>
              <p className="text-xs text-slate-500">
                kind: {ai.kind} · model: {ai.modelId ?? "unknown"} · {ai.inferUs != null ? `${(ai.inferUs / 1000).toFixed(1)} ms` : "latency n/a"}
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-semibold tabular-nums">{ai.score != null ? ai.score.toFixed(3) : "—"}</p>
              <p className="text-xs text-slate-500">No raw audio PCM persisted</p>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">Awaiting KWS / VAD `ClassificationEvent` messages on `/robot/01/ai/event`...</p>
        )}
      </article>

      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">Recent Speech Events (up to 20)</h2>
        {history.length ? (
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {history.map((ev, i) => (
              <li key={`${ev.receivedAt}-${i}`} className="flex justify-between py-2">
                <span><strong>{ev.className ?? ev.classId ?? "?"}</strong> <span className="text-xs text-slate-500">({ev.kind})</span></span>
                <span className="tabular-nums text-slate-600">{ev.score != null ? ev.score.toFixed(3) : "—"} · {new Date(ev.receivedAt).toLocaleTimeString()}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-slate-500">No speech events recorded yet.</p>
        )}
      </article>
    </section>
  );
}
