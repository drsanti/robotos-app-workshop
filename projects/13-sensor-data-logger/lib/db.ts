import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Snapshot } from "@robotos-workshop/device-gateway/types";

const DB_PATH = process.env.ROBOTOS_LOG_DB || join(process.cwd(), ".data", "telemetry.db");
const MAX_ROWS = 5000;

let db: DatabaseSync | undefined;

export function getDb() {
  if (db) return db;
  mkdirSync(dirname(DB_PATH), { recursive: true });
  db = new DatabaseSync(DB_PATH);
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
    CREATE INDEX IF NOT EXISTS idx_samples_time ON telemetry_samples(recorded_at);
  `);
  return db;
}

export function insertSnapshot(s: Snapshot) {
  if (s.status !== "recent" || !s.board?.uuid) return false;
  const conn = getDb();
  const stmt = conn.prepare(`
    INSERT INTO telemetry_samples (
      recorded_at, board_uuid, board_model, battery_pct,
      ax, ay, az, gx, gy, gz, mic_rms, mic_dbfs, ai_class, ai_score
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const acc = s.imu?.acceleration ?? [null, null, null];
  const gyro = s.imu?.angularVelocity ?? [null, null, null];
  stmt.run(
    s.serverTime,
    s.board.uuid,
    s.board.model,
    s.battery?.percent ?? null,
    acc[0], acc[1], acc[2],
    gyro[0], gyro[1], gyro[2],
    s.mic?.rms ?? null,
    s.mic?.dbfs ?? null,
    s.ai?.className ?? s.ai?.classId ?? null,
    s.ai?.score ?? null
  );
  conn.exec(`DELETE FROM telemetry_samples WHERE id NOT IN (SELECT id FROM telemetry_samples ORDER BY id DESC LIMIT ${MAX_ROWS})`);
  return true;
}

export function listRecentSamples(limit = 25) {
  const conn = getDb();
  const totalRow = conn.prepare("SELECT COUNT(*) as total FROM telemetry_samples").get() as { total: number };
  const rows = conn.prepare("SELECT * FROM telemetry_samples ORDER BY id DESC LIMIT ?").all(Math.min(100, Math.max(1, limit)));
  return { total: totalRow.total, maxRows: MAX_ROWS, dbPath: DB_PATH, rows };
}

export function clearSamples() {
  getDb().exec("DELETE FROM telemetry_samples");
}
