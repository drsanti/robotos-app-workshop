"use client";
import { useTelemetry } from "../hooks/use-telemetry";
import { DeviceCards } from "../components/device-cards";
export default function Page() {
  const { snapshot, connected, error } = useTelemetry(false);
  return <main className="mx-auto max-w-6xl px-5 py-10">
    <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
      <div><p className="text-sm font-medium text-slate-500">ROBOTOS · Workshop 2</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">Device REST API</h1>
      <p className="mt-2 text-sm text-slate-600">Actual device data · REST polling</p></div>
      <p role="status" className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm">{connected ? snapshot?.status ?? "waiting" : "Gateway unavailable"}</p>
    </header>
    {error && <p role="alert" className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3">{error}</p>}
    <DeviceCards snapshot={snapshot} />
    <p className="mt-3 text-sm text-slate-600">Values are last received, not guaranteed current. REST polls once per second.</p>
    <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-semibold">GET /api/device</h2><pre className="mt-3 max-h-96 overflow-auto rounded-lg bg-slate-100 p-4 text-xs">{JSON.stringify(snapshot, null, 2)}</pre></section>
  </main>;
}
