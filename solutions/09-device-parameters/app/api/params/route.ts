export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const refresh = new URL(request.url).searchParams.get("refresh") === "1" ? "?refresh=1" : "";
    const response = await fetch(`http://127.0.0.1:3001/params${refresh}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(2000)
    });
    return Response.json(await response.json(), { status: response.status });
  } catch {
    return Response.json({ error: "Gateway unavailable" }, { status: 503 });
  }
}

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
    const response = await fetch("http://127.0.0.1:3001/params", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      signal: AbortSignal.timeout(2500)
    });
    return Response.json(await response.json(), { status: response.status });
  } catch {
    return Response.json({ error: "Gateway unavailable or parameter update timed out" }, { status: 503 });
  }
}
