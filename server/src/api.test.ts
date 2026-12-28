import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createDatabase } from './db.js';
import { seedDatabase } from './seed.js';
import { createApp } from './app.js';

describe('CropSOS Kavach REST API Integration', () => {
  it('enforces demo vs real data isolation, supports guest emergency reporting, expert review, and follow-ups', async () => {
    const db = createDatabase(':memory:');
    seedDatabase(db);
    const app = createApp(db);

    // 1. Guest Emergency Report (no account needed)
    const guestRes = await request(app).post('/api/emergency/report').send({
      farmer_name: 'Real Farmer Venkat',
      contact_phone: '9876543210',
      district: 'Guntur',
      village: 'Tadikonda',
      pincode: '522236',
      soil_type: 'black_cotton',
      crop_name: 'Paddy',
      growth_stage: 'Flowering',
      weather_condition: 'cyclone_rain',
      symptoms: ['yellow_leaf_tips', 'water_soaked_lesions'],
      consent_given: true,
    });
    expect(guestRes.status).toBe(201);
    const caseCode = guestRes.body.crop_case.case_code as string;
    const realCaseId = guestRes.body.crop_case.id as number;
    expect(guestRes.body.crop_case.is_demo).toBe(0);

    // Track guest report without login
    const trackRes = await request(app)
      .get(`/api/emergency/track?case_code=${encodeURIComponent(caseCode)}&phone=9876543210`);
    expect(trackRes.status).toBe(200);
    expect(trackRes.body.crop_case.case_code).toBe(caseCode);
    expect(trackRes.body.crop_case).not.toHaveProperty('farmer_name');

    // 2. Demo login CANNOT see real farmer's case!
    const demoLogin = await request(app).post('/api/auth/demo');
    expect(demoLogin.status).toBe(200);
    const demoToken = demoLogin.body.token as string;
    const demoCases = await request(app)
      .get('/api/cases')
      .set('Authorization', `Bearer ${demoToken}`);
    expect(demoCases.status).toBe(200);
    expect(demoCases.body.cases.some((c: { id: number }) => c.id === realCaseId)).toBe(false);

    const second = await request(app).post('/api/auth/demo').expect(200);
    const demoAuth = 'Bearer '+demoToken;
    const otherAuth = 'Bearer '+second.body.token;
    const path = '/api/cases/'+demoCases.body.cases[0].id+'/followups';
    const before = await request(app).get(path).set('Authorization', otherAuth).expect(200);
    await request(app).post(path).set('Authorization', demoAuth)
      .send({ followup_day: 3, condition_status: 'improved', observations: 'Private sample' }).expect(201);
    const after = await request(app).get(path).set('Authorization', otherAuth).expect(200);
    expect(after.body).toEqual(before.body);
    await request(app).post('/api/emergency/report').set('Authorization', demoAuth).send({}).expect(403);
    await request(app).post('/api/auth/demo').set('Authorization', demoAuth).expect(200);
    await request(app).get(path).set('Authorization', demoAuth).expect(401);
    expect(db.prepare('PRAGMA integrity_check').get()?.integrity_check).toBe('ok');

    // 3. Register real expert & review the real case
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Dr. Real Expert',
      email: 'expert@real.in',
      password: 'password123',
      role: 'farmer',
      consent_given: true,
      district: 'Guntur',
      village: 'Tadikonda',
    });
    expect(reg.status).toBe(201);
    const ownToken = reg.body.token;
    const credentials = { email: 'expert@real.in', password: 'password123' };
    for (const role of ['expert', 'admin']) {
      await request(app).post('/api/auth/register').send({
        ...credentials, email: role+'@test.in', name: 'Test User', role, consent_given: true,
      }).expect(400);
    }
    for (const token of [ownToken, second.body.token]) {
      const auth = 'Bearer ' + token;
      await request(app).get('/api/audit-logs').set('Authorization', auth).expect(403);
      await request(app).get('/api/cases/'+realCaseId+'/followups').set('Authorization', auth).expect(404);
      await request(app).patch('/api/cases/'+realCaseId+'/expert-review').set('Authorization', auth).send({}).expect(404);
    }
    await request(app).patch('/api/cases/'+realCaseId+'/expert-review')
      .set('Authorization', 'Bearer '+guestRes.body.tracking_token).send({}).expect(403);
    const directory = await request(app).get('/api/experts').set('Authorization', 'Bearer '+ownToken);
    expect(directory.body.experts).toEqual([]);
    db.prepare("UPDATE users SET role='expert', approved=1 WHERE email=?").run(credentials.email);
    await request(app).get('/api/cases').set('Authorization', 'Bearer '+ownToken).expect(401);
    const login = await request(app).post('/api/auth/login').send(credentials).expect(200);
    const realToken = login.body.token as string;

    await request(app).get('/api/cases').set('Authorization','Bearer '+realToken).expect(200,{cases:[]});
    const staff = db.prepare("SELECT id FROM users WHERE email=?").get(credentials.email)!;
    const profile = db.prepare("INSERT INTO experts(name,designation,organization,district,specialty_crops,phone,is_demo,account_id) VALUES ('Test','Advisor','Test','Guntur','Paddy','',0,?)").run(staff.id);
    await request(app).patch('/api/cases/'+realCaseId+'/escalate').set('Authorization','Bearer '+guestRes.body.tracking_token).send({expert_id:Number(profile.lastInsertRowid)}).expect(200);

    // Real expert sees real case, NOT demo cases
    const realCases = await request(app)
      .get('/api/cases')
      .set('Authorization', `Bearer ${realToken}`);
    expect(realCases.status).toBe(200);
    expect(realCases.body.cases.some((c: { is_demo: number }) => c.is_demo === 1)).toBe(false);
    expect(realCases.body.cases.some((c: { id: number }) => c.id === realCaseId)).toBe(true);

    const revRes = await request(app)
      .patch(`/api/cases/${realCaseId}/expert-review`)
      .set('Authorization', `Bearer ${realToken}`)
      .send({
        corrected_problem: 'Bacterial Leaf Blight (Confirmed)',
        expert_notes: 'Confirmed via symptoms; follow 14-day PHI.',
      });
    expect(revRes.status).toBe(200);
    expect(revRes.body.crop_case.expert_verified).toBe(1);

    // 4. Day 3 Follow-Up
    const fupRes = await request(app)
      .post(`/api/cases/${realCaseId}/followups`)
      .set('Authorization', `Bearer ${realToken}`)
      .send({
        followup_day: 3,
        condition_status: 'improved',
        observations: 'New green leaves emerging.',
      });
    expect(fupRes.status).toBe(201);

    // 5. Claim creation & submission
    const claimRes = await request(app)
      .post('/api/claims')
      .set('Authorization', `Bearer ${realToken}`)
      .send({
        farmer_name: 'Real Farmer Venkat',
        district: 'Guntur',
        village: 'Tadikonda',
        pincode: '522236',
        crop_name: 'Paddy',
        calamity_type: 'cyclone',
        calamity_timestamp: new Date(Date.now() - 10 * 60 * 60 * 1000).toISOString(),
        survey_number: 'SY-22/1',
        policy_number: 'PMFBY-991',
        affected_acres: 3.0,
        estimated_loss_pct: 70,
      });
    expect(claimRes.status).toBe(201);

    const submitRes = await request(app)
      .post(`/api/claims/${claimRes.body.claim.id}/submit`)
      .set('Authorization', `Bearer ${realToken}`);
    expect(submitRes.status).toBe(200);
    expect(submitRes.body.claim.urgency_tier).toBe('submitted');

    // 6. Dashboard reports honest null recovery_rate when sample < 5
    const dashRes = await request(app)
      .get('/api/analytics/dashboard')
      .set('Authorization', `Bearer ${realToken}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.is_demo).toBe(false);
    expect(dashRes.body.summary.recovery_rate).toBeNull();
  });
});
