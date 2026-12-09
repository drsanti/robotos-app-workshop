"use client";
import { useEffect, useRef, useState } from "react";
import type { Snapshot } from "@robotos-workshop/device-gateway/types";
import { createAlertTracker, type AlertCode, type AlertEvent } from "../lib/alerts";

export function ObservabilityPanel({ snapshot, connected }: { snapshot: Snapshot | null; connected: boolean }) {
  const tracker = useRef(createAlertTracker());
  const [state, setState] = useState<{ active: { code: AlertCode; message: string }[]; log: AlertEvent[] }>({ active: [], log: [] });

  useEffect(() => {
    const next = tracker.current.evaluate({
      connected,
      status: snapshot?.status ?? null,
      batteryPct: snapshot?.battery?.percent ?? null,
      now: Date.now()
    });
    setState(next);
  }, [snapshot, connected]);

  return (
    <section className="mt-6 grid gap-4">
      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Active Alerts</h2>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${state.active.length ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"}`}>
            {state.active.length ? `${state.active.length} active` : "Healthy"}
          </span>
        </div>
        {state.active.length ? (
          <ul className="mt-3 space-y-2 text-sm text-rose-800">
            {state.active.map(a => <li key={a.code} className="rounded-lg bg-rose-50 px-3 py-2">{a.message}</li>)}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-slate-500">No active alerts.</p>
        )}
      </article>

      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">Deduplicated Alert Transition Log</h2>
        {state.log.length ? (
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {state.log.map(ev => (
              <li key={ev.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>
                  <strong className={ev.state === "active" ? "text-rose-700" : "text-emerald-700"}>[{ev.state.toUpperCase()}]</strong>{" "}
                  {ev.message}
                </span>
                <span className="text-xs text-slate-500">{new Date(ev.at).toLocaleTimeString()}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-slate-500">No alert transitions recorded.</p>
        )}
      </article>
    </section>
  );
}
