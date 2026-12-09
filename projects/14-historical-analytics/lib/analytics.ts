import { existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Snapshot } from "@robotos-workshop/device-gateway/types";

function resolveDbPath() {
  if (process.env.ROBOTOS_LOG_DB) return process.env.ROBOTOS_LOG_DB;
  const shared = join(process.cwd(), "..", "13-sensor-data-logger", ".data", "telemetry.db");
  if (existsSync(shared)) return shared;
  return join(process.cwd(), ".data", "telemetry.db");
}

function openDb() {
  const path = resolveDbPath();
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS telemetry_samples (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      recorded_at INTEGER NOT NULL,
      board_uuid TEXT NOT NULL,
      board_model TEXT,
      battery_pct REAL,
      ax REAL, ay REAL, az REAL,
      gx REAL, gy REAL, gz REAL,
      mic_rms REAL,
      mic_dbfs REAL,
      ai_class TEXT,
      ai_score REAL
    );
  `);
  return { db, path };
}

export function appendSample(s: Snapshot) {
  if (s.status !== "recent" || !s.board?.uuid) return false;
  const { db } = openDb();
  const acc = s.imu?.acceleration ?? [null, null, null];
  const gyro = s.imu?.angularVelocity ?? [null, null, null];
  db.prepare(`
    INSERT INTO telemetry_samples (
      recorded_at, board_uuid, board_model, battery_pct,
      ax, ay, az, gx, gy, gz, mic_rms, mic_dbfs, ai_class, ai_score
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    s.serverTime, s.board.uuid, s.board.model, s.battery?.percent ?? null,
    acc[0], acc[1], acc[2], gyro[0], gyro[1], gyro[2],
    s.mic?.rms ?? null, s.mic?.dbfs ?? null, s.ai?.className ?? s.ai?.classId ?? null, s.ai?.score ?? null
  );
  db.close();
  return true;
}

export function queryAnalytics(rangeMinutes: number | null, metric: "ax" | "mic_dbfs" | "battery_pct") {
  const { db, path } = openDb();
  const since = rangeMinutes != null ? Date.now() - rangeMinutes * 60_000 : 0;
  const rows = db.prepare(
    `SELECT recorded_at, ${metric} as val, board_model FROM telemetry_samples WHERE recorded_at >= ? ORDER BY recorded_at ASC LIMIT 500`
  ).all(since) as { recorded_at: number; val: number | null; board_model: string | null }[];
  db.close();

  const valid = rows.filter((r): r is { recorded_at: number; val: number; board_model: string | null } => r.val != null && Number.isFinite(r.val));
  let gaps = 0;
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].recorded_at - rows[i - 1].recorded_at > 3000) gaps++;
  }
  const count = valid.length;
  const min = count ? Math.min(...valid.map(v => v.val)) : null;
  const max = count ? Math.max(...valid.map(v => v.val)) : null;
  const avg = count ? valid.reduce((a, b) => a + b.val, 0) / count : null;

  return { dbPath: path, metric, count, gaps, min, max, avg, series: rows };
}
