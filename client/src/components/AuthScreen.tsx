import { useState } from 'react';
import {
  Sprout,
  ShieldAlert,
  ArrowRight,
  Volume2,
  CheckCircle2,
  HelpCircle,
  ChevronDown,
  Stethoscope,
  Clock,
  Globe,
  Search,
} from 'lucide-react';
import { api, setStoredToken, speakText } from '../api';
import { LANG_LABELS, UI_TEXT } from '../i18n';
import { LivingFieldScanner } from './LivingFields';
import { CropSosView } from './CropSosView';
import type { CropCase, LangCode, PublicUser } from '../types';

interface Props {
  lang: LangCode;
  onChangeLang: (lang: LangCode) => void;
  onAuthenticated: (user: PublicUser) => void;
}

const FAQS = [
  {
    q: 'Can a farmer report a crop emergency without creating an account?',
    a: 'Yes. Tap "Report Crop Emergency (No Account Needed)" to submit symptoms, photos, and location immediately. You receive a unique Case ID (e.g., CSOS-2026-0006) to track diagnosis and expert feedback using your phone number.',
  },
  {
    q: 'How is Demo Data kept separate from Real Farmer Records?',
    a: 'Demo Mode runs in a strictly isolated demonstration workspace (is_demo = 1). Demo accounts can never access real farmer records, and real accounts never mix demo sample records into production analytics.',
  },
  {
    q: 'Why does CropSOS show "Insufficient sample" on some treatments?',
    a: 'A handful of reports (fewer than 5 resolved follow-ups) cannot prove a treatment is 100% effective. CropSOS displays exact recorded counts, successful/unsuccessful outcomes, missing follow-ups, and authoritative ICAR/KVK sources.',
  },
  {
    q: 'Does CropSOS Kavach guarantee PMFBY insurance approval?',
    a: 'No. CropSOS Kavach is an independent documentation and 72-hour deadline assistant—not an authorised insurer or government agency. Final claim decisions rest with your PMFBY insurer and agriculture department.',
  },
];

