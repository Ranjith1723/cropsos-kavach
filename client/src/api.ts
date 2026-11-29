import type {
  CalamityType,
  ClaimWithCountdown,
  CropCase,
  DashboardData,
  DiagnosisResult,
  Expert,
  OutcomeStatus,
  PublicUser,
  StormSurvivalAdvice,
} from './types';

const TOKEN_KEY = 'cropsos_kavach_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function speakText(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'en-IN';
  utter.rate = 0.92;
  window.speechSynthesis.speak(utter);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const res = await fetch(path, { ...options, headers });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}

export const api = {
  loginDemo: () => request<{ token: string; user: PublicUser }>('/api/auth/demo', { method: 'POST' }),
  login: (email: string, password: string) =>
    request<{ token: string; user: PublicUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (payload: {
    name: string;
    email: string;
    password: string;
    role: string;
    district: string;
    village: string;
  }) =>
    request<{ token: string; user: PublicUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMe: () => request<{ user: PublicUser }>('/api/auth/me'),

  getDashboard: () => request<DashboardData>('/api/analytics/dashboard'),
  getCases: () => request<{ cases: CropCase[] }>('/api/cases'),
  diagnose: (payload: {
    crop_name: string;
    district: string;
    weather_condition: string;
    symptoms: string[];
    description?: string;
  }) =>
    request<{ diagnoses: DiagnosisResult[] }>('/api/cases/diagnose', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  createCase: (payload: {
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
    selected_treatment_id: string;
    selected_treatment_name: string;
  }) =>
    request<{ crop_case: CropCase; diagnosis: DiagnosisResult }>('/api/cases', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logOutcome: (id: number, outcome_status: Exclude<OutcomeStatus, 'pending'>, outcome_notes: string) =>
    request<{ crop_case: CropCase }>(`/api/cases/${id}/outcome`, {
      method: 'PATCH',
      body: JSON.stringify({ outcome_status, outcome_notes }),
    }),
  escalateCase: (id: number, expert_id: number) =>
    request<{ crop_case: CropCase }>(`/api/cases/${id}/escalate`, {
      method: 'PATCH',
      body: JSON.stringify({ expert_id }),
    }),

  getStormAdvice: (payload: {
    crop_name: string;
    growth_stage: string;
    calamity_type: CalamityType;
    soil_type?: string;
  }) =>
    request<{ advice: StormSurvivalAdvice }>('/api/storm/advice', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getClaims: () => request<{ claims: ClaimWithCountdown[] }>('/api/claims'),
  createClaim: (payload: {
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
  }) =>
    request<{ claim: ClaimWithCountdown }>('/api/claims', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  submitClaim: (id: number) =>
    request<{ claim: ClaimWithCountdown }>(`/api/claims/${id}/submit`, { method: 'POST' }),
  deleteClaim: (id: number) => request<void>(`/api/claims/${id}`, { method: 'DELETE' }),

  getExperts: (district?: string) =>
    request<{ experts: Expert[] }>(
      district ? `/api/experts?district=${encodeURIComponent(district)}` : '/api/experts'
    ),
};
