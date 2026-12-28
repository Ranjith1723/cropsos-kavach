import type {
  CalamityType,
  ClaimWithCountdown,
  CropCase,
  DiagnosisResult,
  OutbreakAlert,
  PmfbyClaim,
  SeverityLevel,
  StormSurvivalAdvice,
  TreatmentOption,
} from '../types.js';

interface BaseTreatment {
  id: string;
  name: string;
  type: 'organic' | 'biological' | 'chemical';
  cost_per_acre_inr: number;
  phi_days: number;
  dosage: string;
  application_method: string;
  precautions: string;
  ppe_guidance: string;
  source: string;
  last_verified_date: string;
  global_efficacy: number;
}

interface ProblemTemplate {
  problem_id: string;
  problem_name: string;
  category: string;
  crops: string[];
  symptoms: string[];
  weather_triggers: string[];
  severity: SeverityLevel;
  summary: string;
  preventive_steps: string[];
  treatments: BaseTreatment[];
}

export const PROBLEM_CATALOG: ProblemTemplate[] = [
  {
    problem_id: 'bacterial_leaf_blight',
    problem_name: 'Bacterial Leaf Blight',
    category: 'Bacterial Disease',
    crops: ['Paddy'],
    symptoms: ['yellow_leaf_tips', 'water_soaked_lesions', 'wilting'],
    weather_triggers: ['cyclone_rain', 'heavy_rain', 'humid'],
    severity: 'high',
    summary:
      'Triggered by wind-driven cyclone rain and standing water; causes yellowing from leaf tips downward.',
    preventive_steps: [
      'Drain excess standing water from paddy bunds immediately.',
      'Avoid top-dressing urea/nitrogen until leaves dry.',
      'Keep field bunds weed-free.',
    ],
    treatments: [
      {
        id: 'copper_streptocycline',
        name: 'Copper Oxychloride + Streptocycline Spray',
        type: 'chemical',
        cost_per_acre_inr: 480,
        phi_days: 14,
        dosage: '500g Copper Oxychloride 50% WP + 15g Streptocycline in 200L water/acre',
        application_method: 'Uniform foliar spray during calm morning or late afternoon hours.',
        precautions: 'Do not spray before expected rain. Keep away from fish ponds and waterways.',
        ppe_guidance: 'Wear nitrile gloves, protective mask, and full-sleeve clothing.',
        source: 'ICAR-NRRI & ANGRAU Paddy Package of Practices (CIBRC-aligned)',
        last_verified_date: '2026-10-15',
        global_efficacy: 82,
      },
      {
        id: 'neem_pseudomonas',
        name: 'Pseudomonas fluorescens + Field Drainage',
        type: 'biological',
        cost_per_acre_inr: 260,
        phi_days: 0,
        dosage: '1 kg Pseudomonas fluorescens in 200L water/acre + immediate drainage',
        application_method: 'Foliar spray after draining standing water.',
        precautions: 'Do not mix with chemical bactericides or copper sprays.',
        ppe_guidance: 'Standard mask and hand wash after spraying.',
        source: 'ICAR-NBAIR Biological Control Advisory',
        last_verified_date: '2026-10-15',
        global_efficacy: 74,
      },
    ],
  },
  {
    problem_id: 'rice_blast',
    problem_name: 'Rice Blast (Neck & Leaf)',
    category: 'Fungal Disease',
    crops: ['Paddy'],
    symptoms: ['diamond_spots', 'neck_rot', 'yellow_leaf_tips'],
    weather_triggers: ['humid', 'heavy_rain'],
    severity: 'high',
    summary:
      'Spindle/diamond-shaped grey spots on leaves or blackened panicle neck during cool humid nights.',
    preventive_steps: [
      'Use balanced potash; avoid excess nitrogen.',
      'Maintain shallow water rather than deep stagnation.',
    ],
    treatments: [
      {
        id: 'tricyclazole_spray',
        name: 'Tricyclazole 75% WP Spray',
        type: 'chemical',
        cost_per_acre_inr: 420,
        phi_days: 21,
        dosage: '120g Tricyclazole 75% WP in 200L water/acre',
        application_method: 'High-volume foliar spray covering panicle neck and upper leaves.',
        precautions: 'Observe strict 21-day Pre-Harvest Interval before grain harvesting.',
        ppe_guidance: 'Wear respirator mask, goggles, and chemical-resistant gloves.',
        source: 'CIBRC Approved Label & TNAU Crop Protection Guide',
        last_verified_date: '2026-10-15',
        global_efficacy: 85,
      },
      {
        id: 'trichoderma_foliar',
        name: 'Trichoderma viride + Neem Extract',
        type: 'organic',
        cost_per_acre_inr: 220,
        phi_days: 0,
        dosage: '1L bio-formulation in 200L water/acre',
        application_method: 'Evening foliar spray on early-stage lesions.',
        precautions: 'Store bio-agent in cool shade away from direct sunlight.',
        ppe_guidance: 'Basic cloth mask and gloves.',
        source: 'ICAR Organic Farming Handbook',
        last_verified_date: '2026-10-15',
        global_efficacy: 68,
      },
    ],
  },
  {
    problem_id: 'late_blight',
    problem_name: 'Late Blight (Phytophthora)',
    category: 'Fungal Disease',
    crops: ['Tomato', 'Potato'],
    symptoms: ['dark_water_spots', 'white_mold_underside', 'fruit_rot'],
    weather_triggers: ['heavy_rain', 'cyclone_rain', 'humid'],
    severity: 'high',
    summary:
      'Fast-spreading dark water-soaked patches on leaves and stems after unseasonal rain.',
    preventive_steps: [
      'Remove and destroy badly infected lower leaves away from field.',
      'Improve ridge drainage so roots do not stay waterlogged.',
    ],
    treatments: [
      {
        id: 'mancozeb_cymoxanil',
        name: 'Cymoxanil + Mancozeb Preventive Spray',
        type: 'chemical',
        cost_per_acre_inr: 540,
        phi_days: 10,
        dosage: '400g in 200L water/acre',
        application_method: 'Targeted spray on foliage and lower stems.',
        precautions: 'Do not harvest tomatoes/potatoes for 10 days post-application.',
        ppe_guidance: 'Mask, gloves, eye protection, and full-length clothing.',
        source: 'ICAR-IIHR & CIBRC Registered Fungicide Schedule',
        last_verified_date: '2026-10-15',
        global_efficacy: 86,
      },
      {
        id: 'bordeaux_organic',
        name: 'Copper Soap / Bordeaux Mixture (1%)',
        type: 'organic',
        cost_per_acre_inr: 310,
        phi_days: 3,
        dosage: 'Freshly prepared 1% Bordeaux mixture sprayed evenly on leaf undersides',
        application_method: 'Apply during dry afternoon window.',
        precautions: 'Test pH neutrality before spraying tender shoots.',
        ppe_guidance: 'Gloves and eye protection.',
        source: 'KVK Horticultural Advisory',
        last_verified_date: '2026-10-15',
        global_efficacy: 72,
      },
    ],
  },
  {
    problem_id: 'chilli_leaf_curl',
    problem_name: 'Chilli Leaf Curl (Thrips/Mites Vector)',
    category: 'Pest & Viral Complex',
    crops: ['Chilli'],
    symptoms: ['curled_leaves', 'stunted_growth', 'leaf_drop'],
    weather_triggers: ['humid', 'dry_heat'],
    severity: 'moderate',
    summary:
      'Upward or downward leaf curling caused by thrips/mites transmitting curl virus.',
    preventive_steps: [
      'Install 12–15 yellow/blue sticky traps per acre.',
      'Uproot severely virus-stunted plants early.',
    ],
    treatments: [
      {
        id: 'neem_soap_spray',
        name: 'Neem Oil (1500 ppm) + Yellow Sticky Traps',
        type: 'organic',
        cost_per_acre_inr: 280,
        phi_days: 1,
        dosage: '600ml Neem Oil (1500 ppm) in 200L water/acre',
        application_method: 'Spray undersides of leaves in late evening.',
        precautions: 'Avoid spraying in peak midday heat to prevent leaf scorch.',
        ppe_guidance: 'Gloves and mask.',
        source: 'ANGRAU KVK Lam Chilli IPM Guide',
        last_verified_date: '2026-10-15',
        global_efficacy: 76,
      },
      {
        id: 'spinosad_spray',
        name: 'Spinosad 45% SC Targeted Spray',
        type: 'biological',
        cost_per_acre_inr: 620,
        phi_days: 7,
        dosage: '75ml in 200L water/acre',
        application_method: 'Foliar spray targeting new shoots.',
        precautions: 'Avoid spraying while honeybees are actively foraging.',
        ppe_guidance: 'Mask and gloves.',
        source: 'CIBRC Approved Label',
        last_verified_date: '2026-10-15',
        global_efficacy: 84,
      },
    ],
  },
  {
    problem_id: 'cotton_bollworm_rot',
    problem_name: 'Boll Rot & Rain-Soaked Boll Damage',
    category: 'Storm & Fungal Complex',
    crops: ['Cotton'],
    symptoms: ['fruit_rot', 'water_soaked_lesions', 'wilting'],
    weather_triggers: ['heavy_rain', 'cyclone_rain', 'waterlogging'],
    severity: 'high',
    summary:
      'Opened cotton bolls rot rapidly after unseasonal rain and high humidity.',
    preventive_steps: [
      'Pick dry/partially opened bolls immediately between rain spells.',
      'Open drainage furrows between cotton rows.',
    ],
    treatments: [
      {
        id: 'carbendazim_copper',
        name: 'Copper Oxychloride + Field Drainage',
        type: 'chemical',
        cost_per_acre_inr: 450,
        phi_days: 15,
        dosage: '500g in 200L water/acre',
        application_method: 'Directed spray on lower and mid-canopy bolls.',
        precautions: 'Drain excess furrow water before spraying.',
        ppe_guidance: 'Mask, gloves, and protective eyewear.',
        source: 'ICAR-CICR Cotton Contingency Plan',
        last_verified_date: '2026-10-15',
        global_efficacy: 79,
      },
      {
        id: 'trichoderma_soil_drench',
        name: 'Trichoderma + Raised Furrow Drainage',
        type: 'organic',
        cost_per_acre_inr: 250,
        phi_days: 0,
        dosage: '1kg Trichoderma mixed with 50kg FYM near root zone',
        application_method: 'Basal soil application after water recedes.',
        precautions: 'Ensure moist (not flooded) soil.',
        ppe_guidance: 'Gloves.',
        source: 'ICAR-CICR Organic Practice',
        last_verified_date: '2026-10-15',
        global_efficacy: 70,
      },
    ],
  },
  {
    problem_id: 'root_rot_waterlogging',
    problem_name: 'Waterlogging Root Rot & Wilt Stress',
    category: 'Storm & Soil Stress',
    crops: ['Paddy', 'Cotton', 'Chilli', 'Tomato', 'Wheat', 'Potato'],
    symptoms: ['wilting', 'root_browning', 'yellow_leaf_tips'],
    weather_triggers: ['waterlogging', 'cyclone_rain', 'heavy_rain'],
    severity: 'high',
    summary:
      'Prolonged standing water suffocates roots and invites fungal root rot.',
    preventive_steps: [
      'Cut emergency drainage channels to lowest field corner.',
      'Do not apply heavy basal fertilizer until soil drains.',
    ],
    treatments: [
      {
        id: 'drainage_trichoderma',
        name: 'Emergency Drainage + Trichoderma Root Drench',
        type: 'biological',
        cost_per_acre_inr: 240,
        phi_days: 0,
        dosage: '1kg Trichoderma viride in 200L water drench after draining',
        application_method: 'Root-zone drenching once standing water clears.',
        precautions: 'Do not drench while water is still stagnant.',
        ppe_guidance: 'Gloves and boots.',
        source: 'ICAR Post-Flood Crop Recovery Advisory',
        last_verified_date: '2026-10-15',
        global_efficacy: 81,
      },
      {
        id: 'potash_foliar_boost',
        name: 'SOP (0-0-50) Foliar Recovery Spray',
        type: 'chemical',
        cost_per_acre_inr: 320,
        phi_days: 3,
        dosage: '1kg Potassium Sulphate in 200L water/acre',
        application_method: 'Foliar nutrition spray 48h after water drains.',
        precautions: 'Avoid mixing with strong alkaline pesticides.',
        ppe_guidance: 'Mask and gloves.',
        source: 'State Agricultural University Nutrient Recovery Guide',
        last_verified_date: '2026-10-15',
        global_efficacy: 75,
      },
    ],
  },
];

