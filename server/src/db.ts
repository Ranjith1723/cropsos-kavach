import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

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
      role TEXT NOT NULL DEFAULT 'volunteer' CHECK (role IN ('farmer', 'volunteer', 'expert')),
      district TEXT NOT NULL DEFAULT 'Guntur',
      village TEXT NOT NULL DEFAULT 'Tadikonda',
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
      user_id INTEGER NOT NULL,
      farmer_name TEXT NOT NULL,
      district TEXT NOT NULL,
      village TEXT NOT NULL,
      pincode TEXT NOT NULL,
      soil_type TEXT NOT NULL DEFAULT 'alluvial',
      crop_name TEXT NOT NULL,
      growth_stage TEXT NOT NULL,
      weather_condition TEXT NOT NULL,
      symptoms_json TEXT NOT NULL DEFAULT '[]',
      description TEXT NOT NULL DEFAULT '',
      photo_data TEXT NOT NULL DEFAULT '',
      predicted_problem_id TEXT NOT NULL,
      predicted_problem_name TEXT NOT NULL,
      confidence_score INTEGER NOT NULL DEFAULT 75,
      selected_treatment_id TEXT NOT NULL DEFAULT '',
      selected_treatment_name TEXT NOT NULL DEFAULT '',
      outcome_status TEXT NOT NULL DEFAULT 'pending' CHECK (outcome_status IN ('pending', 'recovered', 'partial', 'failed')),
      outcome_notes TEXT NOT NULL DEFAULT '',
      escalated_expert_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (escalated_expert_id) REFERENCES experts(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS pmfby_claims (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      farmer_name TEXT NOT NULL,
      district TEXT NOT NULL,
      village TEXT NOT NULL,
      pincode TEXT NOT NULL,
      soil_type TEXT NOT NULL DEFAULT 'alluvial',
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
  `);

  return db;
}
