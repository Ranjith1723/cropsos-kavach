import { describe, expect, it } from 'vitest';
import {
  computeClaimCountdowns,
  detectOutbreaks,
  diagnoseCropProblem,
  getStormSurvivalAdvice,
} from './engine.js';
import type { CropCase, PmfbyClaim } from '../types.js';

function makeCase(overrides: Partial<CropCase>): CropCase {
  return {
    id: 1,
    case_code: 'CSOS-2026-0001',
    user_id: 1,
    farmer_name: 'F1',
    contact_phone: '',
    district: 'Guntur',
    village: 'V1',
    pincode: '522236',
    soil_type: 'black_cotton',
    crop_name: 'Paddy',
    crop_variety: '',
    growth_stage: 'Flowering',
    weather_condition: 'cyclone_rain',
    symptom_onset_date: '2026-11-26',
    affected_area_acres: 1.5,
    is_spreading: 0,
    symptoms: ['yellow_leaf_tips'],
    description: '',
    photo_data: '',
    photos: [],
    predicted_problem_id: 'bacterial_leaf_blight',
    predicted_problem_name: 'Bacterial Leaf Blight',
    confidence_score: 90,
    severity_level: 'moderate',
    severity_reason: '',
    selected_treatment_id: 'neem_pseudomonas',
    selected_treatment_name: 'Pseudomonas fluorescens + Field Drainage',
    outcome_status: 'recovered',
    outcome_notes: '',
    escalated_expert_id: null,
    expert_verified: 0,
    expert_corrected_problem: '',
    expert_notes: '',
    is_demo: 0,
    created_at: '2026-11-26 10:00:00',
    ...overrides,
  };
}

describe('CropSOS Kavach Analytics Engines', () => {
  it('withholds efficacy % when sample size < 5 and reports preliminary stats when sample >= 5', () => {
    const smallHistory: CropCase[] = [
      makeCase({ id: 1, selected_treatment_id: 'neem_pseudomonas', outcome_status: 'recovered' }),
    ];

    const smallRes = diagnoseCropProblem(
      {
        crop_name: 'Paddy',
        district: 'Guntur',
        weather_condition: 'cyclone_rain',
        symptoms: ['yellow_leaf_tips', 'water_soaked_lesions'],
      },
      smallHistory
    );
    const smallTr = smallRes[0].treatments.find((t) => t.id === 'neem_pseudomonas')!;
    expect(smallTr.validation_status).toBe('insufficient_sample');
    expect(smallTr.local_success_rate).toBeNull();
    expect(smallTr.successful_outcomes).toBe(1);

    const fiveHistory: CropCase[] = [1, 2, 3, 4, 5].map((id) =>
      makeCase({ id, farmer_name: `Farmer ${id}`, selected_treatment_id: 'neem_pseudomonas', outcome_status: 'recovered' })
    );
    const largerRes = diagnoseCropProblem(
      {
        crop_name: 'Paddy',
        district: 'Guntur',
        weather_condition: 'cyclone_rain',
        symptoms: ['yellow_leaf_tips', 'water_soaked_lesions'],
      },
      fiveHistory
    );
    expect(largerRes[0].treatments[0].id).toBe('neem_pseudomonas');
    expect(largerRes[0].treatments[0].validation_status).toBe('preliminary_field_data');
    expect(largerRes[0].treatments[0].local_success_rate).toBe(100);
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
        report_category: 'localized', calamity_timestamp: new Date(now - 65 * 60 * 60 * 1000).toISOString(),
        survey_number: 'SY-1',
        policy_number: 'P1',
        affected_acres: 2,
        estimated_loss_pct: 60,
        before_photo: '',
        after_photo: '',
        notes: '',
        status: 'draft',
        submitted_at: null,
        is_demo: 0,
        created_at: '',
      },
    ];

    const res = computeClaimCountdowns(claims, now);
    expect(res[0].hours_remaining).toBe(7);
    expect(res[0].urgency_tier).toBe('critical');
  });

  it('deduplicates farmer reports in outbreaks and includes soil-specific storm advice', () => {
    const now = new Date('2026-11-29T10:00:00Z').getTime();
    const cases: CropCase[] = [
      makeCase({ id: 1, farmer_name: 'SameFarmer', village: 'V1', created_at: '2026-11-28 10:00:00' }),
      makeCase({ id: 2, farmer_name: 'SameFarmer', village: 'V1', created_at: '2026-11-28 11:00:00' }),
      makeCase({ id: 3, farmer_name: 'OtherFarmer', village: 'V1', created_at: '2026-11-28 12:00:00' }),
    ];

    expect(detectOutbreaks(cases,now)).toHaveLength(0);
    const outbreaks = detectOutbreaks(cases.map(c=>({...c,is_demo:1})), now);
    expect(outbreaks).toHaveLength(1);
    expect(outbreaks[0].case_count).toBe(2); // Deduplicated SameFarmer!
    expect(outbreaks[0].status).toBe('suspected_cluster');

    const advice = getStormSurvivalAdvice('Paddy', 'Flowering', 'cyclone', 'black_cotton');
    expect(advice.steps.some((s) => s.includes('Black Cotton Soil'))).toBe(true);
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
