import type { Snapshot, StreamKind } from "./types";
export function createTelemetry(now?: () => number): { ingest(kind: StreamKind, data: unknown): void; snapshot(): Snapshot };