export function AuthScreen({ lang, onChangeLang, onAuthenticated }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [showEmergencyWizard, setShowEmergencyWizard] = useState(false);
  const [showTracker, setShowTracker] = useState(false);
  const [trackCode, setTrackCode] = useState('');
  const [trackPhone, setTrackPhone] = useState('');
  const [trackedCase, setTrackedCase] = useState<CropCase | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [district, setDistrict] = useState('Guntur');
  const [village, setVillage] = useState('Tadikonda');
  const [role, setRole] = useState<'farmer' | 'volunteer' | 'expert'>('volunteer');
  const [consentGiven, setConsentGiven] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const t = UI_TEXT[lang];

  async function handleDemo() {
    setLoading(true);
    setError(null);
    try {
      const res = await api.loginDemo();
      setStoredToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (mode === 'register' && !consentGiven) {
      setError('Please confirm data consent before creating an account.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res =
        mode === 'login'
          ? await api.login(email, password)
          : await api.register({
              name,
              email,
              password,
              role,
              district,
              village,
              preferred_language: lang,
              consent_given: consentGiven,
            });
      setStoredToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleTrackLookup(e: React.FormEvent) {
    e.preventDefault();
    setTrackError(null);
    setTrackedCase(null);
    try {
      const res = await api.trackEmergency(trackCode.trim(), trackPhone.trim());
      setTrackedCase(res.crop_case);
    } catch (err) {
      setTrackError(err instanceof Error ? err.message : 'Case not found');
    }
  }

  const inputClass =
    'w-full min-h-[44px] rounded-xl border border-[#22c55e]/30 bg-[#031811] px-3.5 py-2 text-sm text-[#f8f6f0] focus:border-[#a3e635] focus:outline-none';

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#031811] text-[#f8f6f0]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#22c55e]/20 bg-[#031811]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#22c55e]/20 text-[#a3e635] border border-[#22c55e]/40">
              <Sprout className="h-5 w-5 animate-float-slow" />
            </div>
            <div>
              <span className="text-base font-bold text-[#f8f6f0]">CropSOS Kavach</span>
              <span className="hidden md:inline-block ml-2 text-xs text-[#e7e0d0]/70">
                {t.brandTag}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowTracker((v) => !v);
                setShowEmergencyWizard(false);
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#22c55e]/30 bg-[#062c1e] px-3 py-1.5 text-xs font-semibold text-[#e7e0d0] hover:text-white cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 text-[#a3e635]" />
              Track Case ID
            </button>
            <div className="flex items-center gap-1 rounded-xl border border-[#22c55e]/30 bg-[#062c1e] p-1 text-xs">
              <Globe className="h-3.5 w-3.5 text-[#a3e635] ml-1.5" />
              {(['te', 'en', 'hi'] as LangCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLang(code)}
                  className={`rounded-lg px-2 py-1 font-semibold transition cursor-pointer ${
                    lang === code ? 'bg-[#22c55e] text-[#031811]' : 'text-[#e7e0d0] hover:text-white'
                  }`}
                >
                  {LANG_LABELS[code]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-12">
        {/* Track Case Drawer */}
        {showTracker && (
          <section className="rounded-3xl border border-[#22c55e]/30 bg-[#062c1e]/90 p-6 space-y-4 animate-fade-up">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#f8f6f0]">Track Submitted Emergency Report</h2>
              <button
                onClick={() => setShowTracker(false)}
                className="text-xs text-[#e7e0d0]/70 hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
            <form onSubmit={handleTrackLookup} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                required
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value)}
                placeholder="Case ID (e.g. CSOS-2026-0006)"
                className={inputClass}
              />
              <input
                required
                value={trackPhone}
                onChange={(e) => setTrackPhone(e.target.value)}
                placeholder="Phone Number"
                className={inputClass}
              />
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-[#22c55e] px-4 py-2 text-sm font-bold text-[#031811] hover:bg-[#a3e635] cursor-pointer"
              >
                Check Status
              </button>
            </form>
            {trackError && <p className="text-xs text-[#fb7185]">{trackError}</p>}
            {trackedCase && (
              <div className="rounded-2xl border border-[#a3e635]/30 bg-[#031811] p-4 text-xs space-y-1">
                <p className="font-bold text-[#a3e635]">
                  {trackedCase.case_code} — {trackedCase.crop_name} (
                  {trackedCase.expert_corrected_problem || trackedCase.predicted_problem_name})
                </p>
                <p>
                  Severity: <strong className="uppercase">{trackedCase.severity_level}</strong> • Expert Verified:{' '}
                  <strong>{trackedCase.expert_verified ? 'Yes' : 'Pending Review'}</strong>
                </p>
                {trackedCase.expert_notes && <p>Expert Notes: {trackedCase.expert_notes}</p>}
              </div>
            )}
          </section>
        )}

        {/* Guest Emergency Wizard (No Account Required) */}
        {showEmergencyWizard && (
          <section className="rounded-3xl border border-[#a3e635]/40 bg-[#062c1e]/85 p-6 space-y-4 animate-fade-up">
            <div className="flex justify-end">
              <button
                onClick={() => setShowEmergencyWizard(false)}
                className="text-xs font-semibold text-[#e7e0d0]/80 hover:text-white cursor-pointer"
              >
                ← Back to Homepage
              </button>
            </div>
            <CropSosView
              cases={[]}
              experts={[]}
              defaultDistrict="Guntur"
              defaultVillage="Tadikonda"
              lang={lang}
              isGuestEmergency
              onRefresh={async () => {}}
              onOfflineQueued={() => {}}
              onGuestSubmitted={(guestUser) => {
                setTimeout(() => onAuthenticated(guestUser), 1200);
              }}
            />
          </section>
        )}

        {/* Editorial Hero + Signature Living Fields Scanner */}
        {!showEmergencyWizard && (
          <>
            <section className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-6 animate-fade-up">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#a3e635]/35 bg-[#062c1e] px-3.5 py-1.5 text-xs font-semibold text-[#a3e635]">
                  {t.brandTag}
                </div>

                <h1 className="text-3xl font-extrabold tracking-tight text-[#f8f6f0] sm:text-5xl leading-[1.12]">
                  {t.heroHeadline}
                </h1>

                <p className="max-w-xl text-sm sm:text-base leading-relaxed text-[#e7e0d0]/85">
                  {t.heroSub}
                </p>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setShowEmergencyWizard(true)}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#22c55e] to-[#a3e635] px-5 py-2.5 text-sm font-bold text-[#031811] shadow-lg transition hover:-translate-y-0.5 cursor-pointer"
                  >
                    <Stethoscope className="h-4 w-4" />
                    Report Crop Emergency (No Account Needed)
                  </button>
                  <button
                    type="button"
                    onClick={() => speakText(`${t.heroHeadline} ${t.heroSub}`, lang)}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[#22c55e]/35 bg-[#062c1e] px-4 py-2.5 text-xs font-semibold text-[#a3e635] hover:bg-[#22c55e]/15 cursor-pointer"
                  >
                    <Volume2 className="h-4 w-4" />
                    {t.voiceGuide}
                  </button>
                </div>

                {/* Signature Living Fields Scanner */}
                <LivingFieldScanner
                  onSelectFeature={(id) => {
                    if (id === 'zone-a') setShowEmergencyWizard(true);
                  }}
                />
              </div>

              {/* Right Access Card */}
              <div className="lg:col-span-5 w-full max-w-md mx-auto space-y-4 rounded-3xl border border-[#22c55e]/30 bg-[#062c1e]/90 p-7 shadow-2xl animate-fade-up stagger-2">
                <div>
                  <h2 className="text-lg font-bold text-[#f8f6f0]">
                    Sign In or Try Demo Workspace
                  </h2>
                  <p className="mt-1 text-xs text-[#e7e0d0]/75">
                    Demo records are strictly separated from real farmer reports.
                  </p>
                </div>

                <button
                  onClick={handleDemo}
                  disabled={loading}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-2.5 text-sm font-bold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-50 cursor-pointer"
                >
                  <ShieldAlert className="h-4 w-4" />
                  {t.launchDemo} (Illustrative Data)
                  <ArrowRight className="h-4 w-4" />
                </button>

                <div className="flex rounded-xl border border-[#22c55e]/20 bg-[#031811] p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setMode('login')}
                    className={`min-h-[38px] flex-1 rounded-lg font-medium cursor-pointer ${
                      mode === 'login' ? 'bg-[#22c55e] text-[#031811] font-bold' : 'text-[#e7e0d0]'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('register')}
                    className={`min-h-[38px] flex-1 rounded-lg font-medium cursor-pointer ${
                      mode === 'register' ? 'bg-[#22c55e] text-[#031811] font-bold' : 'text-[#e7e0d0]'
                    }`}
                  >
                    Create Real Account
                  </button>
                </div>

                {error && (
                  <div className="rounded-xl border border-[#fb7185]/40 bg-[#fb7185]/15 px-3 py-2 text-xs text-[#fb7185]">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3">
                  {mode === 'register' && (
                    <>
                      <input
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Full Name"
                        className={inputClass}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          required
                          value={district}
                          onChange={(e) => setDistrict(e.target.value)}
                          placeholder="District"
                          className={inputClass}
                        />
                        <input
                          required
                          value={village}
                          onChange={(e) => setVillage(e.target.value)}
                          placeholder="Village"
                          className={inputClass}
                        />
                      </div>
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value as 'farmer' | 'volunteer' | 'expert')}
                        className={inputClass}
                      >
                        <option value="volunteer">Gram Sahayak / Volunteer</option>
                        <option value="farmer">Farmer</option>
                        <option value="expert">Agricultural Expert (KVK)</option>
                      </select>
                    </>
                  )}
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    className={inputClass}
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className={inputClass}
                  />
                  {mode === 'register' && (
                    <label className="flex items-start gap-2 text-[11px] text-[#e7e0d0]/80 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={consentGiven}
                        onChange={(e) => setConsentGiven(e.target.checked)}
                        className="mt-0.5"
                      />
                      <span>
                        I consent to storing crop reports &amp; photos for diagnosis and anonymised village alerts (DPDP-aligned).
                      </span>
                    </label>
                  )}
                  <button
                    type="submit"
                    disabled={loading}
                    className="min-h-[44px] w-full rounded-xl bg-[#22c55e] py-2.5 text-sm font-bold text-[#031811] hover:bg-[#a3e635] cursor-pointer"
                  >
                    {mode === 'login' ? 'Sign In' : 'Create Account'}
                  </button>
                </form>
              </div>
            </section>

            {/* Editorial Workflow Strip (Clean Whitespace, No Box Spam) */}
            <section className="border-y border-[#22c55e]/20 py-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-bold text-[#a3e635]">
                  <Stethoscope className="h-4 w-4" />
                  1. Guided 6-Step Reporting
                </div>
                <p className="text-xs leading-relaxed text-[#e7e0d0]/80">
                  Capture multi-angle field photos, record voice symptoms in Telugu/Hindi/English, and log soil type—even on slow networks.
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-bold text-[#22c55e]">
                  <CheckCircle2 className="h-4 w-4" />
                  2. Scientific &amp; Expert Verification
                </div>
                <p className="text-xs leading-relaxed text-[#e7e0d0]/80">
                  Every treatment cites ICAR/KVK sources, PPE, and Pre-Harvest Interval, with uncertainty warnings and KVK expert review.
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
                  <Clock className="h-4 w-4" />
                  3. Recovery &amp; 72h PMFBY Claims
                </div>
                <p className="text-xs leading-relaxed text-[#e7e0d0]/80">
                  Track Day 3/7/14 crop recovery alongside Before/After photo evidence and 72-hour storm-damage checklists.
                </p>
              </div>
            </section>

            {/* FAQ */}
            <section className="space-y-4">
              <div className="flex items-center gap-2 text-[#a3e635] text-xs font-semibold uppercase tracking-wider">
                <HelpCircle className="h-4 w-4" />
                Transparency, Safety &amp; How It Works
              </div>
              <div className="space-y-2">
                {FAQS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div
                      key={idx}
                      className="rounded-2xl border border-[#22c55e]/20 bg-[#062c1e]/60 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="flex min-h-[48px] w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-[#f8f6f0] cursor-pointer"
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          className={`h-4 w-4 text-[#a3e635] shrink-0 transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-3.5 text-xs leading-relaxed text-[#e7e0d0]/85 border-t border-[#22c55e]/15 pt-2.5">
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