function computeTreatmentLocalStats(
  treatmentId: string,
  district: string,
  historicalCases: CropCase[]
): {
  local_success_rate: number | null;
  local_sample_size: number;
  successful_outcomes: number;
  unsuccessful_outcomes: number;
  missing_followups: number;
  validation_status: 'insufficient_sample' | 'preliminary_field_data' | 'validated_field_data';
} {
  const districtAll = historicalCases.filter(
    (c) =>
      c.selected_treatment_id === treatmentId &&
      c.district.toLowerCase() === district.toLowerCase()
  );

  const allMatching =
    districtAll.length > 0
      ? districtAll
      : historicalCases.filter((c) => c.selected_treatment_id === treatmentId);

  const missingFollowups = allMatching.filter((c) => c.outcome_status === 'pending').length;
  const resolved = allMatching.filter((c) => c.outcome_status !== 'pending');
  const successful = resolved.filter((c) => c.outcome_status === 'recovered').length;
  const unsuccessful = resolved.filter((c) => c.outcome_status === 'failed').length;

  const validationStatus: 'insufficient_sample' | 'preliminary_field_data' | 'validated_field_data' =
    resolved.length >= 20
      ? 'validated_field_data'
      : resolved.length >= 5
        ? 'preliminary_field_data'
        : 'insufficient_sample';

  if (resolved.length === 0) {
    return {
      local_success_rate: null,
      local_sample_size: 0,
      successful_outcomes: 0,
      unsuccessful_outcomes: 0,
      missing_followups: missingFollowups,
      validation_status: 'insufficient_sample',
    };
  }

  let scoreSum = 0;
  for (const c of resolved) {
    if (c.outcome_status === 'recovered') scoreSum += 1;
    else if (c.outcome_status === 'partial') scoreSum += 0.5;
  }

  return {
    local_success_rate: resolved.length >= 5 ? Math.round((scoreSum / resolved.length) * 100) : null,
    local_sample_size: resolved.length,
    successful_outcomes: successful,
    unsuccessful_outcomes: unsuccessful,
    missing_followups: missingFollowups,
    validation_status: validationStatus,
  };
}

