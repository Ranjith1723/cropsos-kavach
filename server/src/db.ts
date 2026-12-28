import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

function ensureColumn(db: DatabaseSync, table: string, column: string, definition: string): void {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition};`);
  }
}

export function createDatabase(dbPath: string): DatabaseSync {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'volunteer' CHECK (role IN ('farmer', 'volunteer', 'expert', 'admin')),
      district TEXT NOT NULL DEFAULT 'Guntur',
      village TEXT NOT NULL DEFAULT 'Tadikonda',
      preferred_language TEXT NOT NULL DEFAULT 'te',
      consent_given INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS experts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      designation TEXT NOT NULL,
      organization TEXT NOT NULL,
      district TEXT NOT NULL,
      specialty_crops TEXT NOT NULL,
      phone TEXT NOT NULL,
      available INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS crop_cases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      case_code TEXT NOT NULL DEFAULT '',
      user_id INTEGER NOT NULL,
      farmer_name TEXT NOT NULL,
      district TEXT NOT NULL,
      village TEXT NOT NULL,
      pincode TEXT NOT NULL,
      soil_type TEXT NOT NULL DEFAULT 'alluvial',
      crop_name TEXT NOT NULL,
      crop_variety TEXT NOT NULL DEFAULT '',
      growth_stage TEXT NOT NULL,
      weather_condition TEXT NOT NULL,
      symptom_onset_date TEXT NOT NULL DEFAULT '',
      affected_area_acres REAL NOT NULL DEFAULT 1.0,
      is_spreading INTEGER NOT NULL DEFAULT 0,
      symptoms_json TEXT NOT NULL DEFAULT '[]',
      description TEXT NOT NULL DEFAULT '',
      photo_data TEXT NOT NULL DEFAULT '',
      predicted_problem_id TEXT NOT NULL,
      predicted_problem_name TEXT NOT NULL,
      confidence_score INTEGER NOT NULL DEFAULT 75,
      severity_level TEXT NOT NULL DEFAULT 'moderate',
      severity_reason TEXT NOT NULL DEFAULT '',
      selected_treatment_id TEXT NOT NULL DEFAULT '',
      selected_treatment_name TEXT NOT NULL DEFAULT '',
      outcome_status TEXT NOT NULL DEFAULT 'pending' CHECK (outcome_status IN ('pending', 'recovered', 'partial', 'failed')),
      outcome_notes TEXT NOT NULL DEFAULT '',
      escalated_expert_id INTEGER,
      expert_verified INTEGER NOT NULL DEFAULT 0,
      expert_corrected_problem TEXT NOT NULL DEFAULT '',
      expert_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (escalated_expert_id) REFERENCES experts(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS case_followups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      case_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      followup_day INTEGER NOT NULL DEFAULT 3,
      condition_status TEXT NOT NULL CHECK (condition_status IN ('improved', 'same', 'worsened', 'recovered')),
      observations TEXT NOT NULL DEFAULT '',
      photo_data TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (case_id) REFERENCES crop_cases(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_user_id INTEGER NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id INTEGER NOT NULL,
      details TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS pmfby_claims (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      farmer_name TEXT NOT NULL,
      district TEXT NOT NULL,
      village TEXT NOT NULL,
      pincode TEXT NOT NULL,
      crop_name TEXT NOT NULL,
      calamity_type TEXT NOT NULL CHECK (calamity_type IN ('cyclone', 'heavy_rain', 'hailstorm', 'waterlogging')),
      calamity_timestamp TEXT NOT NULL,
      survey_number TEXT NOT NULL,
      policy_number TEXT NOT NULL DEFAULT '',
      affected_acres REAL NOT NULL DEFAULT 1.0,
      estimated_loss_pct INTEGER NOT NULL DEFAULT 50 CHECK (estimated_loss_pct BETWEEN 1 AND 100),
      before_photo TEXT NOT NULL DEFAULT '',
      after_photo TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'inspected', 'approved')),
      submitted_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_cases_district ON crop_cases(district, crop_name);
    CREATE INDEX IF NOT EXISTS idx_cases_user ON crop_cases(user_id);
    CREATE INDEX IF NOT EXISTS idx_claims_user ON pmfby_claims(user_id);
    CREATE INDEX IF NOT EXISTS idx_followups_case ON case_followups(case_id);
  `);

  // Safe non-destructive migrations for existing databases
  ensureColumn(db, 'users', 'approved', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn(db, 'users', 'preferred_language', "TEXT NOT NULL DEFAULT 'te'");
  ensureColumn(db, 'users', 'consent_given', 'INTEGER NOT NULL DEFAULT 1');
  ensureColumn(db, 'users', 'is_demo', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn(db, 'experts', 'is_demo', 'INTEGER NOT NULL DEFAULT 1');
  ensureColumn(db, 'crop_cases', 'case_code', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'crop_cases', 'contact_phone', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'crop_cases', 'crop_variety', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'crop_cases', 'symptom_onset_date', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'crop_cases', 'affected_area_acres', 'REAL NOT NULL DEFAULT 1.0');
  ensureColumn(db, 'crop_cases', 'is_spreading', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn(db, 'crop_cases', 'photos_json', "TEXT NOT NULL DEFAULT '[]'");
  ensureColumn(db, 'crop_cases', 'severity_level', "TEXT NOT NULL DEFAULT 'moderate'");
  ensureColumn(db, 'crop_cases', 'severity_reason', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'crop_cases', 'expert_verified', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn(db, 'crop_cases', 'expert_corrected_problem', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'crop_cases', 'expert_notes', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'crop_cases', 'is_demo', 'INTEGER NOT NULL DEFAULT 0');
  ensureColumn(db, 'pmfby_claims', 'is_demo', 'INTEGER NOT NULL DEFAULT 0');

  ensureColumn(db, 'users', 'organisation', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'users', 'application', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'experts', 'account_id', 'INTEGER REFERENCES users(id)');
  ensureColumn(db, 'crop_cases', 'review_status', "TEXT NOT NULL DEFAULT 'pending'");
  ensureColumn(db, 'crop_cases', 'next_visit', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'crop_cases', 'request_id', 'TEXT');
  ensureColumn(db, 'pmfby_claims', 'report_category', "TEXT NOT NULL DEFAULT 'unknown'");
  ensureColumn(db, 'case_followups', 'treatment', "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'case_followups', 'recorded_by', "TEXT NOT NULL DEFAULT 'unknown'");
  db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS report_retry ON crop_cases(user_id,request_id);
    CREATE UNIQUE INDEX IF NOT EXISTS expert_account ON experts(account_id);
    CREATE TABLE IF NOT EXISTS assignments (
      user_id INTEGER REFERENCES users(id), district TEXT COLLATE NOCASE, village TEXT COLLATE NOCASE,
      organisation TEXT NOT NULL, PRIMARY KEY(user_id,district,village,organisation)
    );`);

  // Ensure seeded demo records are flagged is_demo = 1 without touching real data
  db.exec(`
    UPDATE users SET is_demo = 1 WHERE email = 'demo@cropsos.in';
    UPDATE crop_cases SET is_demo = 1 WHERE user_id IN (SELECT id FROM users WHERE is_demo = 1);
    UPDATE pmfby_claims SET is_demo = 1 WHERE user_id IN (SELECT id FROM users WHERE is_demo = 1);
  `);

  return db;
}
