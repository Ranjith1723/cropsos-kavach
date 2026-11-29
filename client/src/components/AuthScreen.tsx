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
} from 'lucide-react';
import { api, setStoredToken, speakText } from '../api';
import type { PublicUser } from '../types';

interface Props {
  onAuthenticated: (user: PublicUser) => void;
}

const FAQS = [
  {
    q: 'Villagers may not know English or complex apps—how can they use this?',
    a: 'CropSOS Kavach uses 1-tap visual crop cards (with Hindi labels), color-coded risk badges, 1-tap Voice Readout, and Gram Sahayak (Village Volunteer) Mode so one volunteer can manage cases & claims for an entire village.',
  },
  {
    q: 'What if rural internet is too weak to upload crop photos?',
    a: 'Photo upload is completely optional. Farmers or volunteers can run full diagnosis using fast 1-tap symptom & weather cards even on 2G/3G networks.',
  },
  {
    q: 'How is this different from existing crop diagnosis apps (like Plantix)?',
    a: 'Existing apps give generic textbook advice. CropSOS Kavach tracks whether each treatment actually worked (Recovered / Partial / Failed) in that exact district & soil type, and combines it with a 72-hour PMFBY storm-damage claim tracker.',
  },
  {
    q: 'Why is the 72-hour PMFBY countdown so important?',
    a: 'Under India’s Pradhan Mantri Fasal Bima Yojana, localized calamity damage must be reported within 72 hours or claims are rejected. Kavach tracks a live countdown and generates a ready-to-submit claim summary with Before/After photos.',
  },
  {
    q: 'Why does soil / land type matter for storm recovery?',
    a: 'Black Cotton Soil (Regur) retains waterlogging much longer than Red Loamy soil, while Coastal Saline land risks salt intrusion after cyclones. Storm survival steps automatically adapt to the local land type.',
  },
];

