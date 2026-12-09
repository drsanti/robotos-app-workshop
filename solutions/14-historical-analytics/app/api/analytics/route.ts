import { appendSample, queryAnalytics } from "../../../lib/analytics";
import type { Snapshot } from "@robotos-workshop/device-gateway/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const rangeParam = url.searchParams.get("range") ?? "15";
  const metricParam = url.searchParams.get("metric") ?? "ax";
  const range = rangeParam === "all" ? null : Math.max(1, Math.min(1440, Number(rangeParam) || 15));
  const metric = (["ax", "mic_dbfs", "battery_pct"].includes(metricParam) ? metricParam : "ax") as "ax" | "mic_dbfs" | "battery_pct";
  return Response.json(queryAnalytics(range, metric), { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (request.headers.get("host") !== "127.0.0.1:3000" || request.headers.get("origin") !== "http://127.0.0.1:3000") {
    return Response.json({ error: "Forbidden origin" }, { status: 403 });
  }
  const r = await fetch("http://127.0.0.1:3001/snapshot", { cache: "no-store", signal: AbortSignal.timeout(1500) });
  if (!r.ok) return Response.json({ error: "Gateway unavailable" }, { status: 503 });
  const ok = appendSample((await r.json()) as Snapshot);
  return Response.json({ inserted: ok }, { status: ok ? 201 : 409 });
}
