import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Snapshot } from "@robotos-workshop/device-gateway/types";

const DB_PATH = process.env.ROBOTOS_LOG_DB || join(process.cwd(), ".data", "capstone.db");
let db: DatabaseSync | undefined;

function getDb() {
  if (db) return db;
  mkdirSync(dirname(DB_PATH), { recursive: true });
  db = new DatabaseSync(DB_PATH);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS capstone_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      recorded_at INTEGER NOT NULL,
      board_uuid TEXT NOT NULL,
      board_model TEXT,
      battery_pct REAL,
      imu_rate REAL,
      mic_dbfs REAL,
      ai_class TEXT
    );
  `);
  return db;
}

export function saveCapstoneSample(s: Snapshot) {
  if (s.status !== "recent" || !s.board?.uuid) return false;
  const conn = getDb();
  conn.prepare(
    "INSERT INTO capstone_log (recorded_at, board_uuid, board_model, battery_pct, imu_rate, mic_dbfs, ai_class) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).run(s.serverTime, s.board.uuid, s.board.model, s.battery?.percent ?? null, s.imuRateHz, s.mic?.dbfs ?? null, s.ai?.className ?? s.ai?.classId ?? null);
  conn.exec("DELETE FROM capstone_log WHERE id NOT IN (SELECT id FROM capstone_log ORDER BY id DESC LIMIT 2000)");
  return true;
}

export function getCapstoneLog() {
  const conn = getDb();
  const total = (conn.prepare("SELECT COUNT(*) as c FROM capstone_log").get() as { c: number }).c;
  const rows = conn.prepare("SELECT * FROM capstone_log ORDER BY id DESC LIMIT 10").all();
  return { total, rows };
}

export function clearCapstoneLog() {
  getDb().exec("DELETE FROM capstone_log");
}
