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
      `INSERT INTO users (name, email, password_hash, role, district, village)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(
      'Ramesh Naidu (Gram Sahayak)',
      'demo@cropsos.in',
      hashPassword('demo1234'),
      'volunteer',
      'Guntur',
      'Tadikonda'
    );
  const userId = Number(resUser.lastInsertRowid);

  // Seed Nearby KVK & Agricultural Experts
  const insertExpert = db.prepare(`
    INSERT INTO experts (name, designation, organization, district, specialty_crops, phone, available)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const experts = [
    ['Dr. K. Venkata Rao', 'Senior Plant Pathologist', 'KVK Lam Farm, Guntur', 'Guntur', 'Paddy, Chilli, Cotton', '+91-98480-11223', 1],
    ['Dr. S. Deshmukh', 'Crop Protection Scientist', 'KVK Nashik', 'Nashik', 'Tomato, Onion, Grapes', '+91-94220-44556', 1],
    ['Dr. M. Selvam', 'Agronomy Specialist', 'TNAU KVK Thanjavur', 'Thanjavur', 'Paddy, Sugarcane, Banana', '+91-94431-77889', 1],
    ['Dr. Harpreet Singh', 'Soil & Pest Advisor', 'PAU KVK Ludhiana', 'Ludhiana', 'Wheat, Paddy, Maize', '+91-98150-33445', 1],
  ];
  for (const e of experts) {
    insertExpert.run(...e);
  }

  // Seed CropSOS Cases (including local validated outcomes!)
  const insertCase = db.prepare(`
    INSERT INTO crop_cases (
      user_id, farmer_name, district, village, pincode, crop_name, growth_stage,
      weather_condition, symptoms_json, description, photo_data,
      predicted_problem_id, predicted_problem_name, confidence_score,
      selected_treatment_id, selected_treatment_name, outcome_status, outcome_notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const cases = [
    [
      userId, 'Subba Rao', 'Guntur', 'Tadikonda', '522236', 'Paddy', 'Flowering',
      'cyclone_rain', JSON.stringify(['yellow_leaf_tips', 'water_soaked_lesions']),
      'Yellowing leaf margins after 2 days of cyclone rain and standing water.',
      '', 'bacterial_leaf_blight', 'Bacterial Leaf Blight', 92,
      'copper_streptocycline', 'Copper Oxychloride + Streptocycline Spray', 'recovered',
      'Drained field + sprayed within 48h; new leaves healthy.', daysAgoSql(6),
    ],
    [
      userId, 'Lakshmi Devi', 'Guntur', 'Tadikonda', '522236', 'Paddy', 'Flowering',
      'cyclone_rain', JSON.stringify(['yellow_leaf_tips', 'wilting']),
      'Leaves drying from tip downwards after heavy rain.',
      '', 'bacterial_leaf_blight', 'Bacterial Leaf Blight', 88,
      'copper_streptocycline', 'Copper Oxychloride + Streptocycline Spray', 'recovered',
      'Recovered well in 7 days.', daysAgoSql(4),
    ],
    [
      userId, 'Venkatesh P', 'Guntur', 'Mangalagiri', '522503', 'Paddy', 'Tillering',
      'humid', JSON.stringify(['yellow_leaf_tips', 'diamond_spots']),
      'Used older fungicide without draining water.',
      '', 'bacterial_leaf_blight', 'Bacterial Leaf Blight', 84,
      'neem_pseudomonas', 'Pseudomonas fluorescens + Field Drainage', 'partial',
      'Slowed spread, needed drainage.', daysAgoSql(3),
    ],
    [
      userId, 'Suresh Patil', 'Nashik', 'Niphad', '422303', 'Tomato', 'Fruiting',
      'heavy_rain', JSON.stringify(['dark_water_spots', 'white_mold_underside']),
      'Dark brown patches on leaves and rotting fruits after unseasonal rain.',
      '', 'late_blight', 'Late Blight (Phytophthora)', 94,
      'mancozeb_cymoxanil', 'Cymoxanil + Mancozeb Preventive Spray', 'recovered',
      'Saved 80% of fruiting plants.', daysAgoSql(5),
    ],
    [
      userId, 'Raju Yadav', 'Guntur', 'Tenali', '522201', 'Chilli', 'Vegetative',
      'humid', JSON.stringify(['curled_leaves', 'stunted_growth']),
      'Upward leaf curling and mites observed.',
      '', 'chilli_leaf_curl', 'Chilli Leaf Curl (Thrips/Mites Vector)', 89,
      'neem_soap_spray', 'Neem Oil (1500 ppm) + Yellow Sticky Traps', 'pending',
      '', daysAgoSql(1),
    ],
  ];

  for (const c of cases) {
    insertCase.run(...c);
  }

  // Seed PMFBY 72-Hour Storm-Damage Claims
  const insertClaim = db.prepare(`
    INSERT INTO pmfby_claims (
      user_id, farmer_name, district, village, pincode, crop_name,
      calamity_type, calamity_timestamp, survey_number, policy_number,
      affected_acres, estimated_loss_pct, before_photo, after_photo,
      notes, status, submitted_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const claims = [
    [
      userId, 'Subba Rao', 'Guntur', 'Tadikonda', '522236', 'Paddy',
      'cyclone', hoursAgoIso(62), 'SY-142/2A', 'PMFBY-AP-2026-88412',
      3.5, 65, '', '', 'Standing paddy lodged and submerged after cyclone winds.',
      'draft', null, daysAgoSql(2),
    ],
    [
      userId, 'Anitha Kumari', 'Guntur', 'Pedakakani', '522509', 'Cotton',
      'heavy_rain', hoursAgoIso(44), 'SY-89/1B', 'PMFBY-AP-2026-88509',
      2.0, 55, '', '', 'Opened cotton bolls soaked and damaged by heavy unseasonal rain.',
      'draft', null, daysAgoSql(1),
    ],
    [
      userId, 'Suresh Patil', 'Nashik', 'Niphad', '422303', 'Tomato',
      'hailstorm', hoursAgoIso(28), 'GAT-314', 'PMFBY-MH-2026-44102',
      1.5, 75, '', '', 'Hailstorm bruised fruits and snapped stakes.',
      'submitted', hoursAgoIso(10), daysAgoSql(1),
    ],
  ];

  for (const cl of claims) {
    insertClaim.run(...cl);
  }
}
