import type {
  CalamityType,
  CaseFollowup,
  ClaimWithCountdown,
  CropCase,
  DashboardData,
  DiagnosisResult,
  Expert,
  LangCode,
  OutcomeStatus,
  PublicUser,
  StormSurvivalAdvice,
} from './types';

const TOKEN_KEY = 'cropsos_kavach_token';
// Keep sessions independent across tabs and never replay the legacy unowned queue.
function queueKey() {
  const token = getStoredToken();
  if (!token) throw new Error('Sign in to save drafts');
  const encoded = token.split('.')[0].replace(/-/g, '+').replace(/_/g, '/');
  const { session } = JSON.parse(atob(encoded));
  if (!session) throw new Error('Please sign in again');
  return 'cropsos_drafts_' + session;
}

export function getStoredToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) sessionStorage.setItem(TOKEN_KEY, token);
  else sessionStorage.removeItem(TOKEN_KEY);
}

let playing: HTMLAudioElement | undefined;
export function stopSpeech() {
  playing?.pause();
  playing = undefined;
  window.speechSynthesis?.cancel();
  window.dispatchEvent(new CustomEvent('guide'));
}

export function speakText(key: 'home' | 'storm' | 'review' | 'draft' | 'sent', lang: LangCode) {
  const same = playing?.src.endsWith('/' + key + '-' + lang + '.mp3');
  stopSpeech();
  if (same) return;
  const audio = new Audio('/voice/' + key + '-' + lang + '.mp3');
  playing = audio;
  window.dispatchEvent(new CustomEvent('guide', { detail: key }));
  audio.onended = () => {
    if (playing === audio) stopSpeech();
  };
  audio.play().catch(() => {
    if (playing === audio) {
      stopSpeech();
      window.dispatchEvent(new CustomEvent('guide', { detail: 'error' }));
    }
  });
}

export interface OfflineQueuedItem {
  id: string;
  kind: 'case' | 'claim';
  payload: Record<string, unknown>;
  createdAt: string;
}

export function getOfflineQueue(): OfflineQueuedItem[] {
  try {
    const raw = sessionStorage.getItem(queueKey());
    return raw ? (JSON.parse(raw) as OfflineQueuedItem[]) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineItem(kind: 'case' | 'claim', payload: Record<string, unknown>): void {
  const queue = getOfflineQueue();
  queue.push({
    id: `offline-${Date.now()}`,
    kind,
    payload,
    createdAt: new Date().toISOString(),
  });
  sessionStorage.setItem(queueKey(), JSON.stringify(queue));
}

export function setOfflineQueue(items: OfflineQueuedItem[]): void {
  sessionStorage.setItem(queueKey(), JSON.stringify(items));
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
    application?: string;
    name: string;
    email: string;
    password: string;
    role: string;
    district: string;
    village: string;
    preferred_language?: LangCode;
    consent_given?: boolean;
  }) =>
    request<{ token: string; user: PublicUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMe: () => request<{ user: PublicUser }>('/api/auth/me'),
  updatePreferences: (payload: { preferred_language?: LangCode; consent_given?: boolean }) =>
    request<{ user: PublicUser }>('/api/auth/preferences', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getDashboard: () => request<DashboardData>('/api/analytics/dashboard'),
  getCases: () => request<{ cases: CropCase[] }>('/api/cases'),
  emergencyDiagnose: (payload: {
    crop_name: string;
    district: string;
    weather_condition: string;
    symptoms: string[];
    description?: string;
    photo_data?: string;
    is_spreading?: boolean;
    affected_area_acres?: number;
  }) =>
    request<{ diagnoses: DiagnosisResult[] }>('/api/emergency/diagnose', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  emergencyReport: (payload: Record<string, unknown>) =>
    request<{ crop_case: CropCase; diagnosis: DiagnosisResult; tracking_token: string; user: PublicUser }>(
      '/api/emergency/report',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),
  trackEmergency: (caseCode: string, phone: string) =>
    request<{ crop_case: CropCase }>(
      `/api/emergency/track?case_code=${encodeURIComponent(caseCode)}&phone=${encodeURIComponent(phone)}`,
    ),
  diagnose: (payload: {
    crop_name: string;
    district: string;
    weather_condition: string;
    symptoms: string[];
    description?: string;
    photo_data?: string;
    is_spreading?: boolean;
    affected_area_acres?: number;
  }) =>
    request<{ diagnoses: DiagnosisResult[] }>('/api/cases/diagnose', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  createCase: (payload: Record<string, unknown>) =>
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
  expertReviewCase: (
    id: number,
    corrected_problem: string,
    expert_notes: string,
    review_status: string,
    next_visit: string,
  ) =>
    request<{ crop_case: CropCase }>(`/api/cases/${id}/expert-review`, {
      method: 'PATCH',
      body: JSON.stringify({ corrected_problem, expert_notes, review_status, next_visit }),
    }),

  history: (id: number) =>
    request<{ events: { action: string; actor_role: string; created_at: string; details: string }[] }>(
      '/api/cases/' + id + '/history',
    ),
  getFollowups: (caseId: number) => request<{ followups: CaseFollowup[] }>(`/api/cases/${caseId}/followups`),
  addFollowup: (
    caseId: number,
    payload: {
      followup_day: number;
      condition_status: 'improved' | 'same' | 'worsened' | 'recovered';
      observations: string;
      treatment?: string;
      photo_data?: string;
    },
  ) =>
    request<{ followup: CaseFollowup }>(`/api/cases/${caseId}/followups`, {
      method: 'POST',
      body: JSON.stringify(payload),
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
  createClaim: (payload: Record<string, unknown>) =>
    request<{ claim: ClaimWithCountdown }>('/api/claims', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  submitClaim: (id: number) =>
    request<{ claim: ClaimWithCountdown }>(`/api/claims/${id}/submit`, { method: 'POST' }),
  deleteClaim: (id: number) => request<void>(`/api/claims/${id}`, { method: 'DELETE' }),

  getExperts: (district?: string) =>
    request<{ experts: Expert[] }>(
      district ? `/api/experts?district=${encodeURIComponent(district)}` : '/api/experts',
    ),
};
