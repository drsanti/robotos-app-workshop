"use client";
import { useTelemetry } from "../hooks/use-telemetry";
import { DeviceCards } from "../components/device-cards";
import { LedLcdPanel } from "../components/led-lcd-panel";

export default function Page() {
  const { snapshot, connected, error } = useTelemetry(true);
  return (
    <main className="mx-auto max-w-4xl p-6">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-semibold">08 · LED &amp; LCD Control</h1>
        <span className="text-xs text-slate-500">{connected ? "WebSocket live" : error ?? "Connecting"}</span>
      </header>
      <DeviceCards snapshot={snapshot} />
      <LedLcdPanel snapshot={snapshot} connected={connected} />
    </main>
  );
}
