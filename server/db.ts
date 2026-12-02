import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { writesEnabled } from './access.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

let database: DatabaseSync | null = null

export function projectRoot(): string {
  return root
}

/** Local on-disk path when writable; public demos use an ephemeral in-memory DB. */
export function storageMode(): 'file' | 'memory' {
  return writesEnabled() ? 'file' : 'memory'
}

export function getDb(): DatabaseSync {
  if (!database) {
    if (storageMode() === 'file') {
      fs.mkdirSync(path.join(root, 'data'), { recursive: true })
      database = new DatabaseSync(path.join(root, 'data', 'studio.sqlite'))
      database.exec('PRAGMA journal_mode = WAL')
    } else {
      database = new DatabaseSync(':memory:')
    }
    database.exec('PRAGMA foreign_keys = ON')
  }
  return database
}

export function initDb(): void {
  getDb().exec(`
    CREATE TABLE IF NOT EXISTS knowledge (
      id INTEGER PRIMARY KEY,
      fact_key TEXT UNIQUE,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      scope TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS platforms (
      code TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      tier TEXT NOT NULL,
      daily_cap INTEGER NOT NULL,
      sort_order INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS platform_rules (
      id INTEGER PRIMARY KEY,
      platform_code TEXT NOT NULL,
      code TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS schedule_times (
      id INTEGER PRIMARY KEY,
      platform_code TEXT NOT NULL,
      time_hhmm TEXT NOT NULL,
      sort_order INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS generation_runs (
      id INTEGER PRIMARY KEY,
      run_date TEXT NOT NULL,
      prompt_context TEXT NOT NULL,
      item_count INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY,
      run_id INTEGER,
      run_date TEXT NOT NULL,
      platform_code TEXT NOT NULL,
      account_slot INTEGER NOT NULL,
      title TEXT NOT NULL,
      secondary_title TEXT NOT NULL,
      body TEXT NOT NULL,
      keywords TEXT NOT NULL,
      image_brief TEXT NOT NULL,
      cover_svg TEXT NOT NULL,
      video_plan TEXT NOT NULL,
      video_source TEXT NOT NULL DEFAULT 'local_material',
      used_facts TEXT NOT NULL,
      prompt_context TEXT NOT NULL,
      applied_patterns TEXT NOT NULL,
      status TEXT NOT NULL,
      rule_log TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(run_date, platform_code, account_slot)
    );

    CREATE TABLE IF NOT EXISTS edits (
      id INTEGER PRIMARY KEY,
      item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
      before_json TEXT NOT NULL,
      after_json TEXT NOT NULL,
      pattern_note TEXT NOT NULL,
      pattern_tags TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS patterns (
      id INTEGER PRIMARY KEY,
      item_id INTEGER REFERENCES items(id) ON DELETE SET NULL,
      note TEXT NOT NULL,
      tags TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS publish_rows (
      id INTEGER PRIMARY KEY,
      run_date TEXT NOT NULL,
      platform_code TEXT NOT NULL,
      account_slot INTEGER NOT NULL,
      item_id INTEGER REFERENCES items(id) ON DELETE SET NULL,
      planned_time TEXT NOT NULL,
      status TEXT NOT NULL,
      violation_flag INTEGER NOT NULL DEFAULT 0,
      violation_note TEXT NOT NULL DEFAULT '',
      published_at TEXT,
      UNIQUE(run_date, platform_code, account_slot)
    );

    CREATE TABLE IF NOT EXISTS rank_records (
      id INTEGER PRIMARY KEY,
      keyword TEXT NOT NULL,
      source TEXT NOT NULL,
      source_kind TEXT NOT NULL,
      outcome TEXT NOT NULL,
      rank_value INTEGER,
      region TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      recorded_at TEXT NOT NULL
    );
  `)
  ensureColumn('rank_records', 'search_volume', 'INTEGER')
  ensureColumn('rank_records', 'answer_rank', 'INTEGER')
}

function ensureColumn(table: string, column: string, ddl: string): void {
  const columns = getDb().prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>
  if (!columns.some((item) => item.name === column)) {
    getDb().exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddl}`)
  }
}

export function all<T>(sql: string, ...params: Array<string | number | null>): T[] {
  return getDb().prepare(sql).all(...params) as T[]
}

export function get<T>(sql: string, ...params: Array<string | number | null>): T | undefined {
  return getDb().prepare(sql).get(...params) as T | undefined
}

export function run(sql: string, ...params: Array<string | number | null>): number {
  const result = getDb().prepare(sql).run(...params)
  return Number(result.lastInsertRowid)
}

export function transaction<T>(fn: () => T): T {
  const db = getDb()
  db.exec('BEGIN IMMEDIATE')
  try {
    const value = fn()
    db.exec('COMMIT')
    return value
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
