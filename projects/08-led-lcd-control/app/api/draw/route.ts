export const runtime = "nodejs";
export async function POST(request: Request) {
  if (request.headers.get("host") !== "127.0.0.1:3000" || request.headers.get("origin") !== "http://127.0.0.1:3000") {
    return Response.json({ error: "Forbidden origin" }, { status: 403 });
  }
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return Response.json({ error: "Expected JSON" }, { status: 415 });
  }
  try {
    const body = await request.text();
    if (body.length > 1024) return Response.json({ error: "Request too large" }, { status: 413 });
    const response = await fetch("http://127.0.0.1:3001/draw", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      signal: AbortSignal.timeout(2500)
    });
    return Response.json(await response.json(), { status: response.status });
  } catch {
    return Response.json({ error: "Gateway unavailable or draw command outcome unknown" }, { status: 503 });
  }
}
