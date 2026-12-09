export type AlertCode = "gateway_disconnected" | "telemetry_stale" | "low_battery";

export type AlertEvent = {
  id: string;
  code: AlertCode;
  state: "active" | "resolved";
  message: string;
  at: number;
};

export function createAlertTracker() {
  const active = new Map<AlertCode, string>();
  const log: AlertEvent[] = [];

  function evaluate(opts: { connected: boolean; status: string | null; batteryPct: number | null; now: number }) {
    const desired = new Map<AlertCode, string>();
    if (!opts.connected) desired.set("gateway_disconnected", "WebSocket connection to device gateway lost.");
    if (opts.connected && opts.status === "stale") desired.set("telemetry_stale", "No telemetry received in last 10 seconds.");
    if (opts.batteryPct != null && opts.batteryPct < 20) desired.set("low_battery", `Battery low: ${opts.batteryPct}%.`);

    for (const [code, msg] of desired.entries()) {
      if (!active.has(code)) {
        active.set(code, msg);
        log.unshift({ id: `${code}-${opts.now}`, code, state: "active", message: msg, at: opts.now });
      }
    }
    for (const [code] of Array.from(active.entries())) {
      if (!desired.has(code)) {
        active.delete(code);
        log.unshift({ id: `${code}-res-${opts.now}`, code, state: "resolved", message: `${code} recovered`, at: opts.now });
      }
    }
    if (log.length > 50) log.length = 50;
    return { active: Array.from(active.entries()).map(([code, message]) => ({ code, message })), log: [...log] };
  }

  return { evaluate };
}
