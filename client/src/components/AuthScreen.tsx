import { useState } from 'react';
import {
  Sprout,
  ShieldAlert,
  ArrowRight,
  Volume2,
  CloudLightning,
  CheckCircle2,
  HelpCircle,
  ChevronDown,
  Stethoscope,
  Clock,
  Globe,
} from 'lucide-react';
import { api, setStoredToken, speakText } from '../api';
import { LANG_LABELS, UI_TEXT } from '../i18n';
import { FieldBoundaryAnimation } from './LivingFields';
import type { LangCode, PublicUser } from '../types';

interface Props {
  lang: LangCode;
  onChangeLang: (lang: LangCode) => void;
  onAuthenticated: (user: PublicUser) => void;
}

const FAQS = [
  {
    q: 'Villagers may not know English or complex apps—how can they use this?',
    a: 'CropSOS Kavach supports Telugu, Hindi, and English with 1-tap visual crop cards, 1-tap Voice Readout, and Gram Sahayak (Village Volunteer) Mode so one volunteer can manage cases & claims for an entire village.',
  },
  {
    q: 'What if rural internet is too weak to upload crop photos?',
    a: 'Photo upload is completely optional, and if connectivity drops while submitting, reports are saved in your browser offline draft queue and sync automatically when internet returns.',
  },
  {
    q: 'How is this different from existing crop diagnosis apps (like Plantix)?',
    a: 'CropSOS Kavach does not stop at AI suggestions: it labels uncertainty, tracks Day 3/7/14 recovery outcomes by district & soil type, escalates uncertain cases to KVK experts, and includes 72-hour PMFBY storm-loss documentation.',
  },
  {
    q: 'Does CropSOS Kavach guarantee PMFBY insurance approval?',
    a: 'No. CropSOS Kavach is an independent documentation and deadline-tracking assistant—not an authorised insurer or government agency. Final claim approval rests with your PMFBY insurer and agriculture department.',
  },
];

