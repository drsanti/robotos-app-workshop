"use client";
import { useTelemetry } from "../hooks/use-telemetry";
import { DeviceCards } from "../components/device-cards";
export default function Page() {
  const { snapshot, connected, error } = useTelemetry(false);
  return <main className="mx-auto max-w-6xl px-5 py-10">
    <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
      <div><p className="text-sm font-medium text-slate-500">ROBOTOS · Workshop 2</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">Device Dashboard</h1>
      <p className="mt-2 text-sm text-slate-600">Actual device data · REST polling</p></div>
      <p role="status" className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm">{connected ? snapshot?.status ?? "waiting" : "Gateway unavailable"}</p>
    </header>
    {error && <p role="alert" className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3">{error}</p>}
    <DeviceCards snapshot={snapshot} />
    <p className="mt-3 text-sm text-slate-600">Values are last received, not guaranteed current. REST polls once per second.</p>
    <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-semibold">Capabilities</h2><p className="mt-3 text-sm">{snapshot?.board?.capabilities == null ? "Unknown" : "0x" + snapshot.board.capabilities.toString(16)}</p><p className="mt-2 text-sm">IMU: {snapshot?.board?.capabilities == null ? "Unknown" : (snapshot.board.capabilities & 4) ? "Supported" : "Not supported"} · Microphone: {snapshot?.board?.capabilities == null ? "Unknown" : (snapshot.board.capabilities & 2) ? "Supported" : "Not supported"}</p></section>
  </main>;
}
