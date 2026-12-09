export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  // TODO(student): Fetch http://127.0.0.1:3001/snapshot with cache: "no-store" and AbortSignal.timeout(2000),
  // validate the Snapshot payload, and return Response.json(snapshot) (or 503 when gateway is unavailable).
  return Response.json(
    {
      status: "not_implemented",
      message: "TODO(student): implement GET /api/device forwarding to http://127.0.0.1:3001/snapshot"
    },
    { status: 501, headers: { "Cache-Control": "no-store" } }
  );
}