export function computeSeverity(input: {
  symptoms: string[];
  weather_condition: string;
  is_spreading?: boolean;
  affected_area_acres?: number;
}): { severity: SeverityLevel; reason: string } {
  let points = input.symptoms.length;
  const reasons: string[] = [];

  if (input.is_spreading) {
    points += 2;
    reasons.push('actively spreading');
  }
  if ((input.affected_area_acres ?? 1) >= 3) {
    points += 1;
    reasons.push(`large area (${input.affected_area_acres} acres)`);
  }
  if (input.weather_condition === 'cyclone_rain' || input.weather_condition === 'waterlogging') {
    points += 1;
    reasons.push('high-risk storm/waterlogging weather');
  }

  let severity: SeverityLevel = 'low';
  if (points >= 6) severity = 'critical';
  else if (points >= 4) severity = 'high';
  else if (points >= 2) severity = 'moderate';

  const reason =
    reasons.length > 0
      ? `AI-estimated ${severity} severity due to ${reasons.join(', ')} (${input.symptoms.length} symptoms).`
      : `AI-estimated ${severity} severity based on ${input.symptoms.length} reported symptom(s).`;

  return { severity, reason };
}

export function diagnoseCropProblem(
  input: {
    crop_name: string;
    district: string;
    weather_condition: string;
    symptoms: string[];
    description?: string;
    photo_data?: string;
    is_spreading?: boolean;
    affected_area_acres?: number;
  },
  historicalCases: CropCase[]
): DiagnosisResult[] {
  const { severity, reason: severityReason } = computeSeverity(input);
  const supportedCrops = new Set(PROBLEM_CATALOG.flatMap((p) => p.crops.map((c) => c.toLowerCase())));
  const isSupported = supportedCrops.has(input.crop_name.trim().toLowerCase());

  const imageQualityNote = !input.photo_data
    ? 'No photo uploaded — diagnosis is based on structured symptoms & weather only.'
    : input.photo_data.length < 2500
      ? 'Uploaded photo appears very small or low-resolution; please upload a clearer close-up leaf photo or escalate to a KVK expert.'
      : 'Photo attached and ready for KVK expert review.';

  if (!isSupported) {
    return [
      {
        problem_id: 'unsupported_crop_uncertainty',
        problem_name: `Unsupported Crop (${input.crop_name}) — Expert Review Required`,
        category: 'Out-of-Scope / Uncertain',
        severity,
        severity_reason: severityReason,
        confidence_score: 0,
        uncertainty_level: 'unsupported',
        uncertainty_note: `CropSOS does not have validated diagnostic rules for "${input.crop_name}" yet. Do not apply chemicals without KVK expert confirmation.`,
        image_quality_note: imageQualityNote,
        alternative_possibilities: [],
        summary: 'Escalate this report to a nearby KVK agricultural specialist for safe identification.',
        preventive_steps: [
          'Isolate severely affected plants if symptoms are spreading.',
          'Escalate this report to your district KVK expert.',
        ],
        treatments: [],
      },
    ];
  }

  const scored = PROBLEM_CATALOG.map((tpl) => {
    let score = 20;
    const cropMatch = tpl.crops.some(
      (c) => c.toLowerCase() === input.crop_name.trim().toLowerCase()
    );
    if (cropMatch) score += 35;

    const symptomHits = input.symptoms.filter((s) => tpl.symptoms.includes(s)).length;
    score += symptomHits * 18;

    if (tpl.weather_triggers.includes(input.weather_condition)) {
      score += 12;
    }

    const desc = (input.description ?? '').toLowerCase();
    if (desc && tpl.problem_name.toLowerCase().split(' ').some((w) => w.length > 4 && desc.includes(w))) {
      score += 10;
    }

    const confidence = Math.min(95, Math.max(25, score));

    const enrichedTreatments: TreatmentOption[] = tpl.treatments
      .map((tr) => {
        const stats = computeTreatmentLocalStats(tr.id, input.district, historicalCases);
        return {
          ...tr,
          evidence_label:
            stats.validation_status === 'validated_field_data' ||
            stats.validation_status === 'preliminary_field_data'
              ? ('Field-Reported Results' as const)
              : stats.local_sample_size > 0
                ? ('Insufficient Evidence' as const)
                : ('Official Published Guidance' as const),
          validation_status: stats.validation_status,
          local_success_rate: stats.local_success_rate,
          local_sample_size: stats.local_sample_size,
          successful_outcomes: stats.successful_outcomes,
          unsuccessful_outcomes: stats.unsuccessful_outcomes,
          missing_followups: stats.missing_followups,
        };
      })
      .sort((a, b) => {
        const scoreA = a.local_success_rate ?? a.global_efficacy;
        const scoreB = b.local_success_rate ?? b.global_efficacy;
        return scoreB - scoreA;
      });

    return {
      problem_id: tpl.problem_id,
      problem_name: tpl.problem_name,
      category: tpl.category,
      severity,
      severity_reason: severityReason,
      confidence_score: confidence,
      summary: tpl.summary,
      preventive_steps: tpl.preventive_steps,
      treatments: enrichedTreatments,
      cropMatch,
    };
  });

  const sorted = scored
    .sort((a, b) => {
      if (a.cropMatch !== b.cropMatch) return a.cropMatch ? -1 : 1;
      return b.confidence_score - a.confidence_score;
    })
    .slice(0, 3);

  const top = sorted[0];
  const second = sorted[1];
  const closeTie = second && top.confidence_score - second.confidence_score <= 10;

  let uncertaintyLevel: DiagnosisResult['uncertainty_level'] = 'high_confidence';
  let uncertaintyNote =
    'Strong symptom & weather match. Still verify visually or confirm with a KVK expert before high-cost sprays.';

  if (top.confidence_score < 55 || input.symptoms.length === 0) {
    uncertaintyLevel = 'low_confidence';
    uncertaintyNote =
      'Low confidence due to limited symptoms. Please add a clear photo and escalate to a KVK expert before applying chemical treatments.';
  } else if (closeTie || top.confidence_score < 75) {
    uncertaintyLevel = 'moderate_uncertainty';
    uncertaintyNote = closeTie
      ? `Symptoms overlap with ${second.problem_name}. Review both possibilities or request KVK expert confirmation.`
      : 'Moderate confidence — monitor closely and confirm with KVK expert if symptoms worsen.';
  }

  return sorted.map(({ cropMatch: _ignore, ...rest }, idx) => ({
    ...rest,
    uncertainty_level: idx === 0 ? uncertaintyLevel : 'moderate_uncertainty',
    uncertainty_note: idx === 0 ? uncertaintyNote : 'Alternative possibility based on overlapping symptoms.',
    image_quality_note: imageQualityNote,
    alternative_possibilities: sorted.slice(1).map((s) => `${s.problem_name} (${s.confidence_score}%)`),
  }));
}

