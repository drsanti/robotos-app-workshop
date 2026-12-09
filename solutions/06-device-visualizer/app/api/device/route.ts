import type { Snapshot } from "@robotos-workshop/device-gateway/types";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const r = await fetch("http://127.0.0.1:3001/snapshot", { cache: "no-store", signal: AbortSignal.timeout(2000) });
    if (!r.ok) throw new Error("Gateway unavailable");
    const snapshot = await r.json() as Snapshot;
    // Learning task: return an additional validated field from the snapshot.
    return Response.json(snapshot, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Device gateway unavailable" }, { status: 503 });
  }
}
