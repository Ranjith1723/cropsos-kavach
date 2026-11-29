import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createDatabase } from './db.js';
import { createApp } from './app.js';

describe('CropSOS Kavach REST API Integration', () => {
  it('supports diagnosis, outcome validation, 72h PMFBY claim submission, and dashboard analytics', async () => {
    const db = createDatabase(':memory:');
    const app = createApp(db);

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Kiran Volunteer',
      email: 'kiran@village.in',
      password: 'password123',
      role: 'volunteer',
      district: 'Guntur',
      village: 'Tadikonda',
    });
    expect(reg.status).toBe(201);
    const token = reg.body.token as string;

    // 1. Create CropSOS case
    const caseRes = await request(app)
      .post('/api/cases')
      .set('Authorization', `Bearer ${token}`)
      .send({
        farmer_name: 'Ramaiah',
        district: 'Guntur',
        village: 'Tadikonda',
        pincode: '522236',
        soil_type: 'black_cotton',
        crop_name: 'Paddy',
        growth_stage: 'Flowering',
        weather_condition: 'cyclone_rain',
        symptoms: ['yellow_leaf_tips', 'water_soaked_lesions'],
        description: 'Leaf tips turning yellow after storm',
      });
    expect(caseRes.status).toBe(201);
    const caseId = caseRes.body.crop_case.id;

    // 2. Log outcome -> recovered
    const outRes = await request(app)
      .patch(`/api/cases/${caseId}/outcome`)
      .set('Authorization', `Bearer ${token}`)
      .send({ outcome_status: 'recovered', outcome_notes: 'Field drained and recovered' });
    expect(outRes.status).toBe(200);
    expect(outRes.body.crop_case.outcome_status).toBe('recovered');

    // 3. Create 72h PMFBY Claim & Submit
    const claimRes = await request(app)
      .post('/api/claims')
      .set('Authorization', `Bearer ${token}`)
      .send({
        farmer_name: 'Ramaiah',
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
    expect(claimRes.body.claim.urgency_tier).toBe('normal');

    const submitRes = await request(app)
      .post(`/api/claims/${claimRes.body.claim.id}/submit`)
      .set('Authorization', `Bearer ${token}`);
    expect(submitRes.status).toBe(200);
    expect(submitRes.body.claim.urgency_tier).toBe('submitted');

    // 4. Expert Review & Audit Log
    const revRes = await request(app)
      .patch(`/api/cases/${caseId}/expert-review`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        corrected_problem: 'Bacterial Leaf Blight (Confirmed)',
        expert_notes: 'Confirmed via symptoms; follow 14-day PHI.',
      });
    expect(revRes.status).toBe(200);
    expect(revRes.body.crop_case.expert_verified).toBe(1);

    // 5. Day 3 Follow-Up
    const fupRes = await request(app)
      .post(`/api/cases/${caseId}/followups`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        followup_day: 3,
        condition_status: 'improved',
        observations: 'New green leaves emerging.',
      });
    expect(fupRes.status).toBe(201);
    expect(fupRes.body.followup.followup_day).toBe(3);

    // 6. Dashboard analytics & Audit logs
    const dashRes = await request(app)
      .get('/api/analytics/dashboard')
      .set('Authorization', `Bearer ${token}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.summary.total_cases).toBe(1);
    expect(dashRes.body.summary.recovery_rate).toBe(100);
    expect(dashRes.body.summary.submitted_claims).toBe(1);

    const auditRes = await request(app)
      .get('/api/audit-logs')
      .set('Authorization', `Bearer ${token}`);
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.logs.length).toBeGreaterThanOrEqual(3);
  });
});