export function computeClaimCountdowns(
  claims: PmfbyClaim[],
  nowMs: number = Date.now()
): ClaimWithCountdown[] {
  return claims.map((claim) => {
    const startMs = new Date(claim.calamity_timestamp).getTime();
    const known = claim.is_demo || claim.report_category === 'localized' || claim.report_category === 'post_harvest';
    const deadlineMs = startMs + 72 * 60 * 60 * 1000;
    const diffMs = deadlineMs - nowMs;

    const totalMinutes = Math.max(0, Math.floor(diffMs / (1000 * 60)));
    const hoursRemaining = Math.floor(totalMinutes / 60);
    const minutesRemaining = totalMinutes % 60;

    let urgencyTier: ClaimWithCountdown['urgency_tier'];
    if (claim.status !== 'draft') {
      urgencyTier = 'submitted';
    } else if (!known) {
      urgencyTier = 'unconfirmed';
    } else if (diffMs <= 0) {
      urgencyTier = 'expired';
    } else if (hoursRemaining < 12) {
      urgencyTier = 'critical';
    } else if (hoursRemaining < 36) {
      urgencyTier = 'urgent';
    } else {
      urgencyTier = 'normal';
    }

    return {
      ...claim,
      hours_remaining: known ? hoursRemaining : 0,
      minutes_remaining: known ? minutesRemaining : 0,
      urgency_tier: urgencyTier,
      deadline_iso: known ? new Date(deadlineMs).toISOString() : '',
    };
  });
}

