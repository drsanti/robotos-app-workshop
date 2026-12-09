"use client";
import type { Snapshot } from "@robotos-workshop/device-gateway/types";

export function SpeechAiPanel({ snapshot, connected }: { snapshot: Snapshot | null; connected: boolean }) {
  return (
    <section className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5">
      <h2 className="font-semibold text-slate-800">Speech AI Classification (Starter TODO)</h2>
      <p className="mt-2 text-sm text-slate-600">
        Connection: {connected ? "WebSocket live" : "Connecting"} · Mic dBFS: {snapshot?.mic?.dbfs != null ? `${snapshot.mic.dbfs.toFixed(1)} dBFS` : "—"}
      </p>
      <p className="mt-2 text-xs text-slate-600">
        TODO(student): Render <code>snapshot?.ai</code> (<code>className</code>, <code>score</code>, <code>kind</code>) and <code>snapshot?.aiHistory</code> when <code>modality === &quot;kws&quot;</code>. Do not persist raw PCM audio.
      </p>
    </section>
  );
}
