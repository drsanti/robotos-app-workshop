export type Snapshot = {
  source: "hardware";
  receivedAt: number | null;
  board: { model: string | null; firmware: string | null; capabilities: number | null; uptimeSeconds: number | null } | null;
  battery: { percent: number | null; millivolts: number | null; receivedAt: number } | null;
  status: "waiting" | "recent" | "stale";
};
