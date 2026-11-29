export type UserRole = 'farmer' | 'volunteer' | 'expert';

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  district: string;
  village: string;
  created_at: string;
}

export type OutcomeStatus = 'pending' | 'recovered' | 'partial' | 'failed';

export interface CropCase {
  id: number;
  user_id: number;
  farmer_name: string;
  district: string;
  village: string;
  pincode: string;
  crop_name: string;
  growth_stage: string;
  weather_condition: string;
  symptoms: string[];
  description: string;
  photo_data: string;
  predicted_problem_id: string;
  predicted_problem_name: string;
  confidence_score: number;
  selected_treatment_id: string;
  selected_treatment_name: string;
  outcome_status: OutcomeStatus;
  outcome_notes: string;
  escalated_expert_id: number | null;
  created_at: string;
}

export type CalamityType = 'cyclone' | 'heavy_rain' | 'hailstorm' | 'waterlogging';
export type ClaimStatus = 'draft' | 'submitted' | 'inspected' | 'approved';

export interface ClaimWithCountdown {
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
  created_at: string;
  hours_remaining: number;
  minutes_remaining: number;
  urgency_tier: 'critical' | 'urgent' | 'normal' | 'expired' | 'submitted';
  deadline_iso: string;
}

export interface TreatmentOption {
  id: string;
  name: string;
  type: 'organic' | 'biological' | 'chemical';
  cost_per_acre_inr: number;
  phi_days: number;
  dosage: string;
  local_success_rate: number | null;
  local_sample_size: number;
  global_efficacy: number;
}

export interface DiagnosisResult {
  problem_id: string;
  problem_name: string;
  category: string;
  severity: 'high' | 'medium' | 'low';
  confidence_score: number;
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
}

export interface OutbreakAlert {
  district: string;
  pincode: string;
  problem_id: string;
  problem_name: string;
  crop_name: string;
  case_count: number;
  latest_case_date: string;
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

export interface DashboardData {
  summary: {
    total_cases: number;
    validated_outcomes: number;
    recovery_rate: number;
    active_outbreaks: number;
    total_claims: number;
    urgent_72h_claims: number;
    submitted_claims: number;
  };
  outbreaks: OutbreakAlert[];
  treatment_leaderboard: {
    treatment_id: string;
    treatment_name: string;
    sample_size: number;
    success_rate: number;
  }[];
  urgent_claims: ClaimWithCountdown[];
}
