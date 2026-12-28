import { it, expect } from 'vitest';
import request from 'supertest';
import { createDatabase } from './db.js';
import { createApp } from './app.js';

const sample = {
  farmer_name: 'Sample farmer', district: 'Demo', village: 'Sample',
  pincode: '522236', crop_name: 'Paddy', growth_stage: 'Flowering',
  weather_condition: 'heavy_rain', symptoms: ['yellow_leaf_tips'],
};

it('demo creates, reviews and resets reports without writing to live storage', async () => {
  const db = createDatabase(':memory:');
  const app = createApp(db);
  const login = await request(app).post('/api/auth/demo').expect(200);
  const auth = 'Bearer '+login.body.token;
  const report = await request(app).post('/api/cases').set('Authorization',auth).send(sample).expect(201);
  const row = report.body.crop_case;
  expect(row.is_demo).toBe(1);
  await request(app).patch('/api/cases/'+row.id+'/expert-review').set('Authorization',auth)
    .send({ corrected_problem: 'Sample diagnosis', expert_notes: 'Simulation only' }).expect(200);
  const fresh = await request(app).post('/api/auth/demo').set('Authorization',auth).expect(200);
  const cases = await request(app).get('/api/cases').set('Authorization','Bearer '+fresh.body.token).expect(200);
  expect(cases.body.cases.length).toBeGreaterThan(0);
  expect(JSON.stringify(cases.body)).not.toContain('Sample diagnosis');
  for (const table of ['users','crop_cases','audit_logs','pmfby_claims']) {
    expect(db.prepare('SELECT COUNT(*) AS n FROM '+table).get()?.n).toBe(0);
  }
  db.close();
});

it('live guest reports with the same phone have separate sessions and require consent', async () => {
  const db = createDatabase(':memory:');
  const app = createApp(db);
  const report = {...sample, contact_phone:'9000000000'};
  await request(app).post('/api/emergency/report').send(report).expect(400);
  const save = () => request(app).post('/api/emergency/report').send({...report, consent_given:true}).expect(201);
  const first = await save();
  const second = await save();
  expect(first.body.user.id).not.toBe(second.body.user.id);
  const auth = 'Bearer '+second.body.tracking_token;
  const records = await request(app).get('/api/cases?demo=true').set('Authorization',auth).expect(200);
  expect(records.body.cases).toHaveLength(1);
  expect(records.body.cases[0].case_code).toBe(second.body.crop_case.case_code);
  await request(app).patch('/api/cases/'+first.body.crop_case.id+'/outcome')
    .set('Authorization',auth).send({outcome_status:'recovered'}).expect(404);
  expect(db.prepare('PRAGMA foreign_key_check').all()).toEqual([]);
  db.close();
});
