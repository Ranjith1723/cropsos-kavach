import type { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './auth.js';

function hoursAgoIso(hours: number): string {
  const d = new Date(Date.now() - hours * 60 * 60 * 1000);
  return d.toISOString();
}

function daysAgoSql(days: number): string {
  const d = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return d.toISOString().replace('T', ' ').slice(0, 19);
}

export function seedDatabase(db: DatabaseSync): void {
  const existing = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (existing.count > 0) return;

  const resUser = db
    .prepare(
      `INSERT INTO users (name, email, password_hash, role, district, village, is_demo)
       VALUES (?, ?, ?, ?, ?, ?, 1)`
    )
    .run(
      'Ramesh Naidu (Sample)',
      'demo@cropsos.in',
      hashPassword('demo1234'),
      'volunteer',
      'Guntur',
      'Tadikonda'
    );
  const userId = Number(resUser.lastInsertRowid);

  // Seed Illustrative Demo KVK Experts (clearly marked is_demo = 1)
  const insertExpert = db.prepare(`
    INSERT INTO experts (name, designation, organization, district, specialty_crops, phone, available, is_demo)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)
  `);
  const experts = [
    ['Demo Agronomist — Paddy & Chilli', 'Plant Pathologist (Sample)', 'KVK Reference Directory (Demo)', 'Guntur', 'Paddy, Chilli, Cotton', 'Sample Directory Entry', 1],
    ['Demo Agronomist — Horticulture', 'Crop Protection (Sample)', 'KVK Reference Directory (Demo)', 'Nashik', 'Tomato, Onion, Grapes', 'Sample Directory Entry', 1],
    ['Demo Agronomist — Delta Crops', 'Agronomy Specialist (Sample)', 'KVK Reference Directory (Demo)', 'Thanjavur', 'Paddy, Sugarcane, Banana', 'Sample Directory Entry', 1],
    ['Demo Agronomist — North India', 'Soil & Pest Advisor (Sample)', 'KVK Reference Directory (Demo)', 'Ludhiana', 'Wheat, Paddy, Maize', 'Sample Directory Entry', 1],
  ];
  for (const e of experts) {
    insertExpert.run(...e);
  }

  // Seed Illustrative Demo CropSOS Cases (is_demo = 1)
  const insertCase = db.prepare(`
    INSERT INTO crop_cases (
      case_code, user_id, farmer_name, district, village, pincode, crop_name, growth_stage,
      weather_condition, symptoms_json, description, photo_data,
      predicted_problem_id, predicted_problem_name, confidence_score,
      selected_treatment_id, selected_treatment_name, outcome_status, outcome_notes, is_demo, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);

  const cases = [
    [
      'DEMO-2026-0001', userId, 'Demo Farmer A', 'Guntur', 'Tadikonda', '522236', 'Paddy', 'Flowering',
      'cyclone_rain', JSON.stringify(['yellow_leaf_tips', 'water_soaked_lesions']),
      'Illustrative sample: Yellowing leaf margins after cyclone rain.',
      '', 'bacterial_leaf_blight', 'Bacterial Leaf Blight', 90,
      'copper_streptocycline', 'Copper Oxychloride + Streptocycline Spray', 'recovered',
      'Demo outcome: drained field + sprayed within 48h.', daysAgoSql(6),
    ],
    [
      'DEMO-2026-0002', userId, 'Demo Farmer B', 'Guntur', 'Tadikonda', '522236', 'Paddy', 'Flowering',
      'cyclone_rain', JSON.stringify(['yellow_leaf_tips', 'wilting']),
      'Illustrative sample: Leaves drying from tip downwards.',
      '', 'bacterial_leaf_blight', 'Bacterial Leaf Blight', 86,
      'copper_streptocycline', 'Copper Oxychloride + Streptocycline Spray', 'recovered',
      'Demo outcome: improved after 7 days.', daysAgoSql(4),
    ],
    [
      'DEMO-2026-0003', userId, 'Demo Farmer C', 'Guntur', 'Mangalagiri', '522503', 'Paddy', 'Tillering',
      'humid', JSON.stringify(['yellow_leaf_tips', 'diamond_spots']),
      'Illustrative sample: Used bio-control without drainage.',
      '', 'bacterial_leaf_blight', 'Bacterial Leaf Blight', 82,
      'neem_pseudomonas', 'Pseudomonas fluorescens + Field Drainage', 'partial',
      'Demo outcome: slowed spread, needed drainage.', daysAgoSql(3),
    ],
    [
      'DEMO-2026-0004', userId, 'Demo Farmer D', 'Nashik', 'Niphad', '422303', 'Tomato', 'Fruiting',
      'heavy_rain', JSON.stringify(['dark_water_spots', 'white_mold_underside']),
      'Illustrative sample: Dark patches on leaves after unseasonal rain.',
      '', 'late_blight', 'Late Blight (Phytophthora)', 91,
      'mancozeb_cymoxanil', 'Cymoxanil + Mancozeb Preventive Spray', 'recovered',
      'Demo outcome: fruit loss contained.', daysAgoSql(16),
    ],
    [
      'DEMO-2026-0005', userId, 'Demo Farmer E', 'Guntur', 'Tenali', '522201', 'Chilli', 'Vegetative',
      'humid', JSON.stringify(['curled_leaves', 'stunted_growth']),
      'Illustrative sample: Upward leaf curling.',
      '', 'chilli_leaf_curl', 'Chilli Leaf Curl (Thrips/Mites Vector)', 85,
      'neem_soap_spray', 'Neem Oil (1500 ppm) + Yellow Sticky Traps', 'pending',
      '', daysAgoSql(1),
    ],
  ];

  for (const c of cases) {
    insertCase.run(...c);
  }

  // Seed Illustrative Demo PMFBY Claims (is_demo = 1)
  const insertClaim = db.prepare(`
    INSERT INTO pmfby_claims (
      user_id, farmer_name, district, village, pincode, crop_name,
      calamity_type, calamity_timestamp, survey_number, policy_number,
      affected_acres, estimated_loss_pct, before_photo, after_photo,
      notes, status, submitted_at, is_demo, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);

  const claims = [
    [
      userId, 'Demo Farmer A', 'Guntur', 'Tadikonda', '522236', 'Paddy',
      'cyclone', hoursAgoIso(62), 'DEMO-SY-142', 'DEMO-PMFBY-88412',
      3.5, 65, '', '', 'Illustrative demo claim: standing paddy lodged.',
      'draft', null, daysAgoSql(2),
    ],
    [
      userId, 'Demo Farmer F', 'Guntur', 'Pedakakani', '522509', 'Cotton',
      'heavy_rain', hoursAgoIso(44), 'DEMO-SY-89', 'DEMO-PMFBY-88509',
      2.0, 55, '', '', 'Illustrative demo claim: cotton bolls soaked.',
      'draft', null, daysAgoSql(1),
    ],
    [
      userId, 'Demo Farmer D', 'Nashik', 'Niphad', '422303', 'Tomato',
      'hailstorm', hoursAgoIso(28), 'DEMO-GAT-314', 'DEMO-PMFBY-44102',
      1.5, 75, '', '', 'Illustrative demo claim: hailstorm fruit bruising.',
      'submitted', hoursAgoIso(10), daysAgoSql(1),
    ],
  ];

  for (const cl of claims) {
    insertClaim.run(...cl);
  }

  const sample = db.prepare('SELECT id FROM crop_cases WHERE case_code=?').get('DEMO-2026-0004')!;
  for (const [day, note] of [[3, 'Removed damaged fruit and checked the beds.'], [7, 'New growth visible. No fresh lesions reported.'], [14, 'Healthy new leaves. Fruit loss contained.']] as const) {
    db.prepare(`INSERT INTO case_followups (case_id,user_id,followup_day,condition_status,observations,created_at,treatment,recorded_by)
      VALUES (?,?,?,?,?,?,?,?)`).run(sample.id,userId,day,day===14?'recovered':'improved',note,daysAgoSql(16-day),'Drainage and field sanitation','volunteer');
  }
  db.prepare("UPDATE crop_cases SET expert_verified=1,review_status='reviewed',expert_notes='Sample review: monitor new growth and record any fresh lesions.' WHERE id=?").run(sample.id);
  db.prepare("UPDATE crop_cases SET review_status='reviewed' WHERE expert_verified=1").run();
  db.exec("UPDATE experts SET phone='' WHERE is_demo=1");
}
