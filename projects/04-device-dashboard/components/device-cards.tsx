import type { Snapshot } from "@robotos-workshop/device-gateway/types";

export function DeviceCards({ snapshot }: { snapshot: Snapshot | null }) {
  const board = snapshot?.board;
  return (
    <section className="mt-6 grid gap-4 md:grid-cols-2">
      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">Board</h2>
        <p className="mt-2 text-sm text-slate-600">
          {board ? `${board.model ?? "unknown"} · ${board.firmware ?? "—"} · status=${snapshot?.status}` : "Waiting for BoardInfo..."}
        </p>
      </article>
      <article className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5">
        <h2 className="font-semibold text-slate-700">Capability Telemetry (Starter TODO)</h2>
        <p className="mt-2 text-xs text-slate-600">
          TODO(student): Display BatteryStatus, IMU axes when <code>(caps &amp; 4) !== 0</code>, and Mic dBFS when <code>(caps &amp; 2) !== 0</code>.
        </p>
      </article>
    </section>
  );
}
