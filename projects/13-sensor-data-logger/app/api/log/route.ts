import { clearSamples, insertSnapshot, listRecentSamples } from "../../../lib/db";
import type { Snapshot } from "@robotos-workshop/device-gateway/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(listRecentSamples(25), { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return Response.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (request.headers.get("host") !== "127.0.0.1:3000" || request.headers.get("origin") !== "http://127.0.0.1:3000") {
    return Response.json({ error: "Forbidden origin" }, { status: 403 });
  }
  try {
    const body = (await request.json()) as { action?: string };
    if (body.action === "clear") {
      clearSamples();
      return Response.json({ cleared: true, ...listRecentSamples(25) });
    }
    if (body.action === "sample") {
      const r = await fetch("http://127.0.0.1:3001/snapshot", { cache: "no-store", signal: AbortSignal.timeout(1500) });
      if (!r.ok) return Response.json({ error: "Gateway unavailable" }, { status: 503 });
      const snap = (await r.json()) as Snapshot;
      const inserted = insertSnapshot(snap);
      return Response.json({ inserted, ...listRecentSamples(25) }, { status: inserted ? 201 : 409 });
    }
    return Response.json({ error: "Unsupported action" }, { status: 400 });
  } catch {
    return Response.json({ error: "Logging request failed" }, { status: 500 });
  }
}
