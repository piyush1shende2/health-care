import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { uuid } from "./lib/crypto.js";

const here = path.dirname(fileURLToPath(import.meta.url));

export function openDb(file) {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
  const dir = path.join(here, "migrations");
  db.exec("CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT)");
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith(".sql")).sort()) {
    if (db.prepare("SELECT 1 FROM schema_migrations WHERE name=?").get(f)) continue;
    db.exec(fs.readFileSync(path.join(dir, f), "utf8"));
    db.prepare("INSERT INTO schema_migrations VALUES (?, datetime('now'))").run(f);
  }
  return db;
}

// Small helpers around node:sqlite
export const now = () => new Date().toISOString();
export const q = (db) => ({
  get: (sql, ...p) => db.prepare(sql).get(...p),
  all: (sql, ...p) => db.prepare(sql).all(...p),
  run: (sql, ...p) => db.prepare(sql).run(...p),
});
const depth = new WeakMap();
// Re-entrant transaction: nested calls join the outer transaction.
export function tx(db, fn) {
  if (depth.get(db)) return fn();
  db.exec("BEGIN IMMEDIATE"); depth.set(db, 1);
  try { const r = fn(); db.exec("COMMIT"); return r; }
  catch (e) { db.exec("ROLLBACK"); throw e; }
  finally { depth.set(db, 0); }
}
export { uuid };
