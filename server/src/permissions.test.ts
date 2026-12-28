import { it, expect } from 'vitest';
import request from 'supertest';
import { createDatabase } from './db.js';
import { createApp } from './app.js';
import { computeClaimCountdowns } from './analytics/engine.js';
import { randomUUID } from 'node:crypto';
import type { PmfbyClaim } from './types.js';

it('isolates approved village coordinators by organisation and assignment, validates uploads and deduplicates retries', async () => {
  const db = createDatabase(':memory:');
  const app = createApp(db);
  const register = async (name: string, role = 'farmer') => {
    const r = await request(app)
      .post('/api/auth/register')
      .send({
        name,
        email: name + '@example.org',
        role,
        password: 'local-test-password',
        consent_given: true,
      })
      .expect(201);
    return { auth: 'Bearer ' + r.body.token, id: r.body.user.id };
  };
  const owner = await register('owner');
  const staff = await register('staff', 'volunteer');
  const payload = {
    farmer_name: 'Sample',
    village: 'Example',
    district: 'Test',
    pincode: '123456',
    crop_name: 'Paddy',
    growth_stage: 'Flowering',
    weather_condition: 'humid',
    symptoms: ['yellow_leaf_tips'],
    request_id: randomUUID(),
    consent_given: true,
  };
  const post = (body: object) => request(app).post('/api/cases').set('Authorization', owner.auth).send(body);
  await post({ ...payload, photos: ['data:image/png;base64,YWJj'] }).expect(400);
  await post({ ...payload, consent_given: false }).expect(400);
  const first = await post(payload).expect(201);
  const retry = await post(payload).expect(200);
  expect(first.body.crop_case.id).toBe(retry.body.crop_case.id);
  expect(first.body.crop_case.selected_treatment_id).toBe('');
  const list = () => request(app).get('/api/cases').set('Authorization', staff.auth).expect(200);
  expect((await list()).body.cases).toHaveLength(0);
  db.prepare("UPDATE users SET approved=1,organisation='A' WHERE id=?").run(staff.id);
  db.prepare("INSERT INTO assignments VALUES (?,'Test','Other','A')").run(staff.id);
  db.prepare("UPDATE users SET organisation='A' WHERE id=?").run(owner.id);
  expect((await list()).body.cases).toHaveLength(0);
  db.prepare("INSERT INTO assignments VALUES (?,'Test','Example','A')").run(staff.id);
  expect((await list()).body.cases).toHaveLength(1);
  db.prepare("UPDATE users SET organisation='B' WHERE id=?").run(owner.id);
  expect((await list()).body.cases).toHaveLength(0);
  await request(app)
    .get('/api/cases/' + first.body.crop_case.id + '/history')
    .set('Authorization', staff.auth)
    .expect(404);
  await request(app)
    .get('/api/cases')
    .set('Authorization', staff.auth + 'x')
    .expect(401);
  db.close();
});
it('does not invent an insurance deadline for unspecified live loss categories', () => {
  const [claim] = computeClaimCountdowns([
    { status: 'draft', is_demo: 0, calamity_timestamp: new Date().toISOString() } as PmfbyClaim,
  ]);
  expect(claim.urgency_tier).toBe('unconfirmed');
  expect(claim.deadline_iso).toBe('');
});
