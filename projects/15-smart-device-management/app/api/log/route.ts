import { clearCapstoneLog, getCapstoneLog, saveCapstoneSample } from "../../../lib/capstone-db";
import type { Snapshot } from "@robotos-workshop/device-gateway/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(getCapstoneLog(), { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (request.headers.get("host") !== "127.0.0.1:3000" || request.headers.get("origin") !== "http://127.0.0.1:3000") {
    return Response.json({ error: "Forbidden origin" }, { status: 403 });
  }
  const body = (await request.json()) as { action?: string };
  if (body.action === "clear") { clearCapstoneLog(); return Response.json(getCapstoneLog()); }
  const r = await fetch("http://127.0.0.1:3001/snapshot", { cache: "no-store", signal: AbortSignal.timeout(1500) });
  if (!r.ok) return Response.json({ error: "Gateway unavailable" }, { status: 503 });
  const ok = saveCapstoneSample((await r.json()) as Snapshot);
  return Response.json({ inserted: ok, ...getCapstoneLog() }, { status: ok ? 201 : 409 });
}
