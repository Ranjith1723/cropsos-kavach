import { useState } from 'react';
import { Sprout, ShieldAlert, ArrowRight, Volume2 } from 'lucide-react';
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
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10">
      <div className="w-full max-w-md space-y-6 rounded-3xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <Sprout className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">CropSOS Kavach</h1>
          <p className="mt-1 text-sm text-slate-400">
            Local Crop Problem Intelligence &amp; 72-Hour PMFBY Storm Claim Helper
          </p>
          <button
            type="button"
            onClick={() =>
              speakText(
                'Welcome to CropSOS Kavach. Tap the green button to open the village demo workspace for crop disease solutions and 72 hour storm insurance claims.'
              )
            }
            className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-300 hover:bg-slate-700 cursor-pointer"
          >
            <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
            Listen (Voice Guide)
          </button>
        </div>

        <button
          onClick={handleDemo}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 cursor-pointer"
        >
          <ShieldAlert className="h-4 w-4" />
          Launch Village Demo Workspace
          <ArrowRight className="h-4 w-4" />
        </button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-slate-800" />
          <span className="mx-3 text-xs uppercase text-slate-500">or sign in</span>
          <div className="flex-grow border-t border-slate-800" />
        </div>

        <div className="flex rounded-xl border border-slate-800 bg-slate-950 p-1 text-xs">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 rounded-lg py-2 font-medium cursor-pointer ${
              mode === 'login' ? 'bg-slate-800 text-white' : 'text-slate-400'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`flex-1 rounded-lg py-2 font-medium cursor-pointer ${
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
            className="w-full rounded-xl border border-slate-700 bg-slate-800 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 cursor-pointer"
          >
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
