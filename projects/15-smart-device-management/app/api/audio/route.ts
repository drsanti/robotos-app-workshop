export const runtime = "nodejs";
async function proxy(request: Request, target: string) {
  if (request.headers.get("host") !== "127.0.0.1:3000" || request.headers.get("origin") !== "http://127.0.0.1:3000") {
    return Response.json({ error: "Forbidden origin" }, { status: 403 });
  }
  try {
    const body = await request.text();
    const res = await fetch(`http://127.0.0.1:3001${target}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      signal: AbortSignal.timeout(2500)
    });
    return Response.json(await res.json(), { status: res.status });
  } catch {
    return Response.json({ error: "Gateway unavailable" }, { status: 503 });
  }
}
export async function POST(request: Request) { return proxy(request, "/audio"); }
