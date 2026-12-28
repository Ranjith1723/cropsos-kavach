export type UserRole = 'farmer' | 'volunteer' | 'expert' | 'admin';
export type LangCode = 'te' | 'en' | 'hi';

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  district: string;
  village: string;
  preferred_language: LangCode;
  consent_given: number;
  is_demo: number;
  created_at: string;
}

export type OutcomeStatus = 'pending' | 'recovered' | 'partial' | 'failed';
export type SeverityLevel = 'low' | 'moderate' | 'high' | 'critical';

export interface CropCase {
  id: number;
  case_code: string;
  user_id: number | null;
  farmer_name: string;
  contact_phone: string;
  district: string;
  village: string;
  pincode: string;
  soil_type: string;
  crop_name: string;
  crop_variety: string;
  growth_stage: string;
  weather_condition: string;
  symptom_onset_date: string;
  affected_area_acres: number;
  is_spreading: number;
  symptoms: string[];
  description: string;
  photo_data: string;
  photos: string[];
  predicted_problem_id: string;
  predicted_problem_name: string;
  confidence_score: number;
  severity_level: SeverityLevel;
  severity_reason: string;
  selected_treatment_id: string;
  selected_treatment_name: string;
  outcome_status: OutcomeStatus;
  outcome_notes: string;
  next_visit?: string;
  review_status?: string;
  escalated_expert_id: number | null;
  expert_verified: number;
  expert_corrected_problem: string;
  expert_notes: string;
  is_demo: number;
  created_at: string;
}

export interface CaseFollowup {
  id: number;
  case_id: number;
  user_id: number;
  followup_day: number;
  condition_status: 'improved' | 'same' | 'worsened' | 'recovered';
  recorded_by?: string;
  treatment?: string;
  observations: string;
  photo_data: string;
  created_at: string;
}

export type CalamityType = 'cyclone' | 'heavy_rain' | 'hailstorm' | 'waterlogging';
export type ClaimStatus = 'draft' | 'submitted' | 'inspected' | 'approved';

export interface ClaimWithCountdown {
  report_category?: string;
  id: number;
  user_id: number;
  farmer_name: string;
  district: string;
  village: string;
  pincode: string;
  crop_name: string;
  calamity_type: CalamityType;
  calamity_timestamp: string;
  survey_number: string;
  policy_number: string;
  affected_acres: number;
  estimated_loss_pct: number;
  before_photo: string;
  after_photo: string;
  notes: string;
  status: ClaimStatus;
  submitted_at: string | null;
  is_demo: number;
  created_at: string;
  hours_remaining: number;
  minutes_remaining: number;
  urgency_tier: 'unconfirmed' | 'critical' | 'urgent' | 'normal' | 'expired' | 'submitted';
  deadline_iso: string;
}

export interface TreatmentOption {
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
  evidence_label: 'Field-Reported Results' | 'Official Published Guidance' | 'Insufficient Evidence';
  validation_status: 'insufficient_sample' | 'preliminary_field_data' | 'validated_field_data';
  local_success_rate: number | null;
  local_sample_size: number;
  successful_outcomes: number;
  unsuccessful_outcomes: number;
  missing_followups: number;
  global_efficacy: number;
}

export interface DiagnosisResult {
  problem_id: string;
  problem_name: string;
  category: string;
  severity: SeverityLevel;
  severity_reason: string;
  confidence_score: number;
  uncertainty_level: 'high_confidence' | 'moderate_uncertainty' | 'low_confidence' | 'unsupported';
  uncertainty_note: string;
  image_quality_note: string;
  alternative_possibilities: string[];
  summary: string;
  preventive_steps: string[];
  treatments: TreatmentOption[];
}

export interface Expert {
  id: number;
  name: string;
  designation: string;
  organization: string;
  district: string;
  specialty_crops: string;
  phone: string;
  available: number;
  is_demo: number;
}

export interface OutbreakAlert {
  village?:string;
  district: string;
  pincode: string;
  problem_id: string;
  problem_name: string;
  crop_name: string;
  case_count: number;
  verified_count: number;
  latest_case_date: string;
  status: 'expert_reviewed' | 'suspected_cluster';
  severity: 'critical' | 'warning';
}

export interface StormSurvivalAdvice {
  crop_name: string;
  growth_stage: string;
  calamity_type: CalamityType;
  risk_level: 'high' | 'medium' | 'low';
  headline: string;
  steps: string[];
  voice_script: string;
}

export interface TreatmentLeaderboardEntry {
  treatment_id: string;
  treatment_name: string;
  recorded_cases: number;
  successful_outcomes: number;
  unsuccessful_outcomes: number;
  missing_followups: number;
  sample_size: number;
  validation_status: 'insufficient_sample' | 'preliminary_field_data' | 'validated_field_data';
  success_rate: number | null;
}

export interface DashboardData {
  is_demo: boolean;
  summary: {
    total_cases: number;
    validated_outcomes: number;
    pending_followups: number;
    needs_expert_review: number;
    recovery_rate: number | null;
    active_outbreaks: number;
    total_claims: number;
    urgent_72h_claims: number;
    submitted_claims: number;
  };
  outbreaks: OutbreakAlert[];
  treatment_leaderboard: TreatmentLeaderboardEntry[];
  urgent_claims: ClaimWithCountdown[];
}
