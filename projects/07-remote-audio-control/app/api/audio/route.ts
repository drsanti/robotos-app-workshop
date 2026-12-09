export const runtime = "nodejs";

export async function POST(request: Request) {
  if (request.headers.get("host") !== "127.0.0.1:3000" || request.headers.get("origin") !== "http://127.0.0.1:3000") {
    return Response.json({ error: "Forbidden origin" }, { status: 403 });
  }
  // TODO(student): Validate JSON content-type and bounded body (<= 1024 bytes), then forward to http://127.0.0.1:3001/audio.
  return Response.json(
    {
      status: "not_implemented",
      message: "TODO(student): validate and forward bounded WaveCmd to http://127.0.0.1:3001/audio"
    },
    { status: 501 }
  );
}
