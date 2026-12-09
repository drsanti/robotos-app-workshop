export const runtime = "nodejs";
export async function GET() {
  try {
    const response = await fetch("http://127.0.0.1:3001/snapshot", { cache: "no-store", signal: AbortSignal.timeout(2000) });
    if (!response.ok) throw new Error("Gateway unavailable");
    return Response.json(await response.json(), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Device gateway unavailable" }, { status: 503 });
  }
}
