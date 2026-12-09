"use client";
import { useState } from "react";
import type { Snapshot } from "@robotos-workshop/device-gateway/types";

const ALLOWLIST = [
  { name: "mic.gain", hint: "0..100 (%)", defaultVal: "70" },
  { name: "kws.thresh", hint: "0.10..0.90", defaultVal: "0.60" },
  { name: "uplink", hint: "1=serial, 3=serial+zenoh, 7=all", defaultVal: "3" }
];

export function ParamEditor({ snapshot, connected }: { snapshot: Snapshot | null; connected: boolean }) {
  const [name, setName] = useState("mic.gain");
  const [value, setValue] = useState("70");
  const [msg, setMsg] = useState<string | null>(null);
  const online = connected && snapshot?.status === "recent";
  const entries = Object.values(snapshot?.params ?? {});

  async function refresh() {
    setMsg("Requesting parameter list from MCU...");
    try {
      const r = await fetch("/api/params?refresh=1", { cache: "no-store" });
      setMsg(r.ok ? "Refresh requested; watch ParamEvent table below." : `HTTP ${r.status}`);
    } catch {
      setMsg("Gateway unavailable");
    }
  }

  async function apply() {
    setMsg(`Updating ${name}=${value} (non-persistent)...`);
    try {
      const r = await fetch("/api/params", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, value })
      });
      const json = await r.json() as { error?: string; status?: string };
      setMsg(r.ok ? `Submitted (${json.status}); awaiting ParamEvent confirmation.` : (json.error ?? `HTTP ${r.status}`));
    } catch {
      setMsg("Request failed");
    }
  }

  return (
    <section className="mt-6 grid gap-4">
      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Allowlisted Runtime Parameters</h2>
          <button onClick={() => void refresh()} disabled={!online} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium disabled:opacity-40">
            Refresh from MCU
          </button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <label className="text-sm">
            <span className="text-slate-600">Parameter</span>
            <select
              value={name}
              onChange={e => {
                const next = e.target.value;
                setName(next);
                setValue(ALLOWLIST.find(x => x.name === next)?.defaultVal ?? "");
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {ALLOWLIST.map(p => <option key={p.name} value={p.name}>{p.name} ({p.hint})</option>)}
            </select>
          </label>
          <label className="text-sm">
            <span className="text-slate-600">Value (runtime only)</span>
            <input value={value} onChange={e => setValue(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </label>
          <div className="flex items-end">
            <button onClick={() => void apply()} disabled={!online} className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-40">
              Set Runtime Value
            </button>
          </div>
        </div>
        {msg && <p className="mt-3 text-xs text-slate-600">{msg}</p>}
      </article>

      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">Observed ParamEvents</h2>
        {entries.length ? (
          <dl className="mt-3 divide-y divide-slate-100">
            {entries.map(p => (
              <div key={p.name} className="flex flex-wrap justify-between gap-2 py-2.5 text-sm">
                <dt className="font-mono text-slate-700">{p.name}</dt>
                <dd className="font-medium">{p.value} <span className="text-xs text-slate-400">({p.type} · rev {p.revision} · rc={p.rc})</span></dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mt-3 text-sm text-slate-500">No ParamEvents received yet. Click Refresh from MCU while board is live.</p>
        )}
      </article>
    </section>
  );
}