export function AuthScreen({ onAuthenticated }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [district, setDistrict] = useState('Guntur');
  const [village, setVillage] = useState('Tadikonda');
  const [role, setRole] = useState<'farmer' | 'volunteer'>('volunteer');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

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
    setLoading(true);
    setError(null);
    try {
      const res =
        mode === 'login'
          ? await api.login(email, password)
          : await api.register({ name, email, password, role, district, village });
      setStoredToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-emerald-950 text-slate-100">
      {/* Vibrant Sunrise & Farmland Backdrop */}
      <img
        src="/images/hero-farm.jpg"
        alt="Indian farmland"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover opacity-30 scale-105"
      />
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-br from-emerald-950/95 via-teal-950/85 to-amber-950/75" />

      {/* Decorative ambient glows */}
      <div className="pointer-events-none fixed -top-24 -left-24 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl" />
      <div className="pointer-events-none fixed bottom-0 right-0 h-96 w-96 rounded-full bg-amber-500/15 blur-3xl" />

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-12">
        {/* Top Hero + Auth Split */}
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Left Hero Showcase */}
          <div className="lg:col-span-7 space-y-5 animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-500/15 px-4 py-1.5 text-xs font-semibold text-amber-200 backdrop-blur">
              <Sprout className="h-4 w-4 text-emerald-300 animate-float-slow" />
              India’s Village Crop Intelligence &amp; 72h Storm Shield
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl leading-tight">
              From{' '}
              <span className="bg-gradient-to-r from-emerald-300 via-teal-200 to-amber-300 bg-clip-text text-transparent animate-gradient-text">
                Field Diagnosis
              </span>{' '}
              to{' '}
              <span className="bg-gradient-to-r from-amber-300 to-yellow-200 bg-clip-text text-transparent">
                72-Hour Storm Claims
              </span>{' '}
              — Built for Every Village.
            </h1>

            <p className="max-w-xl text-sm sm:text-base leading-relaxed text-emerald-100/85">
              Built for villagers &amp; Gram Sahayaks: diagnose crop problems with or without photos,
              pick treatments ranked by <strong>verified local district recovery</strong>, and never miss
              the legal <strong>72-hour storm-damage insurance deadline</strong>.
            </p>

            {/* 3-Step Visual Workflow */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-1 animate-fade-up stagger-1">
              <div className="rounded-2xl border border-emerald-400/20 bg-emerald-900/35 p-3.5 backdrop-blur">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                  <Stethoscope className="h-4 w-4" />
                  1. Tap Crop &amp; Soil
                </div>
                <p className="mt-1 text-[11px] text-emerald-100/75">
                  Visual Hindi/English cards + optional photo
                </p>
              </div>
              <div className="rounded-2xl border border-teal-400/20 bg-teal-900/35 p-3.5 backdrop-blur">
                <div className="flex items-center gap-2 text-xs font-bold text-teal-200">
                  <CheckCircle2 className="h-4 w-4" />
                  2. Local Efficacy
                </div>
                <p className="mt-1 text-[11px] text-emerald-100/75">
                  Ranked by what actually worked nearby
                </p>
              </div>
              <div className="rounded-2xl border border-amber-400/25 bg-amber-900/25 p-3.5 backdrop-blur">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                  <Clock className="h-4 w-4" />
                  3. 72h PMFBY Claim
                </div>
                <p className="mt-1 text-[11px] text-emerald-100/75">
                  Live countdown &amp; ready claim summary
                </p>
              </div>
            </div>

            {/* Feature Photo Cards */}
            <div className="grid grid-cols-2 gap-4 pt-1 animate-fade-up stagger-2">
              <div className="group overflow-hidden rounded-2xl border border-white/15 bg-slate-900/60 backdrop-blur transition duration-300 hover:-translate-y-1.5 hover:border-emerald-400/40">
                <img
                  src="/images/crop-healthy.jpg"
                  alt="Healthy crops"
                  className="h-28 w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Validated Remedies
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-300">
                    ₹/acre cost &amp; district recovery %
                  </p>
                </div>
              </div>

              <div className="group overflow-hidden rounded-2xl border border-white/15 bg-slate-900/60 backdrop-blur transition duration-300 hover:-translate-y-1.5 hover:border-amber-400/40">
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
                  <p className="mt-0.5 text-[11px] text-slate-300">
                    Tailored to Black Cotton, Alluvial &amp; Coastal land
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Auth Card */}
          <div className="lg:col-span-5 w-full max-w-md mx-auto space-y-5 rounded-3xl border border-emerald-400/25 bg-slate-900/85 p-7 shadow-2xl backdrop-blur-xl animate-fade-up stagger-2">
            <div className="text-center">
              <h2 className="text-xl font-bold text-white">CropSOS Kavach</h2>
              <p className="mt-1 text-xs text-emerald-200/80">
                Voice-guided • Low-bandwidth • Soil-aware
              </p>
              <button
                type="button"
                onClick={() =>
                  speakText(
                    'Welcome to CropSOS Kavach. Tap the green button to open the village demo workspace for crop disease solutions and 72 hour storm insurance claims.'
                  )
                }
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs text-emerald-200 transition hover:bg-emerald-500/20 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                Listen (Voice Guide)
              </button>
            </div>

            <button
              onClick={handleDemo}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-amber-500 px-4 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-900/50 transition duration-200 hover:-translate-y-0.5 hover:brightness-110 disabled:opacity-50 cursor-pointer"
            >
              <ShieldAlert className="h-4 w-4" />
              Launch Village Demo Workspace
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="relative flex items-center py-0.5">
              <div className="flex-grow border-t border-slate-800" />
              <span className="mx-3 text-[11px] uppercase text-slate-400">or sign in</span>
              <div className="flex-grow border-t border-slate-800" />
            </div>

            <div className="flex rounded-xl border border-slate-800 bg-slate-950 p-1 text-xs">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`flex-1 rounded-lg py-2 font-medium transition cursor-pointer ${
                  mode === 'login' ? 'bg-emerald-600 text-white' : 'text-slate-400'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`flex-1 rounded-lg py-2 font-medium transition cursor-pointer ${
                  mode === 'register' ? 'bg-emerald-600 text-white' : 'text-slate-400'
                }`}
              >
                Register Farmer / Sahayak
              </button>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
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
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      placeholder="District (e.g. Guntur)"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                    />
                    <input
                      required
                      value={village}
                      onChange={(e) => setVillage(e.target.value)}
                      placeholder="Village"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as 'farmer' | 'volunteer')}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  >
                    <option value="volunteer">Gram Sahayak / Volunteer (Assists Villagers)</option>
                    <option value="farmer">Farmer</option>
                  </select>
                </>
              )}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
              />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl border border-emerald-500/30 bg-slate-800 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 cursor-pointer"
              >
                {mode === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>
          </div>
        </div>

        {/* Interactive FAQ / Common Questions Section */}
        <div className="rounded-3xl border border-white/10 bg-slate-900/75 p-6 sm:p-8 backdrop-blur-xl animate-fade-up stagger-3">
          <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold uppercase tracking-wider">
            <HelpCircle className="h-4 w-4" />
            How It Works &amp; Key Questions Solved
          </div>
          <h2 className="mt-1 text-xl font-bold text-white">
            Designed for Real Village Challenges
          </h2>
          <div className="mt-4 space-y-2.5">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-800 bg-slate-950/70 overflow-hidden transition"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-semibold text-white hover:bg-slate-900/60 cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-emerald-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 text-xs sm:text-sm leading-relaxed text-slate-300 border-t border-slate-800/70 pt-3">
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
