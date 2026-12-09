"use client";
import { useTelemetry } from "../hooks/use-telemetry";
import { DeviceCards } from "../components/device-cards";
import { LoggerPanel } from "../components/logger-panel";

export default function Page() {
  const { snapshot, connected, error } = useTelemetry(true);
  return (
    <main className="mx-auto max-w-4xl p-6">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-semibold">13 · Sensor Data Logger (SQLite)</h1>
        <span className="text-xs text-slate-500">{connected ? "WebSocket live" : error ?? "Connecting"}</span>
      </header>
      <DeviceCards snapshot={snapshot} />
      <LoggerPanel snapshot={snapshot} connected={connected} />
    </main>
  );
}
