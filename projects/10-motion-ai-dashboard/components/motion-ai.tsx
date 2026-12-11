"use client";
import type { Snapshot } from "@robotos-workshop/device-gateway/types";

export function MotionAiPanel({ snapshot, connected }: { snapshot: Snapshot | null; connected: boolean }) {
  const caps = snapshot?.board?.capabilities ?? 0;
  const hasImu = (caps & 4) !== 0;
  const ai = snapshot?.ai?.modality === "imu" ? snapshot.ai : null;
  const history = (snapshot?.aiHistory ?? []).filter(ev => ev.modality === "imu");
  const ageSec = ai ? Math.max(0, (snapshot!.serverTime - ai.receivedAt) / 1000).toFixed(1) : null;

  return (
    <section className="mt-6 grid gap-4">
      {!hasImu && snapshot?.board && (
        <article className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Connected board ({snapshot.board.model ?? "unknown"}) does not advertise IMU capability (`caps &amp; 4`). Connect WS28P for Motion AI.
        </article>
      )}

      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Latest Motion Classification</h2>
          <span className="text-xs text-slate-500">
            {!connected ? "Gateway offline" : ai ? `Observed ${ageSec} s ago` : "Awaiting /ai/event (0x2E)"}
          </span>
        </div>
        {ai ? (
          <div className="mt-4 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <p className="text-3xl font-semibold">{ai.className ?? ai.classId ?? "—"}</p>
                <p className="text-xs text-slate-500">
                  kind: {ai.kind} · model: {ai.modelId ?? "unknown"} ({ai.modelVersion ?? "—"}) · gen {ai.generation ?? "—"}
                </p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-semibold tabular-nums">{ai.score != null ? ai.score.toFixed(3) : "—"}</p>
                <p className="text-xs text-slate-500">{ai.inferUs != null ? `${(ai.inferUs / 1000).toFixed(1)} ms` : "latency unavailable"}</p>
              </div>
            </div>
            {ai.scores.length > 0 ? (
              <div className="space-y-2 border-t border-slate-100 pt-3">
                <p className="text-xs font-medium text-slate-600">Published class scores ({ai.scores.length} classes)</p>
                {ai.scores.map((s, idx) => (
                  <div key={idx} className="flex items-center gap-3 text-xs">
                    <span className="w-20 font-mono">class_{idx}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full bg-blue-600" style={{ width: `${Math.max(0, Math.min(100, s * 100))}%` }} />
                    </div>
                    <span className="w-12 text-right tabular-nums">{s.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">Full score vector unavailable on this event.</p>
            )}
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-500">
            No Motion ClassificationEvent (`modality=imu`) received yet. Perform a gesture on WS28P when an IMU model is active, or check `robotos topic echo /robot/01/ai/event`.
          </p>
        )}
      </article>

      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">Recent Motion Events (up to 20)</h2>
        {history.length ? (
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {history.map((ev, i) => (
              <li key={`${ev.receivedAt}-${i}`} className="flex justify-between py-2">
                <span><strong>{ev.className ?? ev.classId ?? "?"}</strong> <span className="text-xs text-slate-500">({ev.kind})</span></span>
                <span className="tabular-nums text-slate-600">{ev.score != null ? ev.score.toFixed(3) : "—"}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-slate-500">No events recorded in session.</p>
        )}
      </article>
    </section>
  );
}
