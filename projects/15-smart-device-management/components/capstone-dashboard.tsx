"use client";
import type { Snapshot } from "@robotos-workshop/device-gateway/types";

export function CapstoneDashboard({ snapshot, connected }: { snapshot: Snapshot | null; connected: boolean }) {
  return (
    <section className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5">
      <h2 className="font-semibold text-slate-800">Capstone Integration (Starter TODO)</h2>
      <p className="mt-2 text-sm text-slate-600">
        Status: {connected ? snapshot?.status ?? "waiting" : "Gateway disconnected"} · Latest AI:{" "}
        {snapshot?.ai ? `${snapshot.ai.className ?? snapshot.ai.classId}` : "none"}
      </p>
      <p className="mt-2 text-xs text-slate-600">
        TODO(student): Wire buttons to <code>/api/audio</code>, <code>/api/led</code> (ES3C28P only), <code>/api/draw</code>, and <code>/api/log</code> (SQLite snapshot persistence), and display <code>snapshot?.lastAck</code>.
      </p>
    </section>
  );
}
