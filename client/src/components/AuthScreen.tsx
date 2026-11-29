import { useState } from 'react';
import { Sprout, ShieldAlert, ArrowRight, Volume2, CloudLightning, CheckCircle2 } from 'lucide-react';
import { api, setStoredToken, speakText } from '../api';
import type { PublicUser } from '../types';

interface Props {
  onAuthenticated: (user: PublicUser) => void;
}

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
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-10">
      {/* Atmospheric farm background */}
      <img
        src="/images/hero-farm.jpg"
        alt="Indian farmland"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25 scale-105"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-slate-950/95 via-slate-950/80 to-emerald-950/75" />

      <div className="relative z-10 grid w-full max-w-5xl grid-cols-1 items-center gap-8 lg:grid-cols-12">
        {/* Left Hero Showcase */}
        <div className="lg:col-span-6 space-y-5 animate-fade-up">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300 backdrop-blur">
            <Sprout className="h-4 w-4 animate-float-slow" />
            Built for Indian Villages &amp; Gram Sahayaks
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Protect Crops Before the <span className="text-amber-300">Tufan</span>.{' '}
            <span className="text-emerald-400">Save Every Claim</span> After.
          </h1>

          <p className="text-sm leading-relaxed text-slate-300">
            CropSOS Kavach combines <strong>hyper-local treatment efficacy</strong> (ranked by what
            actually worked in your district &amp; soil type) with a live{' '}
            <strong>72-hour PMFBY storm-damage countdown</strong> and 1-tap voice guidance.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="group overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70 backdrop-blur transition duration-300 hover:-translate-y-1">
              <img
                src="/images/crop-healthy.jpg"
                alt="Healthy crops"
                className="h-24 w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="p-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Local Efficacy KB
                </div>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Verified district &amp; soil recovery rates
                </p>
              </div>
            </div>

            <div className="group overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70 backdrop-blur transition duration-300 hover:-translate-y-1">
              <img
                src="/images/storm-shield.jpg"
                alt="Storm protection"
                className="h-24 w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="p-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                  <CloudLightning className="h-3.5 w-3.5" />
                  72h PMFBY Shield
                </div>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Never miss storm claim deadlines
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto space-y-5 rounded-3xl border border-white/10 bg-slate-900/85 p-7 shadow-2xl backdrop-blur-xl animate-fade-up">
          <div className="text-center">
            <h2 className="text-xl font-bold text-white">CropSOS Kavach</h2>
            <p className="mt-1 text-xs text-slate-400">
              Voice-guided • Low-bandwidth ready • Soil-type aware
            </p>
            <button
              type="button"
              onClick={() =>
                speakText(
                  'Welcome to CropSOS Kavach. Tap the green button to open the village demo workspace for crop disease solutions and 72 hour storm insurance claims.'
                )
              }
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-300 transition hover:bg-slate-700 cursor-pointer"
            >
              <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
              Listen (Voice Guide)
            </button>
          </div>

          <button
            onClick={handleDemo}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-900/40 transition duration-200 hover:-translate-y-0.5 hover:from-emerald-500 hover:to-teal-400 disabled:opacity-50 cursor-pointer"
          >
            <ShieldAlert className="h-4 w-4" />
            Launch Village Demo Workspace
            <ArrowRight className="h-4 w-4" />
          </button>

          <div className="relative flex items-center py-0.5">
            <div className="flex-grow border-t border-slate-800" />
            <span className="mx-3 text-[11px] uppercase text-slate-500">or sign in</span>
            <div className="flex-grow border-t border-slate-800" />
          </div>

          <div className="flex rounded-xl border border-slate-800 bg-slate-950 p-1 text-xs">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 rounded-lg py-2 font-medium transition cursor-pointer ${
                mode === 'login' ? 'bg-slate-800 text-white' : 'text-slate-400'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`flex-1 rounded-lg py-2 font-medium transition cursor-pointer ${
                mode === 'register' ? 'bg-slate-800 text-white' : 'text-slate-400'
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
              className="w-full rounded-xl border border-slate-700 bg-slate-800 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 cursor-pointer"
            >
              {mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
