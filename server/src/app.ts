import { normalizeImages } from './images.js';
import { createDatabase } from './db.js';
import { seedDatabase } from './seed.js';
import { randomUUID } from 'node:crypto';
import express from 'express';
import cors from 'cors';
import type { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import {
  createRateLimiter,
  hashPassword,
  requireAuth as authenticate,
  signToken,
  toPublicUser,
  verifyPassword,
  verifyToken,
  type AuthedRequest,
} from './auth.js';
import {
  computeClaimCountdowns,
  detectOutbreaks,
  diagnoseCropProblem,
  getStormSurvivalAdvice,
} from './analytics/engine.js';
import type { AuditLog, CaseFollowup, CropCase, Expert, PmfbyClaim, User } from './types.js';

interface RawCropCaseRow extends Omit<CropCase, 'symptoms' | 'photos'> {
  symptoms_json: string;
  photos_json?: string;
}

function parseCaseRow(row: RawCropCaseRow): CropCase {
  let symptoms: string[] = [];
  let photos: string[] = [];
  try {
    symptoms = JSON.parse(row.symptoms_json);
  } catch {
    symptoms = [];
  }
  try {
    photos = row.photos_json ? JSON.parse(row.photos_json) : [];
  } catch {
    photos = [];
  }
  if (photos.length === 0 && row.photo_data) {
    photos = [row.photo_data];
  }
  const { symptoms_json: _ignore, photos_json: _ignorePhotos, ...rest } = row;
  return {
    ...rest,
    case_code: rest.case_code || `CSOS-${String(rest.id).padStart(4, '0')}`,
    symptoms,
    photos,
  };
}

function writeAuditLog(
  db: DatabaseSync,
  actorUserId: number,
  actorRole: string,
  action: string,
  entityType: string,
  entityId: number,
  details: string,
): void {
  db.prepare(
    `INSERT INTO audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, details)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(actorUserId, actorRole, action, entityType, entityId, details);
}

const registerSchema = z.object({
  application: z.string().trim().max(480).default(''),
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(6).max(128),
  role: z.enum(['farmer', 'volunteer']).default('farmer'),
  district: z.string().min(2).max(60).default('Guntur'),
  village: z.string().min(2).max(60).default('Tadikonda'),
  preferred_language: z.enum(['te', 'en', 'hi']).default('te'),
  consent_given: z.literal(true),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const preferencesSchema = z.object({
  preferred_language: z.enum(['te', 'en', 'hi']).optional(),
  consent_given: z.boolean().optional(),
});

const diagnoseSchema = z.object({
  crop_name: z.string().min(1),
  district: z.string().min(1).default('Guntur'),
  weather_condition: z.string().default('heavy_rain'),
  symptoms: z.array(z.string()).default([]),
  description: z.string().default(''),
  photo_data: z.string().default(''),
  is_spreading: z.boolean().optional(),
  affected_area_acres: z.number().min(0.1).max(500).optional(),
});

const createCaseSchema = z.object({
  request_id: z.string().uuid().optional(),
  consent_given: z.literal(true).optional(),
  farmer_name: z.string().min(1).max(80),
  contact_phone: z.string().max(20).default(''),
  district: z.string().min(1).max(60),
  village: z.string().min(1).max(60),
  pincode: z.string().min(4).max(10),
  soil_type: z
    .enum(['black_cotton', 'alluvial', 'red_loamy', 'coastal_saline', 'sandy_loam'])
    .default('alluvial'),
  crop_name: z.string().min(1).max(60),
  crop_variety: z.string().max(60).default(''),
  growth_stage: z.string().min(1).max(60),
  weather_condition: z.string().min(1).max(40),
  symptom_onset_date: z.string().max(20).default(''),
  affected_area_acres: z.number().min(0.1).max(500).default(1.0),
  is_spreading: z.boolean().default(false),
  symptoms: z.array(z.string()).default([]),
  description: z.string().max(1000).default(''),
  photo_data: z.string().max(4_000_000).default(''),
  photos: z.array(z.string().max(4_000_000)).max(5).default([]),
  selected_treatment_id: z.string().default(''),
  selected_treatment_name: z.string().default(''),
});

const emergencyReportSchema = createCaseSchema.extend({
  contact_phone: z.string().min(6).max(20),
  consent_given: z.literal(true),
});

const outcomeSchema = z.object({
  outcome_status: z.enum(['recovered', 'partial', 'failed']),
  outcome_notes: z.string().max(500).default(''),
});

const followupSchema = z.object({
  treatment: z.string().max(300).default(''),
  followup_day: z.number().int().min(1).max(90),
  condition_status: z.enum(['improved', 'same', 'worsened', 'recovered']),
  observations: z.string().max(500).default(''),
  photo_data: z.string().max(4_000_000).default(''),
});

const escalateSchema = z.object({
  expert_id: z.number().int().positive(),
});

const expertReviewSchema = z.object({
  review_status: z.enum(['reviewed', 'needs_information', 'follow_up', 'closed']).default('reviewed'),
  next_visit: z.union([z.literal(''), z.string().date()]).default(''),
  corrected_problem: z.string().min(2).max(120),
  expert_notes: z.string().min(3).max(1000),
});

const stormAdviceSchema = z.object({
  crop_name: z.string().min(1),
  growth_stage: z.string().min(1),
  calamity_type: z.enum(['cyclone', 'heavy_rain', 'hailstorm', 'waterlogging']),
  soil_type: z
    .enum(['black_cotton', 'alluvial', 'red_loamy', 'coastal_saline', 'sandy_loam'])
    .default('alluvial'),
});

const createClaimSchema = z.object({
  report_category: z.enum(['unknown', 'localized', 'post_harvest']).default('unknown'),
  farmer_name: z.string().min(1).max(80),
  district: z.string().min(1).max(60),
  village: z.string().min(1).max(60),
  pincode: z.string().min(4).max(10),
  crop_name: z.string().min(1).max(60),
  calamity_type: z.enum(['cyclone', 'heavy_rain', 'hailstorm', 'waterlogging']),
  calamity_timestamp: z
    .string()
    .datetime({ offset: true })
    .refine((v) => Date.parse(v) <= Date.now() + 60000),
  survey_number: z.string().min(1).max(40),
  policy_number: z.string().max(60).default(''),
  affected_acres: z.number().min(0.1).max(500),
  estimated_loss_pct: z.number().int().min(1).max(100),
  before_photo: z.string().max(4_000_000).default(''),
  after_photo: z.string().max(4_000_000).default(''),
  notes: z.string().max(1000).default(''),
});

function insertCaseRecord(
  db: DatabaseSync,
  userId: number,
  isDemoFlag: number,
  d: z.infer<typeof createCaseSchema>,
  actorRole: string,
) {
  const allRows = db
    .prepare('SELECT * FROM crop_cases WHERE is_demo = ?')
    .all(isDemoFlag) as unknown as RawCropCaseRow[];
  const historicalCases = isDemoFlag ? allRows.map(parseCaseRow) : [];
  const primaryPhoto = d.photos[0] || d.photo_data || '';
  const photoList = d.photos.length > 0 ? d.photos : primaryPhoto ? [primaryPhoto] : [];

  const diagnoses = diagnoseCropProblem(
    {
      crop_name: d.crop_name,
      district: d.district,
      weather_condition: d.weather_condition,
      symptoms: d.symptoms,
      description: d.description,
      photo_data: primaryPhoto,
      is_spreading: d.is_spreading,
      affected_area_acres: d.affected_area_acres,
    },
    historicalCases,
  );

  const top = diagnoses[0];
  const chosenTreatment = top.treatments.find((t) => t.id === d.selected_treatment_id);

  const result = db
    .prepare(
      `INSERT INTO crop_cases (
        user_id, farmer_name, contact_phone, district, village, pincode, soil_type, crop_name, crop_variety,
        growth_stage, weather_condition, symptom_onset_date, affected_area_acres, is_spreading,
        symptoms_json, description, photo_data, photos_json,
        predicted_problem_id, predicted_problem_name, confidence_score, severity_level, severity_reason,
        selected_treatment_id, selected_treatment_name, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      userId,
      d.farmer_name,
      d.contact_phone,
      d.district,
      d.village,
      d.pincode,
      d.soil_type,
      d.crop_name,
      d.crop_variety,
      d.growth_stage,
      d.weather_condition,
      d.symptom_onset_date,
      d.affected_area_acres,
      d.is_spreading ? 1 : 0,
      JSON.stringify(d.symptoms),
      d.description,
      primaryPhoto,
      JSON.stringify(photoList),
      top.problem_id,
      top.problem_name,
      top.confidence_score,
      top.severity,
      top.severity_reason,
      chosenTreatment?.id || '',
      chosenTreatment?.name || '',
      isDemoFlag,
    );

  const insertedId = Number(result.lastInsertRowid);
  const prefix = isDemoFlag ? 'DEMO' : 'CSOS';
  const caseCode = `${prefix}-${new Date().getFullYear()}-${isDemoFlag ? String(insertedId).padStart(4, '0') : randomUUID().slice(0, 13).toUpperCase()}`;
  db.prepare('UPDATE crop_cases SET case_code = ?,request_id=? WHERE id = ?').run(
    caseCode,
    d.request_id ?? null,
    insertedId,
  );

  writeAuditLog(
    db,
    userId,
    actorRole,
    'CASE_CREATED',
    'crop_case',
    insertedId,
    `Created ${caseCode} for ${d.crop_name} (${top.problem_name})`,
  );

  const created = db
    .prepare('SELECT * FROM crop_cases WHERE id = ?')
    .get(insertedId) as unknown as RawCropCaseRow;
  return { crop_case: parseCaseRow(created), diagnosis: top };
}

export function createApp(db: DatabaseSync) {
  const app = express();
  app.use(cors({ origin: false }));
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use(express.json({ limit: '10mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use('/api', createRateLimiter(240, 60_000));

  // Each visitor gets an independent database. No demo request falls through to live routes.
  app.use('/api/auth/login', createRateLimiter(30, 60000));
  app.use('/api/emergency/track', createRateLimiter(30, 60000));
  app.use('/api', normalizeImages);
  const live = workspaceRoutes(db);
  const sessions = new Map<
    string,
    { db: DatabaseSync; routes: ReturnType<typeof workspaceRoutes>; until: number }
  >();
  function discard(token: string) {
    sessions.get(token)?.db.close();
    sessions.delete(token);
  }
  setInterval(() => {
    for (const [token, session] of sessions) if (session.until <= Date.now()) discard(token);
  }, 60_000).unref();

  app.post('/api/auth/demo', createRateLimiter(20, 60_000), (req, res) => {
    const previous = req.headers.authorization?.slice(7);
    if (previous && sessions.has(previous)) discard(previous);
    if (sessions.size >= 40) {
      res.status(503).json({ error: 'Demo is busy. Please try again later.' });
      return;
    }
    const sandbox = createDatabase(':memory:');
    sandbox.exec('PRAGMA max_page_count = 1536');
    seedDatabase(sandbox);
    const user = sandbox.prepare('SELECT * FROM users WHERE is_demo = 1').get() as unknown as User;
    const token = signToken(user.id, user.role, true);
    sessions.set(token, { db: sandbox, routes: workspaceRoutes(sandbox), until: Date.now() + 1800000 });
    res.json({ token, user: toPublicUser(user) });
  });

  app.use((req, res, next) => {
    const token = req.headers.authorization?.slice(7);
    if (token && !verifyToken(token)) {
      res.status(401).json({ error: 'Session expired. Sign in again.' });
      return;
    }
    if (!token || !verifyToken(token)?.isDemo) return live(req, res, next);
    const session = sessions.get(token);
    if (!session || session.until <= Date.now()) {
      res.status(401).json({ error: 'Demo expired. Please start a new demo.' });
      return;
    }
    if (/^\/api\/(?:emergency|auth\/(?:login|register))/i.test(req.path)) {
      res.status(403).json({ error: 'Exit demo before using live services.' });
      return;
    }
    session.until = Date.now() + 1800000;
    session.routes(req, res, next);
  });
  return app;
}

function workspaceRoutes(db: DatabaseSync) {
  const app = express.Router();
  const requireAuth: typeof authenticate = (req, res, next) =>
    authenticate(req, res, () => {
      const account = db.prepare('SELECT role, is_demo, approved FROM users WHERE id = ?').get(req.userId!);
      if (!account || account.role !== req.userRole || account.is_demo !== Number(req.isDemo)) {
        res.status(401).json({ error: 'Session changed. Please sign in again.' });
        return;
      }
      if (!req.isDemo && ['expert', 'admin'].includes(req.userRole!) && !account.approved) {
        res.status(403).json({ error: 'Staff verification required.' });
        return;
      }
      next();
    });

  function canView(req: AuthedRequest, row: RawCropCaseRow) {
    if (Number(req.isDemo) !== row.is_demo) return false;
    if (req.isDemo || row.user_id === req.userId) return true;
    if (req.userRole === 'expert')
      return Boolean(
        db
          .prepare('SELECT id FROM experts WHERE id=? AND account_id=? AND is_demo=0')
          .get(row.escalated_expert_id, req.userId!),
      );
    if (req.userRole !== 'volunteer' && req.userRole !== 'admin') return false;
    return Boolean(
      db
        .prepare(
          `SELECT 1 FROM assignments a
      JOIN users u ON u.id=a.user_id AND u.approved=1 AND u.organisation=a.organisation
      JOIN users owner ON owner.id=? AND owner.organisation=a.organisation
      WHERE a.user_id=? AND a.district=? AND a.village=? AND a.organisation<>''`,
        )
        .get(row.user_id, req.userId!, row.district, row.village),
    );
  }

  app.use('/api/cases/:id/:operation', requireAuth, (req: AuthedRequest, res, next) => {
    const row = db
      .prepare('SELECT * FROM crop_cases WHERE id = ?')
      .get(Number(req.params.id)) as unknown as RawCropCaseRow;
    if (!row || !canView(req, row)) {
      res.status(404).json({ error: 'Case not found' });
      return;
    }
    if (
      String(req.params.operation).toLowerCase() === 'expert-review' &&
      !req.isDemo &&
      (req.userRole !== 'expert' ||
        !db
          .prepare('SELECT 1 FROM experts WHERE id=? AND account_id=?')
          .get(row.escalated_expert_id, req.userId!))
    ) {
      res.status(403).json({ error: 'Verified expert required' });
      return;
    }
    next();
  });
  app.get('/api/health', (_req, res) => {
    db.prepare('SELECT 1 FROM users LIMIT 1').get();
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // --- Auth ---
  app.post('/api/auth/register', (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }
    const { name, email, password, role, district, village, preferred_language, consent_given } = parsed.data;
    if (email.toLowerCase() === 'demo@cropsos.in' || email.toLowerCase().endsWith('@guest.cropsos.in')) {
      res.status(400).json({ error: 'Reserved address' });
      return;
    }
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
    if (existing) {
      res.status(409).json({ error: 'Email already registered' });
      return;
    }
    const result = db
      .prepare(
        `INSERT INTO users (name, email, password_hash, role, district, village, preferred_language, consent_given, is_demo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      )
      .run(
        name,
        email.toLowerCase(),
        hashPassword(password),
        role,
        district,
        village,
        preferred_language,
        consent_given ? 1 : 0,
      );

    db.prepare('UPDATE users SET application=? WHERE id=?').run(
      parsed.data.application,
      result.lastInsertRowid,
    );
    const user = db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(Number(result.lastInsertRowid)) as unknown as User;
    res.status(201).json({ token: signToken(user.id, user.role, false), user: toPublicUser(user) });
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
    if (!user || user.is_demo || !verifyPassword(parsed.data.password, user.password_hash)) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }
    if (
      ['expert', 'admin'].includes(user.role) &&
      !db.prepare('SELECT id FROM users WHERE id=? AND approved=1').get(user.id)
    ) {
      res.status(403).json({ error: 'Staff verification required.' });
      return;
    }
    res.json({
      token: signToken(user.id, user.role, Boolean(user.is_demo)),
      user: toPublicUser(user),
    });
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

  app.patch('/api/auth/preferences', requireAuth, (req: AuthedRequest, res) => {
    const parsed = preferencesSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed' });
      return;
    }
    const current = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId!) as unknown as User;
    const nextLang = parsed.data.preferred_language ?? current.preferred_language;
    const nextConsent =
      parsed.data.consent_given !== undefined ? (parsed.data.consent_given ? 1 : 0) : current.consent_given;
    db.prepare('UPDATE users SET preferred_language = ?, consent_given = ? WHERE id = ?').run(
      nextLang,
      nextConsent,
      req.userId!,
    );
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId!) as unknown as User;
    res.json({ user: toPublicUser(updated) });
  });

  // --- Guest Emergency Reporting (No Forced Account Creation) ---
  app.post('/api/emergency/diagnose', (req, res) => {
    const parsed = diagnoseSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }
    const diagnoses = diagnoseCropProblem(parsed.data, []);
    res.json({ diagnoses });
  });

  app.post('/api/emergency/report', (req, res) => {
    const parsed = emergencyReportSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }
    const d = parsed.data;
    if (d.request_id && db.prepare('SELECT 1 FROM crop_cases WHERE request_id=?').get(d.request_id)) {
      res.status(409).json({ error: 'This report was already received. Check your saved case ID.' });
      return;
    }
    const guestEmail = `emergency_${randomUUID()}@guest.cropsos.in`;
    let guestUser = db.prepare('SELECT * FROM users WHERE email = ?').get(guestEmail) as unknown as
      | User
      | undefined;
    if (!guestUser) {
      const uRes = db
        .prepare(
          `INSERT INTO users (name, email, password_hash, role, district, village, preferred_language, consent_given, is_demo)
           VALUES (?, ?, ?, 'farmer', ?, ?, 'te', 1, 0)`,
        )
        .run(d.farmer_name, guestEmail, hashPassword(randomUUID()), d.district, d.village);
      guestUser = db
        .prepare('SELECT * FROM users WHERE id = ?')
        .get(Number(uRes.lastInsertRowid)) as unknown as User;
    }

    const created = insertCaseRecord(db, guestUser.id, 0, d, 'farmer');
    const trackingToken = signToken(guestUser.id, 'farmer', false);
    res.status(201).json({
      ...created,
      tracking_token: trackingToken,
      user: toPublicUser(guestUser),
    });
  });

  app.get('/api/emergency/track', (req, res) => {
    const caseCode = typeof req.query.case_code === 'string' ? req.query.case_code.trim() : '';
    const phone = typeof req.query.phone === 'string' ? req.query.phone.trim() : '';
    if (!caseCode || !phone) {
      res.status(400).json({ error: 'case_code and phone are required' });
      return;
    }
    const row = db
      .prepare(
        'SELECT * FROM crop_cases WHERE UPPER(case_code) = UPPER(?) AND contact_phone = ? AND is_demo = 0',
      )
      .get(caseCode, phone) as unknown as RawCropCaseRow | undefined;
    if (!row) {
      res.status(404).json({ error: 'No matching emergency report found' });
      return;
    }
    const {
      case_code,
      crop_name,
      predicted_problem_name,
      expert_corrected_problem,
      severity_level,
      expert_verified,
      expert_notes,
    } = row;
    res.json({
      crop_case: {
        case_code,
        crop_name,
        predicted_problem_name,
        expert_corrected_problem,
        severity_level,
        expert_verified,
        expert_notes,
      },
    });
  });

  // --- CropSOS Authenticated Diagnosis & Cases (Demo & Real Data Strictly Isolated) ---
  app.post('/api/cases/diagnose', requireAuth, (req: AuthedRequest, res) => {
    const parsed = diagnoseSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }
    const isDemoFlag = req.isDemo ? 1 : 0;
    const allRows = db
      .prepare('SELECT * FROM crop_cases WHERE is_demo = ?')
      .all(isDemoFlag) as unknown as RawCropCaseRow[];
    const diagnoses = diagnoseCropProblem(
      parsed.data,
      allRows.filter((row) => row.is_demo === 1).map(parseCaseRow),
    );
    res.json({ diagnoses });
  });

  app.get('/api/cases', requireAuth, (req: AuthedRequest, res) => {
    const isDemoFlag = req.isDemo ? 1 : 0;
    const rows =
      req.userRole !== 'farmer' || req.isDemo
        ? (db
            .prepare('SELECT * FROM crop_cases WHERE is_demo = ? ORDER BY id DESC')
            .all(isDemoFlag) as unknown as RawCropCaseRow[])
        : (db
            .prepare('SELECT * FROM crop_cases WHERE is_demo = 0 AND user_id = ? ORDER BY id DESC')
            .all(req.userId!) as unknown as RawCropCaseRow[]);
    res.json({ cases: rows.filter((row) => canView(req, row)).map(parseCaseRow) });
  });

  app.post('/api/cases', requireAuth, (req: AuthedRequest, res) => {
    const parsed = createCaseSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }
    const isDemoFlag = req.isDemo ? 1 : 0;
    if (!req.isDemo && !parsed.data.consent_given) {
      res.status(400).json({ error: 'Farmer consent required.' });
      return;
    }
    if (parsed.data.request_id) {
      const prior = db
        .prepare('SELECT * FROM crop_cases WHERE user_id=? AND request_id=?')
        .get(req.userId!, parsed.data.request_id) as unknown as RawCropCaseRow;
      if (prior) {
        res.json({ crop_case: parseCaseRow(prior) });
        return;
      }
    }
    const created = insertCaseRecord(db, req.userId!, isDemoFlag, parsed.data, req.userRole || 'volunteer');
    res.status(201).json(created);
  });

  app.patch('/api/cases/:id/outcome', requireAuth, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const isDemoFlag = req.isDemo ? 1 : 0;
    const existing = db
      .prepare('SELECT * FROM crop_cases WHERE id = ? AND is_demo = ?')
      .get(id, isDemoFlag) as unknown as RawCropCaseRow | undefined;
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
      id,
    );
    writeAuditLog(
      db,
      req.userId!,
      req.userRole || 'volunteer',
      'OUTCOME_LOGGED',
      'crop_case',
      id,
      `Outcome set to ${parsed.data.outcome_status}`,
    );
    const updated = db.prepare('SELECT * FROM crop_cases WHERE id = ?').get(id) as unknown as RawCropCaseRow;
    res.json({ crop_case: parseCaseRow(updated) });
  });

  app.patch('/api/cases/:id/escalate', requireAuth, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const isDemoFlag = req.isDemo ? 1 : 0;
    const parsed = escalateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid expert_id' });
      return;
    }
    if (!req.isDemo && req.userRole === 'expert') {
      res.status(403).json({ error: 'Only a case owner or coordinator can refer a case' });
      return;
    }
    const expert = db
      .prepare(
        `SELECT e.id FROM experts e JOIN crop_cases c ON c.id=?
      WHERE e.id=? AND e.is_demo=? AND e.available=1 AND (e.is_demo=1 OR
      (e.district=c.district COLLATE NOCASE AND EXISTS(SELECT 1 FROM users u WHERE u.id=e.account_id AND u.approved=1 AND u.role='expert')))`,
      )
      .get(id, parsed.data.expert_id, isDemoFlag);
    if (!expert) {
      res.status(404).json({ error: 'Expert not found' });
      return;
    }
    const resUpd = db
      .prepare('UPDATE crop_cases SET escalated_expert_id = ? WHERE id = ? AND is_demo = ?')
      .run(parsed.data.expert_id, id, isDemoFlag);
    if (resUpd.changes === 0) {
      res.status(404).json({ error: 'Case not found' });
      return;
    }
    writeAuditLog(
      db,
      req.userId!,
      req.userRole || 'volunteer',
      'CASE_ESCALATED',
      'crop_case',
      id,
      `Escalated to expert #${parsed.data.expert_id}`,
    );
    const updated = db.prepare('SELECT * FROM crop_cases WHERE id = ?').get(id) as unknown as RawCropCaseRow;
    res.json({ crop_case: parseCaseRow(updated) });
  });

  app.patch('/api/cases/:id/expert-review', requireAuth, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const isDemoFlag = req.isDemo ? 1 : 0;
    const parsed = expertReviewSchema.safeParse(req.body);
    if (parsed.success && parsed.data.review_status === 'follow_up' && !parsed.data.next_visit) {
      res.status(400).json({ error: 'Next visit required' });
      return;
    }
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }
    const resUpd = db
      .prepare(
        `UPDATE crop_cases
         SET review_status=?,next_visit=?,expert_verified = ?, expert_corrected_problem = ?, expert_notes = ?
         WHERE id = ? AND is_demo = ?`,
      )
      .run(
        parsed.data.review_status,
        parsed.data.next_visit,
        Number(parsed.data.review_status !== 'needs_information'),
        parsed.data.review_status === 'needs_information' ? '' : parsed.data.corrected_problem,
        parsed.data.expert_notes,
        id,
        isDemoFlag,
      );
    if (resUpd.changes === 0) {
      res.status(404).json({ error: 'Case not found' });
      return;
    }
    writeAuditLog(
      db,
      req.userId!,
      req.userRole || 'expert',
      'EXPERT_REVIEWED',
      'crop_case',
      id,
      `${parsed.data.review_status} / ${parsed.data.corrected_problem} / ${parsed.data.expert_notes} ${parsed.data.next_visit}`,
    );
    const updated = db.prepare('SELECT * FROM crop_cases WHERE id = ?').get(id) as unknown as RawCropCaseRow;
    res.json({ crop_case: parseCaseRow(updated) });
  });

  // --- Recovery Follow-Ups ---
  app.get('/api/cases/:id/history', requireAuth, (req: AuthedRequest, res) => {
    const events = db
      .prepare(
        "SELECT action,actor_role,created_at,details FROM audit_logs WHERE entity_type='crop_case' AND entity_id=? ORDER BY id DESC",
      )
      .all(Number(req.params.id));
    res.json({ events });
  });
  app.get('/api/cases/:id/followups', requireAuth, (req: AuthedRequest, res) => {
    const caseId = Number(req.params.id);
    const isDemoFlag = req.isDemo ? 1 : 0;
    const parent = db
      .prepare('SELECT id FROM crop_cases WHERE id = ? AND is_demo = ?')
      .get(caseId, isDemoFlag);
    if (!parent) {
      res.status(404).json({ error: 'Case not found' });
      return;
    }
    const followups = db
      .prepare('SELECT * FROM case_followups WHERE case_id = ? ORDER BY followup_day ASC, id ASC')
      .all(caseId) as unknown as CaseFollowup[];
    res.json({ followups });
  });

  app.post('/api/cases/:id/followups', requireAuth, (req: AuthedRequest, res) => {
    const caseId = Number(req.params.id);
    const isDemoFlag = req.isDemo ? 1 : 0;
    const existing = db
      .prepare('SELECT id FROM crop_cases WHERE id = ? AND is_demo = ?')
      .get(caseId, isDemoFlag);
    if (!existing) {
      res.status(404).json({ error: 'Case not found' });
      return;
    }
    const parsed = followupSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }
    const d = parsed.data;
    const result = db
      .prepare(
        `INSERT INTO case_followups (case_id, user_id, followup_day, condition_status, observations, photo_data)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(caseId, req.userId!, d.followup_day, d.condition_status, d.observations, d.photo_data);

    if (d.condition_status === 'recovered') {
      db.prepare(`UPDATE crop_cases SET outcome_status = 'recovered' WHERE id = ?`).run(caseId);
    }

    db.prepare('UPDATE case_followups SET treatment=?,recorded_by=? WHERE id=?').run(
      d.treatment,
      req.userRole!,
      result.lastInsertRowid,
    );
    if (d.condition_status === 'recovered')
      db.prepare("UPDATE crop_cases SET outcome_status='recovered' WHERE id=?").run(caseId);
    writeAuditLog(
      db,
      req.userId!,
      req.userRole!,
      'FOLLOW_UP',
      'crop_case',
      caseId,
      'Day ' + d.followup_day + ' / ' + d.condition_status + ' / ' + d.observations,
    );
    const created = db
      .prepare('SELECT * FROM case_followups WHERE id = ?')
      .get(Number(result.lastInsertRowid)) as unknown as CaseFollowup;
    res.status(201).json({ followup: created });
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
      parsed.data.soil_type,
    );
    res.json({ advice });
  });

  app.get('/api/claims', requireAuth, (req: AuthedRequest, res) => {
    const isDemoFlag = req.isDemo ? 1 : 0;
    const rows = db
      .prepare('SELECT * FROM pmfby_claims WHERE user_id = ? AND is_demo = ? ORDER BY id DESC')
      .all(req.userId!, isDemoFlag) as unknown as PmfbyClaim[];
    res.json({ claims: computeClaimCountdowns(rows) });
  });

  app.post('/api/claims', requireAuth, (req: AuthedRequest, res) => {
    const parsed = createClaimSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
      return;
    }
    const d = parsed.data;
    const isDemoFlag = req.isDemo ? 1 : 0;
    const result = db
      .prepare(
        `INSERT INTO pmfby_claims (
          user_id, farmer_name, district, village, pincode, crop_name,
          calamity_type, calamity_timestamp, survey_number, policy_number,
          affected_acres, estimated_loss_pct, before_photo, after_photo, notes, is_demo
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
        d.notes,
        isDemoFlag,
      );

    db.prepare('UPDATE pmfby_claims SET report_category=? WHERE id=?').run(
      d.report_category,
      result.lastInsertRowid,
    );
    writeAuditLog(
      db,
      req.userId!,
      req.userRole!,
      'CLAIM_CREATED',
      'pmfby_claim',
      Number(result.lastInsertRowid),
      d.report_category,
    );
    const created = db
      .prepare('SELECT * FROM pmfby_claims WHERE id = ?')
      .get(Number(result.lastInsertRowid)) as unknown as PmfbyClaim;
    res.status(201).json({ claim: computeClaimCountdowns([created])[0] });
  });

  app.post('/api/claims/:id/submit', requireAuth, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const isDemoFlag = req.isDemo ? 1 : 0;
    const existing = db
      .prepare('SELECT * FROM pmfby_claims WHERE id = ? AND user_id = ? AND is_demo = ?')
      .get(id, req.userId!, isDemoFlag) as unknown as PmfbyClaim | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Claim not found' });
      return;
    }
    const nowIso = new Date().toISOString();
    db.prepare(`UPDATE pmfby_claims SET status = 'submitted', submitted_at = ? WHERE id = ?`).run(nowIso, id);
    writeAuditLog(
      db,
      req.userId!,
      req.userRole || 'volunteer',
      'CLAIM_SUBMITTED',
      'pmfby_claim',
      id,
      `Marked PMFBY claim #${id} submitted`,
    );
    const updated = db.prepare('SELECT * FROM pmfby_claims WHERE id = ?').get(id) as unknown as PmfbyClaim;
    res.json({ claim: computeClaimCountdowns([updated])[0] });
  });

  app.delete('/api/claims/:id', requireAuth, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const isDemoFlag = req.isDemo ? 1 : 0;
    const result = db
      .prepare('DELETE FROM pmfby_claims WHERE id = ? AND user_id = ? AND is_demo = ?')
      .run(id, req.userId!, isDemoFlag);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Claim not found' });
      return;
    }
    res.status(204).send();
  });

  // --- Experts & Audit Logs ---
  app.get('/api/experts', requireAuth, (req: AuthedRequest, res) => {
    const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
    const experts = district
      ? (db
          .prepare('SELECT * FROM experts WHERE LOWER(district) = LOWER(?) AND is_demo = ?')
          .all(district, Number(req.isDemo)) as unknown as Expert[])
      : (db
          .prepare('SELECT * FROM experts WHERE is_demo = ?')
          .all(Number(req.isDemo)) as unknown as Expert[]);
    res.json({
      experts: experts.filter(
        (e) =>
          req.isDemo ||
          db
            .prepare(
              "SELECT 1 FROM users u JOIN experts e ON e.account_id=u.id WHERE e.id=? AND u.role='expert' AND u.approved=1",
            )
            .get(e.id),
      ),
    });
  });

  app.get('/api/audit-logs', requireAuth, (req: AuthedRequest, res) => {
    if (req.userRole !== 'admin' || req.isDemo) {
      res.status(403).json({ error: 'Administrator access required' });
      return;
    }
    const logs = db
      .prepare(
        'SELECT a.* FROM audit_logs a JOIN users u ON u.id = a.actor_user_id WHERE u.is_demo = 0 AND u.organisation <> ? AND u.organisation=(SELECT organisation FROM users WHERE id=?) ORDER BY a.id DESC LIMIT 50',
      )
      .all('', req.userId!) as unknown as AuditLog[];
    res.json({ logs });
  });

  // --- Unified Analytics Dashboard (Demo vs Real Strictly Isolated) ---
  app.get('/api/analytics/dashboard', requireAuth, (req: AuthedRequest, res) => {
    const isDemoFlag = req.isDemo ? 1 : 0;
    const allRows = db
      .prepare('SELECT * FROM crop_cases WHERE is_demo = ?')
      .all(isDemoFlag) as unknown as RawCropCaseRow[];

    const visibleCases = allRows.filter((row) => canView(req, row)).map(parseCaseRow);

    const claims = db
      .prepare('SELECT * FROM pmfby_claims WHERE user_id = ? AND is_demo = ?')
      .all(req.userId!, isDemoFlag) as unknown as PmfbyClaim[];

    const claimsWithCountdown = computeClaimCountdowns(claims);
    const urgentClaimsCount = claimsWithCountdown.filter(
      (c) => c.urgency_tier === 'critical' || c.urgency_tier === 'urgent',
    ).length;

    const outbreaks = detectOutbreaks(visibleCases);

    const resolvedCases = visibleCases.filter((c) => c.outcome_status !== 'pending');
    const pendingFollowups = visibleCases.filter((c) => c.outcome_status === 'pending').length;
    const needsExpertReview = visibleCases.filter((c) => c.expert_verified === 0).length;

    let recScore = 0;
    for (const c of resolvedCases) {
      if (c.outcome_status === 'recovered') recScore += 1;
    }
    const recoveryRate =
      resolvedCases.length >= 5 ? Math.round((recScore / resolvedCases.length) * 100) : null;

    const treatmentStats = new Map<
      string,
      { name: string; total: number; recovered: number; failed: number; pending: number; score: number }
    >();
    for (const c of visibleCases) {
      if (!c.selected_treatment_id) continue;
      const entry = treatmentStats.get(c.selected_treatment_id) ?? {
        name: c.selected_treatment_name,
        total: 0,
        recovered: 0,
        failed: 0,
        pending: 0,
        score: 0,
      };
      entry.total += 1;
      if (c.outcome_status === 'recovered') {
        entry.recovered += 1;
        entry.score += 1;
      } else if (c.outcome_status === 'partial') {
        // Partial improvement is recorded separately from full recovery.
      } else if (c.outcome_status === 'failed') {
        entry.failed += 1;
      } else {
        entry.pending += 1;
      }
      treatmentStats.set(c.selected_treatment_id, entry);
    }

    const treatmentLeaderboard = Array.from(treatmentStats.entries()).map(([id, v]) => {
      const resolvedCount = v.total - v.pending;
      return {
        treatment_id: id,
        treatment_name: v.name,
        recorded_cases: v.total,
        successful_outcomes: v.recovered,
        unsuccessful_outcomes: v.failed,
        missing_followups: v.pending,
        sample_size: resolvedCount,
        validation_status:
          resolvedCount >= 20
            ? 'validated_field_data'
            : resolvedCount >= 5
              ? 'preliminary_field_data'
              : 'insufficient_sample',
        success_rate: resolvedCount >= 5 ? Math.round((v.score / resolvedCount) * 100) : null,
      };
    });

    res.json({
      is_demo: Boolean(req.isDemo),
      summary: {
        total_cases: visibleCases.length,
        validated_outcomes: resolvedCases.length,
        pending_followups: pendingFollowups,
        needs_expert_review: needsExpertReview,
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