export function detectOutbreaks(
  cases: CropCase[],
  nowMs: number = Date.now()
): OutbreakAlert[] {
  const fourteenDaysMs = 14 * 24 * 60 * 60 * 1000;
  const groups = new Map<string, CropCase[]>();
  const dedupeKeys = new Set<string>();

  for (const c of cases) {
    const ts = new Date(c.created_at.replace(' ', 'T') + (c.created_at.includes('T') ? '' : 'Z')).getTime();
    if (!Number.isNaN(ts) && nowMs - ts > fourteenDaysMs) continue;

    // Prevent duplicate reports from the same farmer inflating cluster counts
    const dedupeKey = `${c.farmer_name.toLowerCase()}::${c.district.toLowerCase()}::${c.village.toLowerCase()}::${c.crop_name.toLowerCase()}::${(c.expert_corrected_problem || c.predicted_problem_id).toLowerCase()}`;
    if (dedupeKeys.has(dedupeKey)) continue;
    dedupeKeys.add(dedupeKey);

    const key = `${c.district.toLowerCase()}::${c.village.toLowerCase()}::${c.crop_name.toLowerCase()}::${(c.expert_corrected_problem || c.predicted_problem_id).toLowerCase()}`;
    const list = groups.get(key) ?? [];
    list.push(c);
    groups.set(key, list);
  }

  const alerts: OutbreakAlert[] = [];
  for (const group of groups.values()) {
    if (group.length >= (group[0].is_demo ? 2 : 3)) {
      const sorted = [...group].sort((a, b) => b.created_at.localeCompare(a.created_at));
      const latest = sorted[0];
      const verifiedCount = group.filter((g) => g.expert_verified === 1).length;
      alerts.push({
        district: latest.district, village:latest.village,
        pincode: latest.pincode,
        problem_id: latest.predicted_problem_id,
        problem_name: latest.expert_corrected_problem || latest.predicted_problem_name,
        crop_name: latest.crop_name,
        case_count: group.length,
        verified_count: verifiedCount,
        latest_case_date: latest.created_at.slice(0, 10),
        status: verifiedCount === group.length ? 'expert_reviewed' : 'suspected_cluster',
        severity: group.length >= 3 ? 'critical' : 'warning',
      });
    }
  }

  return alerts.sort((a, b) => b.case_count - a.case_count);
}

