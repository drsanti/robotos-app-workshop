"use client";
import { useTelemetry } from "../hooks/use-telemetry";
import { DeviceCards } from "../components/device-cards";
import { ObservabilityPanel } from "../components/observability";

export default function Page() {
  const { snapshot, connected, error } = useTelemetry(true);
  return (
    <main className="mx-auto max-w-4xl p-6">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-semibold">18 · System Observability</h1>
        <span className="text-xs text-slate-500">{connected ? "WebSocket live" : error ?? "Connecting"}</span>
      </header>
      <DeviceCards snapshot={snapshot} />
      <ObservabilityPanel snapshot={snapshot} connected={connected} />
    </main>
  );
}
