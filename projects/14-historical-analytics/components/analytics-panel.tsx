"use client";
import { useCallback, useEffect, useState } from "react";

type AnalyticsResult = {
  metric: string;
  count: number;
  gaps: number;
  min: number | null;
  max: number | null;
  avg: number | null;
  series: { recorded_at: number; val: number | null }[];
};

const UNITS: Record<string, string> = { ax: "m/s²", mic_dbfs: "dBFS", battery_pct: "%" };

export function AnalyticsPanel() {
  const [range, setRange] = useState("15");
  const [metric, setMetric] = useState("ax");
  const [data, setData] = useState<AnalyticsResult | null>(null);

  const load = useCallback(async () => {
    const r = await fetch(`/api/analytics?range=${range}&metric=${metric}`, { cache: "no-store" });
    if (r.ok) setData((await r.json()) as AnalyticsResult);
  }, [range, metric]);

  useEffect(() => { void load(); }, [load]);

  async function recordSample() {
    await fetch("/api/analytics", { method: "POST" });
    await load();
  }

  const pts = (data?.series ?? []).filter((p): p is { recorded_at: number; val: number } => p.val != null);
  const start = pts[0]?.recorded_at ?? 0;
  const spanT = Math.max(1, (pts.at(-1)?.recorded_at ?? start) - start);
  const min = data?.min ?? 0;
  const max = data?.max ?? 1;
  const spanV = max === min ? 1 : max - min;
  let path = "";
  for (let i = 0; i < pts.length; i++) {
    const x = ((pts[i].recorded_at - start) / spanT) * 600;
    const y = 135 - ((pts[i].val - min) / spanV) * 120;
    const gap = i > 0 && pts[i].recorded_at - pts[i - 1].recorded_at > 3000;
    path += `${i === 0 || gap ? "M" : "L"} ${x} ${y} `;
  }
  const unit = UNITS[metric] ?? "";

  return (
    <section className="mt-6 grid gap-4">
      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <select value={metric} onChange={e => setMetric(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm">
              <option value="ax">Accel X (m/s²)</option>
              <option value="mic_dbfs">Mic Level (dBFS)</option>
              <option value="battery_pct">Battery (%)</option>
            </select>
            <select value={range} onChange={e => setRange(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm">
              <option value="5">Last 5 min</option>
              <option value="15">Last 15 min</option>
              <option value="60">Last 60 min</option>
              <option value="all">All stored</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button onClick={() => void recordSample()} className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm text-white">Record Sample</button>
            <button onClick={() => void load()} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm">Query</button>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 text-sm">
          <div className="rounded-lg bg-slate-50 p-3"><dt className="text-xs text-slate-500">Samples</dt><dd className="font-semibold">{data?.count ?? 0}</dd></div>
          <div className="rounded-lg bg-slate-50 p-3"><dt className="text-xs text-slate-500">Min</dt><dd className="font-semibold">{data?.min != null ? `${data.min.toFixed(2)} ${unit}` : "—"}</dd></div>
          <div className="rounded-lg bg-slate-50 p-3"><dt className="text-xs text-slate-500">Max</dt><dd className="font-semibold">{data?.max != null ? `${data.max.toFixed(2)} ${unit}` : "—"}</dd></div>
          <div className="rounded-lg bg-slate-50 p-3"><dt className="text-xs text-slate-500">Avg (Gaps: {data?.gaps ?? 0})</dt><dd className="font-semibold">{data?.avg != null ? `${data.avg.toFixed(2)} ${unit}` : "—"}</dd></div>
        </dl>

        {pts.length ? (
          <svg viewBox="0 0 600 150" className="mt-4 w-full" role="img" aria-label="Historical chart">
            <path d={path} fill="none" stroke="#2563eb" strokeWidth="2" />
          </svg>
        ) : (
          <p className="mt-4 text-sm text-slate-500">No historical samples for this metric/range yet. Click Record Sample or log in Project 13.</p>
        )}
      </article>
    </section>
  );
}