export function getStormSurvivalAdvice(
  cropName: string,
  growthStage: string,
  calamityType: CalamityType,
  soilType: string = 'alluvial'
): StormSurvivalAdvice {
  const stage = growthStage.toLowerCase();
  const crop = cropName.toLowerCase();

  let headline = `Immediate Storm Protection for ${cropName} (${growthStage})`;
  let riskLevel: 'high' | 'medium' | 'low' =
    calamityType === 'cyclone' || calamityType === 'hailstorm' ? 'high' : 'medium';

  const steps: string[] = [];

  if (stage.includes('harvest') || stage.includes('mature')) {
    headline = `Emergency Harvest & Dry Storage Alert for ${cropName}`;
    riskLevel = 'high';
    steps.push(
      `Check local warnings and ask your adviser whether early harvest is safe.`,
      'Move cut bundles to raised ground or Panchayat covered godown and cover with waterproof tarpaulin.',
      'Only when safe, photograph damage and contact your insurer promptly.'
    );
  } else if (crop.includes('paddy') || crop.includes('wheat')) {
    steps.push(
      'Open drainage cuts in field bunds so rainwater does not submerge plants above crown/panicle level.',
      'Postpone all urea/fertilizer spraying until wind and rain stop completely.',
      'After the storm passes, inspect within 24 hours for Bacterial Leaf Blight or lodging and report damage promptly.'
    );
  } else if (crop.includes('tomato') || crop.includes('chilli') || crop.includes('banana')) {
    steps.push(
      'Reinforce bamboo/wire staking and tighten ties so cyclone winds do not snap stems.',
      'Clear furrow channels between raised beds to prevent Phytophthora root & fruit rot.',
      'Pick ripe/semi-ripe fruits early and store under dry shade.'
    );
  } else {
    steps.push(
      'Clear field drainage outlets immediately to prevent standing water around roots.',
      'Avoid spraying pesticides during wind or rain—wait for a dry 6-hour window.',
      'Capture geo-tagged/timestamped field photos before and after the storm for documentation when safe.'
    );
  }

  if (soilType === 'black_cotton') {
    steps.push(
      'Black Cotton Soil (Regur) holds waterlogging longer: ask a local adviser about safe drainage.'
    );
  } else if (soilType === 'coastal_saline') {
    steps.push(
      'Coastal Saline Land: ask a local adviser to assess saltwater intrusion.'
    );
  } else if (soilType === 'red_loamy') {
    steps.push(
      'Red Loamy Soil drains fast but erodes easily: place bund/sandbag checks to stop topsoil washout.'
    );
  }

  const voiceScript = `${headline}. ${steps.map((s, i) => `Step ${i + 1}: ${s}`).join(' ')}`;

  return {
    crop_name: cropName,
    growth_stage: growthStage,
    calamity_type: calamityType,
    risk_level: riskLevel,
    headline,
    steps,
    voice_script: voiceScript,
  };
}
