"use client";
import { useEffect, useState } from "react";
import type { Snapshot } from "../lib/types";

export default function Page() {
  const [data, setData] = useState<Snapshot | null>(null);
  const [live, setLive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let disposed = false;
    let ws: WebSocket | undefined;
    let reconnect: ReturnType<typeof setTimeout> | undefined;
    let hasLiveSnapshot = false;
    const abort = new AbortController();
    fetch("/api/device", { signal: abort.signal, cache: "no-store" })
      .then(r => { if (!r.ok) throw new Error("Gateway unavailable"); return r.json(); })
      .then((v: Snapshot) => { if (!disposed && !hasLiveSnapshot) setData(v); })
      .catch(() => { if (!disposed && !hasLiveSnapshot) setError("REST gateway unavailable"); });
    function connect() {
      if (disposed) return;
      ws = new WebSocket("ws://127.0.0.1:3001/ws");
      ws.onopen = () => { if (!disposed) setLive(true); };
      ws.onmessage = event => {
        if (disposed) return;
        try {
          const next = JSON.parse(event.data) as Snapshot;
          if (next.source !== "hardware") throw new Error("Unexpected source");
          hasLiveSnapshot = true; setData(next); setError(null);
        } catch { setError("Invalid gateway message"); }
      };
      ws.onerror = () => ws?.close();
      ws.onclose = () => {
        if (disposed) return;
        setLive(false); setError("Live stream disconnected; retrying");
        reconnect = setTimeout(connect, 1500);
      };
    }
    connect();
    return () => { disposed = true; abort.abort(); clearTimeout(reconnect); ws?.close(); };
  }, []);
  const value = (v: string | number | null | undefined, suffix = "") => v == null ? "Unavailable" : `${v}${suffix}`;
  const cards = [
    ["Board", value(data?.board?.model)],
    ["Firmware", value(data?.board?.firmware)],
    ["Battery", value(data?.battery?.percent, "%")],
    ["Reported uptime", value(data?.board?.uptimeSeconds == null ? null : Math.floor(data.board.uptimeSeconds), " s")],
  ];
  return <main className="mx-auto max-w-5xl px-6 py-10">
    <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <div><p className="text-sm font-medium text-slate-500">ROBOTOS · Workshop 2</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">Device dashboard</h1>
      <p className="mt-2 text-sm text-slate-600">Read-only integration POC · real hardware only</p></div>
      <div className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm" role="status">{live ? "Gateway connected" : "Gateway offline"} · {live ? data?.status ?? "waiting" : "stream unavailable"}</div>
    </header>
    {error && <p role="alert" className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">{error}</p>}
    <section aria-label="Device information" className="grid gap-4 sm:grid-cols-2">
      {cards.map(([label, val]) => <article key={label} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-medium text-slate-500">{label}</h2>
        <p className="mt-3 break-words text-2xl font-semibold">{val}</p>
      </article>)}
    </section>
    <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
      <h2 className="font-semibold text-slate-900">Telemetry status</h2>
      <p className="mt-3">Latest host receive time: {data?.receivedAt == null ? "No messages received" : new Date(data.receivedAt).toLocaleTimeString()}</p>
      <p className="mt-2">Capability mask: {data?.board?.capabilities == null ? "Unavailable" : "0x" + data.board.capabilities.toString(16)}</p>
      <p className="mt-2">Recent means received within the last 10 seconds. This is not authoritative presence; values may be last-known when stale or disconnected.</p>
      <p className="mt-2">Open <code>robotos ui</code> on the same mesh to compare the actual topics. No synthetic readings are generated.</p>
    </section>
  </main>;
}
