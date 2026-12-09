"use client";
import type { Snapshot } from "@robotos-workshop/device-gateway/types";

export function MotionAiPanel({ snapshot, connected }: { snapshot: Snapshot | null; connected: boolean }) {
  return (
    <section className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5">
      <h2 className="font-semibold text-slate-800">Motion AI Classification (Starter TODO)</h2>
      <p className="mt-2 text-sm text-slate-600">
        Connection: {connected ? "WebSocket live" : "Connecting"} · Board status: {snapshot?.status ?? "waiting"}
      </p>
      <p className="mt-2 text-xs text-slate-600">
        TODO(student): Render <code>snapshot?.ai</code> (<code>className</code>, <code>score</code>, <code>inferUs</code>, <code>scores</code>) and <code>snapshot?.aiHistory</code> when <code>modality === &quot;imu&quot;</code>.
      </p>
    </section>
  );
}
