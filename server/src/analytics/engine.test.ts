import { describe, expect, it } from 'vitest';
import {
  computeClaimCountdowns,
  detectOutbreaks,
  diagnoseCropProblem,
  getStormSurvivalAdvice,
} from './engine.js';
import type { CropCase, PmfbyClaim } from '../types.js';

describe('CropSOS Kavach Analytics Engines', () => {
  it('ranks treatments by local district validated recovery outcomes', () => {
    const history: CropCase[] = [
      {
        id: 1,
        user_id: 1,
        farmer_name: 'F1',
        district: 'Guntur',
        village: 'V1',
        pincode: '522236',
        soil_type: 'black_cotton',
        crop_name: 'Paddy',
        growth_stage: 'Flowering',
        weather_condition: 'cyclone_rain',
        symptoms: ['yellow_leaf_tips'],
        description: '',
        photo_data: '',
        predicted_problem_id: 'bacterial_leaf_blight',
        predicted_problem_name: 'Bacterial Leaf Blight',
        confidence_score: 90,
        selected_treatment_id: 'neem_pseudomonas',
        selected_treatment_name: 'Pseudomonas fluorescens + Field Drainage',
        outcome_status: 'recovered',
        outcome_notes: '',
        escalated_expert_id: null,
        created_at: '2026-11-26 10:00:00',
      },
      {
        id: 2,
        user_id: 1,
        farmer_name: 'F2',
        district: 'Guntur',
        village: 'V2',
        pincode: '522236',
        soil_type: 'black_cotton',
        crop_name: 'Paddy',
        growth_stage: 'Flowering',
        weather_condition: 'cyclone_rain',
        symptoms: ['yellow_leaf_tips'],
        description: '',
        photo_data: '',
        predicted_problem_id: 'bacterial_leaf_blight',
        predicted_problem_name: 'Bacterial Leaf Blight',
        confidence_score: 90,
        selected_treatment_id: 'copper_streptocycline',
        selected_treatment_name: 'Copper Oxychloride + Streptocycline Spray',
        outcome_status: 'failed',
        outcome_notes: '',
        escalated_expert_id: null,
        created_at: '2026-11-27 10:00:00',
      },
    ];

    const results = diagnoseCropProblem(
      {
        crop_name: 'Paddy',
        district: 'Guntur',
        weather_condition: 'cyclone_rain',
        symptoms: ['yellow_leaf_tips', 'water_soaked_lesions'],
      },
      history
    );

    expect(results[0].problem_id).toBe('bacterial_leaf_blight');
    // Since neem_pseudomonas had 100% local success and copper_streptocycline had 0% in Guntur:
    expect(results[0].treatments[0].id).toBe('neem_pseudomonas');
    expect(results[0].treatments[0].local_success_rate).toBe(100);
  });

  it('computes 72-hour PMFBY countdowns and urgency tiers accurately', () => {
    const now = new Date('2026-11-29T10:00:00Z').getTime();
    const claims: PmfbyClaim[] = [
      {
        id: 1,
        user_id: 1,
        farmer_name: 'Critical Farmer',
        district: 'Guntur',
        village: 'V1',
        pincode: '522236',
        crop_name: 'Paddy',
        calamity_type: 'cyclone',
        calamity_timestamp: new Date(now - 65 * 60 * 60 * 1000).toISOString(), // 7h left
        survey_number: 'SY-1',
        policy_number: 'P1',
        affected_acres: 2,
        estimated_loss_pct: 60,
        before_photo: '',
        after_photo: '',
        notes: '',
        status: 'draft',
        submitted_at: null,
        created_at: '',
      },
    ];

    const res = computeClaimCountdowns(claims, now);
    expect(res[0].hours_remaining).toBe(7);
    expect(res[0].urgency_tier).toBe('critical');
  });

  it('detects micro-outbreak clusters and includes soil-specific storm advice', () => {
    const now = new Date('2026-11-29T10:00:00Z').getTime();
    const cases: CropCase[] = [1, 2, 3].map((id) => ({
      id,
      user_id: 1,
      farmer_name: `F${id}`,
      district: 'Guntur',
      village: 'V1',
      pincode: '522236',
      soil_type: 'black_cotton',
      crop_name: 'Paddy',
      growth_stage: 'Flowering',
      weather_condition: 'cyclone_rain',
      symptoms: ['yellow_leaf_tips'],
      description: '',
      photo_data: '',
      predicted_problem_id: 'bacterial_leaf_blight',
      predicted_problem_name: 'Bacterial Leaf Blight',
      confidence_score: 90,
      selected_treatment_id: 'neem_pseudomonas',
      selected_treatment_name: 'Pseudomonas',
      outcome_status: 'pending',
      outcome_notes: '',
      escalated_expert_id: null,
      created_at: '2026-11-28 10:00:00',
    }));

    const outbreaks = detectOutbreaks(cases, now);
    expect(outbreaks).toHaveLength(1);
    expect(outbreaks[0].severity).toBe('critical');
    expect(outbreaks[0].case_count).toBe(3);

    const advice = getStormSurvivalAdvice('Paddy', 'Flowering', 'cyclone', 'black_cotton');
    expect(advice.steps.some((s) => s.includes('Black Cotton Soil'))).toBe(true);
    expect(advice.voice_script).toContain('Step 1:');
  });

  it('flags unsupported crops as uncertain rather than fabricating a diagnosis', () => {
    const res = diagnoseCropProblem(
      {
        crop_name: 'Saffron',
        district: 'Guntur',
        weather_condition: 'humid',
        symptoms: ['yellow_leaf_tips'],
      },
      []
    );
    expect(res[0].uncertainty_level).toBe('unsupported');
    expect(res[0].confidence_score).toBe(0);
    expect(res[0].treatments).toHaveLength(0);
  });
});
