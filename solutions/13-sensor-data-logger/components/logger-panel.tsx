"use client";
import { useCallback, useEffect, useState } from "react";
import type { Snapshot } from "@robotos-workshop/device-gateway/types";

type Row = {
  id: number;
  recorded_at: number;
  board_model: string | null;
  battery_pct: number | null;
  ax: number | null;
  mic_dbfs: number | null;
  ai_class: string | null;
};

export function LoggerPanel({ snapshot, connected }: { snapshot: Snapshot | null; connected: boolean }) {
  const [recording, setRecording] = useState(false);
  const [total, setTotal] = useState(0);
  const [rows, setRows] = useState<Row[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const r = await fetch("/api/log", { cache: "no-store" });
    if (r.ok) {
      const d = (await r.json()) as { total: number; rows: Row[] };
      setTotal(d.total);
      setRows(d.rows);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    if (!recording || !connected || snapshot?.status !== "recent") return;
    const timer = setInterval(() => {
      void fetch("/api/log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sample" })
      }).then(async r => {
        if (r.ok) {
          const d = (await r.json()) as { total: number; rows: Row[] };
          setTotal(d.total);
          setRows(d.rows);
        }
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [recording, connected, snapshot?.status]);

  async function sampleOnce() {
    const r = await fetch("/api/log", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "sample" }) });
    const d = (await r.json()) as { total?: number; rows?: Row[]; inserted?: boolean; error?: string };
    if (r.ok) { setTotal(d.total ?? 0); setRows(d.rows ?? []); setMsg("Sample saved to SQLite."); }
    else setMsg(d.error ?? "No recent board telemetry to log.");
  }

  async function clearAll() {
    const r = await fetch("/api/log", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "clear" }) });
    if (r.ok) { const d = (await r.json()) as { total: number; rows: Row[] }; setTotal(d.total); setRows(d.rows); setMsg("Cleared SQLite log."); }
  }

  return (
    <section className="mt-6 grid gap-4">
      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold">SQLite Telemetry Logger (max 5,000 rows)</h2>
            <p className="text-xs text-slate-500">Stored rows: {total} · No raw speech audio persisted</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setRecording(r => !r)} disabled={!connected} className={`rounded-lg px-4 py-2 text-sm font-medium text-white ${recording ? "bg-rose-600" : "bg-emerald-600"} disabled:opacity-40`}>
              {recording ? "Stop 1 Hz Log" : "Start 1 Hz Log"}
            </button>
            <button onClick={() => void sampleOnce()} disabled={!connected} className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-40">
              Sample Once
            </button>
            <button onClick={() => void clearAll()} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-rose-700">
              Clear
            </button>
          </div>
        </div>
        {msg && <p className="mt-2 text-xs text-slate-600">{msg}</p>}
      </article>

      <article className="rounded-xl border border-slate-200 bg-white p-5 overflow-x-auto">
        <h2 className="font-semibold">Latest Persisted Samples</h2>
        <table className="mt-3 w-full text-left text-xs">
          <thead className="border-b border-slate-200 text-slate-500">
            <tr><th className="py-2">ID</th><th>Time</th><th>Board</th><th>Batt</th><th>Accel X</th><th>Mic dBFS</th><th>AI</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map(r => (
              <tr key={r.id}>
                <td className="py-1.5 font-mono">{r.id}</td>
                <td>{new Date(r.recorded_at).toLocaleTimeString()}</td>
                <td>{r.board_model ?? "—"}</td>
                <td>{r.battery_pct != null ? `${r.battery_pct}%` : "—"}</td>
                <td>{r.ax != null ? r.ax.toFixed(2) : "—"}</td>
                <td>{r.mic_dbfs != null ? `${r.mic_dbfs.toFixed(1)}` : "—"}</td>
                <td>{r.ai_class ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </article>
    </section>
  );
}
