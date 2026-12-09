"use client";
import type { Snapshot } from "@robotos-workshop/device-gateway/types";

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export function Visualizer({ snapshot, connected }: { snapshot: Snapshot | null; connected: boolean }) {
  const caps = snapshot?.board?.capabilities ?? 0;
  const hasImu = (caps & 4) !== 0;
  const hasMic = (caps & 2) !== 0;
  const live = connected && snapshot?.status === "recent";
  const acc = snapshot?.imu?.acceleration;
  const gyro = snapshot?.imu?.angularVelocity;
  const mic = snapshot?.mic;

  // Gravity-vector tilt estimate (only valid while board is mostly static; not world-frame orientation).
  let rollDeg: number | null = null;
  let pitchDeg: number | null = null;
  if (acc && acc[0] != null && acc[1] != null && acc[2] != null) {
    const [ax, ay, az] = acc;
    const norm = Math.hypot(ax, ay, az);
    if (norm > 1.0) {
      rollDeg = (Math.atan2(ax, Math.hypot(ay, az)) * 180) / Math.PI;
      pitchDeg = (Math.atan2(ay, Math.hypot(ax, az)) * 180) / Math.PI;
    }
  }

  const bx = rollDeg != null ? 110 + clamp(rollDeg / 45, -1, 1) * 72 : 110;
  const by = pitchDeg != null ? 110 + clamp(pitchDeg / 45, -1, 1) * 72 : 110;
  const dbfs = mic?.dbfs ?? -60;
  const levelPct = mic?.dbfs != null ? clamp(((dbfs + 60) / 60) * 100, 0, 100) : 0;

  return (
    <section className="mt-6 grid gap-4 md:grid-cols-2">
      {hasImu && (
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Gravity Tilt Spirit Level</h2>
            <span className="text-xs text-slate-500">{live ? "Live IMU" : "Waiting/Stale"}</span>
          </div>
          <div className="mt-4 flex flex-col items-center">
            <svg viewBox="0 0 220 220" className="h-52 w-52" role="img" aria-label="Gravity tilt bubble">
              <circle cx="110" cy="110" r="96" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
              <circle cx="110" cy="110" r="54" fill="none" stroke="#e2e8f0" strokeDasharray="4 4" />
              <circle cx="110" cy="110" r="18" fill="none" stroke="#94a3b8" />
              <line x1="14" y1="110" x2="206" y2="110" stroke="#e2e8f0" />
              <line x1="110" y1="14" x2="110" y2="206" stroke="#e2e8f0" />
              <circle
                cx={bx}
                cy={by}
                r="14"
                fill={rollDeg != null ? "#059669" : "#94a3b8"}
                fillOpacity="0.85"
              />
            </svg>
            <div className="mt-2 flex gap-6 text-sm">
              <span>Roll: <strong>{rollDeg != null ? `${rollDeg.toFixed(1)}°` : "—"}</strong></span>
              <span>Pitch: <strong>{pitchDeg != null ? `${pitchDeg.toFixed(1)}°` : "—"}</strong></span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Gravity-vector tilt estimate from accelerometer only (not world-frame yaw/orientation).
            </p>
          </div>
          <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
            <p className="text-xs font-medium text-slate-600">Angular velocity (rad/s, ±20 range)</p>
            {["X", "Y", "Z"].map((axis, i) => {
              const v = gyro?.[i] ?? null;
              const pct = v != null ? clamp((Math.abs(v) / 20) * 100, 0, 100) : 0;
              return (
                <div key={axis} className="flex items-center gap-3 text-xs">
                  <span className="w-4 font-semibold">{axis}</span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full bg-blue-600 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-20 text-right tabular-nums">{v != null ? `${v.toFixed(2)} rad/s` : "—"}</span>
                </div>
              );
            })}
          </div>
        </article>
      )}

      {hasMic && (
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Audio Level VU Meter</h2>
            <span className="text-xs text-slate-500">{live ? "Live Mic" : "Waiting/Stale"}</span>
          </div>
          <div className="mt-4 space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-semibold tabular-nums">
                {mic?.dbfs != null ? `${mic.dbfs.toFixed(1)} dBFS` : "— dBFS"}
              </span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${mic?.clipped ? "bg-rose-100 text-rose-700" : "bg-slate-100 text-slate-600"}`}>
                {mic?.clipped ? "CLIPPED" : "Nominal"}
              </span>
            </div>
            <div className="h-5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full transition-all ${dbfs > -6 ? "bg-rose-500" : dbfs > -18 ? "bg-amber-500" : "bg-emerald-500"}`}
                style={{ width: `${levelPct}%` }}
              />
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg bg-slate-50 p-3">
                <dt className="text-xs text-slate-500">RMS counts</dt>
                <dd className="font-semibold tabular-nums">{mic?.rms ?? "—"}</dd>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <dt className="text-xs text-slate-500">Peak counts</dt>
                <dd className="font-semibold tabular-nums">{mic?.peak ?? "—"}</dd>
              </div>
            </dl>
          </div>
        </article>
      )}

      {!hasImu && !hasMic && (
        <article className="rounded-xl border border-slate-200 bg-white p-5 md:col-span-2">
          <p className="text-sm text-slate-500">Waiting for board capabilities (WS28P IMU or ES3C28P Mic)...</p>
        </article>
      )}
    </section>
  );
}