export function AuthScreen({ lang, onChangeLang, onAuthenticated }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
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

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#031811] text-[#f8f6f0]">
      <img
        src="/images/hero-farm.jpg"
        alt="Indian farmland"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover opacity-25 scale-105"
      />
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-br from-[#031811]/95 via-[#062c1e]/85 to-[#031811]/95" />
      <FieldBoundaryAnimation className="fixed bottom-0 left-0 w-full opacity-50" />

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-10">
        {/* Top Bar with Telugu / English / Hindi Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#22c55e]/20 text-[#a3e635] border border-[#22c55e]/40">
              <Sprout className="h-5 w-5 animate-float-slow" />
            </div>
            <span className="text-base font-bold text-[#f8f6f0]">CropSOS Kavach</span>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-[#22c55e]/30 bg-[#062c1e]/80 p-1 text-xs">
            <Globe className="h-3.5 w-3.5 text-[#a3e635] ml-2" />
            {(['te', 'en', 'hi'] as LangCode[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLang(code)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition cursor-pointer ${
                  lang === code ? 'bg-[#22c55e] text-[#031811]' : 'text-[#e7e0d0] hover:text-white'
                }`}
              >
                {LANG_LABELS[code]}
              </button>
            ))}
          </div>
        </div>

        {/* Hero + Auth Split */}
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-5 animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#a3e635]/40 bg-[#062c1e]/90 px-4 py-1.5 text-xs font-semibold text-[#a3e635]">
              {t.brandTag}
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-[#f8f6f0] sm:text-5xl leading-tight">
              {t.heroHeadline}
            </h1>

            <p className="max-w-xl text-sm sm:text-base leading-relaxed text-[#e7e0d0]/85">
              {t.heroSub}
            </p>

            {/* 3-Step Visual Workflow */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-1 animate-fade-up stagger-1">
              <div className="rounded-2xl border border-[#22c55e]/25 bg-[#062c1e]/75 p-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#a3e635]">
                  <Stethoscope className="h-4 w-4" />
                  1. Report &amp; Scan
                </div>
                <p className="mt-1 text-[11px] text-[#e7e0d0]/75">
                  Photo, voice, symptoms &amp; soil type
                </p>
              </div>
              <div className="rounded-2xl border border-[#22c55e]/25 bg-[#062c1e]/75 p-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#22c55e]">
                  <CheckCircle2 className="h-4 w-4" />
                  2. Verify &amp; Treat
                </div>
                <p className="mt-1 text-[11px] text-[#e7e0d0]/75">
                  ICAR/KVK guidance + expert review
                </p>
              </div>
              <div className="rounded-2xl border border-amber-400/30 bg-[#062c1e]/75 p-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                  <Clock className="h-4 w-4" />
                  3. Monitor &amp; Claim
                </div>
                <p className="mt-1 text-[11px] text-[#e7e0d0]/75">
                  Day 3/7/14 recovery &amp; 72h PMFBY
                </p>
              </div>
            </div>

            {/* Feature Photo Cards */}
            <div className="grid grid-cols-2 gap-4 pt-1 animate-fade-up stagger-2">
              <div className="group overflow-hidden rounded-2xl border border-[#22c55e]/25 bg-[#062c1e]/70 transition duration-300 hover:-translate-y-1">
                <img
                  src="/images/crop-healthy.jpg"
                  alt="Healthy crops"
                  className="h-28 w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#a3e635]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Validated Remedies
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#e7e0d0]/75">
                    ICAR sources, PPE, PHI &amp; local recovery %
                  </p>
                </div>
              </div>

              <div className="group overflow-hidden rounded-2xl border border-[#22c55e]/25 bg-[#062c1e]/70 transition duration-300 hover:-translate-y-1">
                <img
                  src="/images/storm-shield.jpg"
                  alt="Storm protection"
                  className="h-28 w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                    <CloudLightning className="h-3.5 w-3.5" />
                    Storm &amp; Soil Shield
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#e7e0d0]/75">
                    72h PMFBY countdown &amp; soil drainage
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Auth Card */}
          <div className="lg:col-span-5 w-full max-w-md mx-auto space-y-4 rounded-3xl border border-[#22c55e]/30 bg-[#062c1e]/90 p-7 shadow-2xl backdrop-blur-xl animate-fade-up stagger-2">
            <div className="text-center">
              <h2 className="text-xl font-bold text-[#f8f6f0]">CropSOS Kavach</h2>
              <p className="mt-1 text-xs text-[#e7e0d0]/75">
                Telugu-first • Offline-ready • Privacy-protected
              </p>
              <button
                type="button"
                onClick={() => speakText(`${t.heroHeadline} ${t.heroSub}`, lang)}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#22c55e]/40 bg-[#031811] px-3.5 py-1 text-xs text-[#a3e635] cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
                {t.voiceGuide}
              </button>
            </div>

            <button
              onClick={handleDemo}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#22c55e] to-[#a3e635] px-4 py-3 text-sm font-bold text-[#031811] shadow-lg transition hover:-translate-y-0.5 disabled:opacity-50 cursor-pointer"
            >
              <ShieldAlert className="h-4 w-4" />
              {t.launchDemo}
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="flex rounded-xl border border-[#22c55e]/20 bg-[#031811] p-1 text-xs">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`flex-1 rounded-lg py-2 font-medium cursor-pointer ${
                  mode === 'login' ? 'bg-[#22c55e] text-[#031811] font-bold' : 'text-[#e7e0d0]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`flex-1 rounded-lg py-2 font-medium cursor-pointer ${
                  mode === 'register' ? 'bg-[#22c55e] text-[#031811] font-bold' : 'text-[#e7e0d0]'
                }`}
              >
                Register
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
                    className="w-full rounded-xl border border-[#22c55e]/30 bg-[#031811] px-3.5 py-2.5 text-sm text-[#f8f6f0]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      placeholder="District"
                      className="w-full rounded-xl border border-[#22c55e]/30 bg-[#031811] px-3 py-2 text-sm text-[#f8f6f0]"
                    />
                    <input
                      required
                      value={village}
                      onChange={(e) => setVillage(e.target.value)}
                      placeholder="Village"
                      className="w-full rounded-xl border border-[#22c55e]/30 bg-[#031811] px-3 py-2 text-sm text-[#f8f6f0]"
                    />
                  </div>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as 'farmer' | 'volunteer' | 'expert')}
                    className="w-full rounded-xl border border-[#22c55e]/30 bg-[#031811] px-3 py-2 text-sm text-[#f8f6f0]"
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
                className="w-full rounded-xl border border-[#22c55e]/30 bg-[#031811] px-3.5 py-2.5 text-sm text-[#f8f6f0]"
              />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full rounded-xl border border-[#22c55e]/30 bg-[#031811] px-3.5 py-2.5 text-sm text-[#f8f6f0]"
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
                    I consent to storing crop reports &amp; photos for diagnosis and anonymised village outbreak alerts (DPDP-aligned).
                  </span>
                </label>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl border border-[#22c55e]/40 bg-[#031811] py-2.5 text-sm font-semibold text-[#f8f6f0] hover:bg-[#22c55e]/15 cursor-pointer"
              >
                {mode === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>
          </div>
        </div>

        {/* FAQ */}
        <div className="rounded-3xl border border-[#22c55e]/20 bg-[#062c1e]/80 p-6 backdrop-blur-xl animate-fade-up stagger-3">
          <div className="flex items-center gap-2 text-[#a3e635] text-xs font-semibold uppercase tracking-wider">
            <HelpCircle className="h-4 w-4" />
            Trust, Safety &amp; How It Works
          </div>
          <div className="mt-3 space-y-2">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-[#22c55e]/20 bg-[#031811]/70 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-[#f8f6f0] cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#a3e635] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-3 text-xs leading-relaxed text-[#e7e0d0]/85 border-t border-[#22c55e]/15 pt-2.5">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
