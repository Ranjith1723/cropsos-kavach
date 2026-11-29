import express from 'express';
import cors from 'cors';
import type { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import {
  hashPassword,
  requireAuth,
  signToken,
  toPublicUser,
  verifyPassword,
  type AuthedRequest,
} from './auth.js';
import {
  computeClaimCountdowns,
  detectOutbreaks,
  diagnoseCropProblem,
  getStormSurvivalAdvice,
} from './analytics/engine.js';
import type { CropCase, Expert, PmfbyClaim, User } from './types.js';

interface RawCropCaseRow extends Omit<CropCase, 'symptoms'> {
  symptoms_json: string;
}

function parseCaseRow(row: RawCropCaseRow): CropCase {
  let symptoms: string[] = [];
  try {
    symptoms = JSON.parse(row.symptoms_json);
  } catch {
    symptoms = [];
  }
  const { symptoms_json: _ignore, ...rest } = row;
  return { ...rest, symptoms };
}

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(6).max(128),
  role: z.enum(['farmer', 'volunteer', 'expert']).default('volunteer'),
  district: z.string().min(2).max(60).default('Guntur'),
  village: z.string().min(2).max(60).default('Tadikonda'),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const diagnoseSchema = z.object({
  crop_name: z.string().min(1),
  district: z.string().min(1).default('Guntur'),
  weather_condition: z.string().default('heavy_rain'),
  symptoms: z.array(z.string()).default([]),
  description: z.string().default(''),
});

const createCaseSchema = z.object({
  farmer_name: z.string().min(1).max(80),
  district: z.string().min(1).max(60),
  village: z.string().min(1).max(60),
  pincode: z.string().min(4).max(10),
  soil_type: z.enum(['black_cotton', 'alluvial', 'red_loamy', 'coastal_saline', 'sandy_loam']).default('alluvial'),
  crop_name: z.string().min(1).max(60),
  growth_stage: z.string().min(1).max(60),
  weather_condition: z.string().min(1).max(40),
  symptoms: z.array(z.string()).default([]),
  description: z.string().max(1000).default(''),
  photo_data: z.string().max(4_000_000).default(''),
  selected_treatment_id: z.string().default(''),
  selected_treatment_name: z.string().default(''),
});

const outcomeSchema = z.object({
  outcome_status: z.enum(['recovered', 'partial', 'failed']),
  outcome_notes: z.string().max(500).default(''),
});

const escalateSchema = z.object({
  expert_id: z.number().int().positive(),
});

const stormAdviceSchema = z.object({
  crop_name: z.string().min(1),
  growth_stage: z.string().min(1),
  calamity_type: z.enum(['cyclone', 'heavy_rain', 'hailstorm', 'waterlogging']),
  soil_type: z.enum(['black_cotton', 'alluvial', 'red_loamy', 'coastal_saline', 'sandy_loam']).default('alluvial'),
});

const createClaimSchema = z.object({
  farmer_name: z.string().min(1).max(80),
  district: z.string().min(1).max(60),
  village: z.string().min(1).max(60),
  pincode: z.string().min(4).max(10),
  soil_type: z.enum(['black_cotton', 'alluvial', 'red_loamy', 'coastal_saline', 'sandy_loam']).default('alluvial'),
  crop_name: z.string().min(1).max(60),
  calamity_type: z.enum(['cyclone', 'heavy_rain', 'hailstorm', 'waterlogging']),
  calamity_timestamp: z.string().min(10),
  survey_number: z.string().min(1).max(40),
  policy_number: z.string().max(60).default(''),
  affected_acres: z.number().min(0.1).max(500),
  estimated_loss_pct: z.number().int().min(1).max(100),
  before_photo: z.string().max(4_000_000).default(''),
  after_photo: z.string().max(4_000_000).default(''),
  notes: z.string().max(1000).default(''),
});

export function createApp(db: DatabaseSync) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // --- Auth ---
  app.post('/api/auth/register', (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }
    const { name, email, password, role, district, village } = parsed.data;
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
    if (existing) {
      res.status(409).json({ error: 'Email already registered' });
      return;
    }
    const result = db
      .prepare(
        'INSERT INTO users (name, email, password_hash, role, district, village) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(name, email.toLowerCase(), hashPassword(password), role, district, village);

    const user = db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(Number(result.lastInsertRowid)) as unknown as User;
    res.status(201).json({ token: signToken(user.id), user: toPublicUser(user) });
  });

  app.post('/api/auth/login', (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid credentials format' });
      return;
    }
    const user = db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(parsed.data.email.toLowerCase()) as unknown as User | undefined;
    if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }
    res.json({ token: signToken(user.id), user: toPublicUser(user) });
  });

  app.post('/api/auth/demo', (_req, res) => {
    const user = db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get('demo@cropsos.in') as unknown as User | undefined;
    if (!user) {
      res.status(404).json({ error: 'Demo account not seeded' });
      return;
    }
    res.json({ token: signToken(user.id), user: toPublicUser(user) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId!) as unknown as
      | User
      | undefined;
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ user: toPublicUser(user) });
  });

  // --- CropSOS Diagnosis & Cases ---
  app.post('/api/cases/diagnose', requireAuth, (req: AuthedRequest, res) => {
    const parsed = diagnoseSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }
    const allRows = db.prepare('SELECT * FROM crop_cases').all() as unknown as RawCropCaseRow[];
    const historicalCases = allRows.map(parseCaseRow);
    const diagnoses = diagnoseCropProblem(parsed.data, historicalCases);
    res.json({ diagnoses });
  });

  app.get('/api/cases', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare('SELECT * FROM crop_cases ORDER BY id DESC')
      .all() as unknown as RawCropCaseRow[];
    res.json({ cases: rows.map(parseCaseRow) });
  });

  app.post('/api/cases', requireAuth, (req: AuthedRequest, res) => {
    const parsed = createCaseSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }
    const d = parsed.data;
    const allRows = db.prepare('SELECT * FROM crop_cases').all() as unknown as RawCropCaseRow[];
    const historicalCases = allRows.map(parseCaseRow);
    const diagnoses = diagnoseCropProblem(
      {
        crop_name: d.crop_name,
        district: d.district,
        weather_condition: d.weather_condition,
        symptoms: d.symptoms,
        description: d.description,
      },
      historicalCases
    );

    const top = diagnoses[0];
    const chosenTreatment =
      top.treatments.find((t) => t.id === d.selected_treatment_id) ?? top.treatments[0];

    const result = db
      .prepare(
        `INSERT INTO crop_cases (
          user_id, farmer_name, district, village, pincode, soil_type, crop_name, growth_stage,
          weather_condition, symptoms_json, description, photo_data,
          predicted_problem_id, predicted_problem_name, confidence_score,
          selected_treatment_id, selected_treatment_name
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        req.userId!,
        d.farmer_name,
        d.district,
        d.village,
        d.pincode,
        d.soil_type,
        d.crop_name,
        d.growth_stage,
        d.weather_condition,
        JSON.stringify(d.symptoms),
        d.description,
        d.photo_data,
        top.problem_id,
        top.problem_name,
        top.confidence_score,
        d.selected_treatment_id || chosenTreatment.id,
        d.selected_treatment_name || chosenTreatment.name
      );

    const created = db
      .prepare('SELECT * FROM crop_cases WHERE id = ?')
      .get(Number(result.lastInsertRowid)) as unknown as RawCropCaseRow;
    res.status(201).json({ crop_case: parseCaseRow(created), diagnosis: top });
  });

  app.patch('/api/cases/:id/outcome', requireAuth, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM crop_cases WHERE id = ?').get(id) as unknown as
      | RawCropCaseRow
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Case not found' });
      return;
    }
    const parsed = outcomeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }
    db.prepare('UPDATE crop_cases SET outcome_status = ?, outcome_notes = ? WHERE id = ?').run(
      parsed.data.outcome_status,
      parsed.data.outcome_notes,
      id
    );
    const updated = db
      .prepare('SELECT * FROM crop_cases WHERE id = ?')
      .get(id) as unknown as RawCropCaseRow;
    res.json({ crop_case: parseCaseRow(updated) });
  });

  app.patch('/api/cases/:id/escalate', requireAuth, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const parsed = escalateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid expert_id' });
      return;
    }
    const expert = db
      .prepare('SELECT id FROM experts WHERE id = ?')
      .get(parsed.data.expert_id);
    if (!expert) {
      res.status(404).json({ error: 'Expert not found' });
      return;
    }
    const resUpd = db
      .prepare('UPDATE crop_cases SET escalated_expert_id = ? WHERE id = ?')
      .run(parsed.data.expert_id, id);
    if (resUpd.changes === 0) {
      res.status(404).json({ error: 'Case not found' });
      return;
    }
    const updated = db
      .prepare('SELECT * FROM crop_cases WHERE id = ?')
      .get(id) as unknown as RawCropCaseRow;
    res.json({ crop_case: parseCaseRow(updated) });
  });

  // --- KisanKavach Storm Survival & 72h PMFBY Claims ---
  app.post('/api/storm/advice', requireAuth, (req, res) => {
    const parsed = stormAdviceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }
    const advice = getStormSurvivalAdvice(
      parsed.data.crop_name,
      parsed.data.growth_stage,
      parsed.data.calamity_type,
      parsed.data.soil_type
    );
    res.json({ advice });
  });

  app.get('/api/claims', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare('SELECT * FROM pmfby_claims WHERE user_id = ? ORDER BY id DESC')
      .all(req.userId!) as unknown as PmfbyClaim[];
    res.json({ claims: computeClaimCountdowns(rows) });
  });

  app.post('/api/claims', requireAuth, (req: AuthedRequest, res) => {
    const parsed = createClaimSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }
    const d = parsed.data;
    const result = db
      .prepare(
        `INSERT INTO pmfby_claims (
          user_id, farmer_name, district, village, pincode, crop_name,
          calamity_type, calamity_timestamp, survey_number, policy_number,
          affected_acres, estimated_loss_pct, before_photo, after_photo, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        req.userId!,
        d.farmer_name,
        d.district,
        d.village,
        d.pincode,
        d.crop_name,
        d.calamity_type,
        d.calamity_timestamp,
        d.survey_number,
        d.policy_number,
        d.affected_acres,
        d.estimated_loss_pct,
        d.before_photo,
        d.after_photo,
        d.notes
      );

    const created = db
      .prepare('SELECT * FROM pmfby_claims WHERE id = ?')
      .get(Number(result.lastInsertRowid)) as unknown as PmfbyClaim;
    res.status(201).json({ claim: computeClaimCountdowns([created])[0] });
  });

  app.post('/api/claims/:id/submit', requireAuth, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const existing = db
      .prepare('SELECT * FROM pmfby_claims WHERE id = ? AND user_id = ?')
      .get(id, req.userId!) as unknown as PmfbyClaim | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Claim not found' });
      return;
    }
    const nowIso = new Date().toISOString();
    db.prepare(`UPDATE pmfby_claims SET status = 'submitted', submitted_at = ? WHERE id = ?`).run(
      nowIso,
      id
    );
    const updated = db
      .prepare('SELECT * FROM pmfby_claims WHERE id = ?')
      .get(id) as unknown as PmfbyClaim;
    res.json({ claim: computeClaimCountdowns([updated])[0] });
  });

  app.delete('/api/claims/:id', requireAuth, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const result = db
      .prepare('DELETE FROM pmfby_claims WHERE id = ? AND user_id = ?')
      .run(id, req.userId!);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Claim not found' });
      return;
    }
    res.status(204).send();
  });

  // --- Experts ---
  app.get('/api/experts', requireAuth, (req, res) => {
    const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
    const experts = district
      ? (db
          .prepare('SELECT * FROM experts WHERE LOWER(district) = LOWER(?)')
          .all(district) as unknown as Expert[])
      : (db.prepare('SELECT * FROM experts').all() as unknown as Expert[]);
    res.json({ experts });
  });

  // --- Unified Analytics Dashboard ---
  app.get('/api/analytics/dashboard', requireAuth, (req: AuthedRequest, res) => {
    const allRows = db.prepare('SELECT * FROM crop_cases').all() as unknown as RawCropCaseRow[];
    const allCases = allRows.map(parseCaseRow);
    const claims = db
      .prepare('SELECT * FROM pmfby_claims WHERE user_id = ?')
      .all(req.userId!) as unknown as PmfbyClaim[];

    const claimsWithCountdown = computeClaimCountdowns(claims);
    const urgentClaimsCount = claimsWithCountdown.filter(
      (c) => c.urgency_tier === 'critical' || c.urgency_tier === 'urgent'
    ).length;

    const outbreaks = detectOutbreaks(allCases);

    // Compute overall treatment recovery rate
    const resolvedCases = allCases.filter((c) => c.outcome_status !== 'pending');
    let recScore = 0;
    for (const c of resolvedCases) {
      if (c.outcome_status === 'recovered') recScore += 1;
      else if (c.outcome_status === 'partial') recScore += 0.5;
    }
    const recoveryRate =
      resolvedCases.length > 0 ? Math.round((recScore / resolvedCases.length) * 100) : 0;

    // Treatment efficacy leaderboard
    const treatmentStats = new Map<
      string,
      { name: string; total: number; score: number }
    >();
    for (const c of resolvedCases) {
      if (!c.selected_treatment_id) continue;
      const entry = treatmentStats.get(c.selected_treatment_id) ?? {
        name: c.selected_treatment_name,
        total: 0,
        score: 0,
      };
      entry.total += 1;
      if (c.outcome_status === 'recovered') entry.score += 1;
      else if (c.outcome_status === 'partial') entry.score += 0.5;
      treatmentStats.set(c.selected_treatment_id, entry);
    }

    const treatmentLeaderboard = Array.from(treatmentStats.entries())
      .map(([id, v]) => ({
        treatment_id: id,
        treatment_name: v.name,
        sample_size: v.total,
        success_rate: Math.round((v.score / v.total) * 100),
      }))
      .sort((a, b) => b.success_rate - a.success_rate);

    res.json({
      summary: {
        total_cases: allCases.length,
        validated_outcomes: resolvedCases.length,
        recovery_rate: recoveryRate,
        active_outbreaks: outbreaks.length,
        total_claims: claimsWithCountdown.length,
        urgent_72h_claims: urgentClaimsCount,
        submitted_claims: claimsWithCountdown.filter((c) => c.status !== 'draft').length,
      },
      outbreaks,
      treatment_leaderboard: treatmentLeaderboard,
      urgent_claims: claimsWithCountdown
        .filter((c) => c.status === 'draft')
        .sort((a, b) => a.hours_remaining - b.hours_remaining),
    });
  });

  return app;
}
