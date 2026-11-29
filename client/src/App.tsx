import { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Stethoscope,
  ShieldAlert,
  PhoneCall,
  LogOut,
  Sprout,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { api, getStoredToken, setStoredToken } from './api';
import type {
  ClaimWithCountdown,
  CropCase,
  DashboardData,
  Expert,
  PublicUser,
} from './types';
import { AuthScreen } from './components/AuthScreen';
import { CropSosView } from './components/CropSosView';
import { KisanKavachView } from './components/KisanKavachView';

type Tab = 'overview' | 'cropsos' | 'kavach' | 'experts';

export function App() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState<Tab>('overview');

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [cases, setCases] = useState<CropCase[]>([]);
  const [claims, setClaims] = useState<ClaimWithCountdown[]>([]);
  const [experts, setExperts] = useState<Expert[]>([]);

  const loadAll = useCallback(async () => {
    const [d, cs, cl, ex] = await Promise.all([
      api.getDashboard(),
      api.getCases(),
      api.getClaims(),
      api.getExperts(),
    ]);
    setDashboard(d);
    setCases(cs.cases);
    setClaims(cl.claims);
    setExperts(ex.experts);
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setChecking(false);
      return;
    }
    api
      .getMe()
      .then((res) => {
        setUser(res.user);
        return loadAll();
      })
      .catch(() => setStoredToken(null))
      .finally(() => setChecking(false));
  }, [loadAll]);

  async function handleAuthenticated(u: PublicUser) {
    setUser(u);
    await loadAll();
  }

  function handleLogout() {
    setStoredToken(null);
    setUser(null);
    setDashboard(null);
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-400">
        Loading CropSOS Kavach...
      </div>
    );
  }

  if (!user) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              <Sprout className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold text-white">CropSOS Kavach</span>
              <span className="hidden sm:inline-block ml-2 rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-slate-400">
                {user.village}, {user.district}
              </span>
            </div>
          </div>

          <nav className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 p-1">
            {(
              [
                { id: 'overview', label: 'Overview', icon: LayoutDashboard },
                { id: 'cropsos', label: 'CropSOS', icon: Stethoscope },
                { id: 'kavach', label: '72h PMFBY', icon: ShieldAlert },
                { id: 'experts', label: 'KVK Experts', icon: PhoneCall },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                    tab === item.id
                      ? 'bg-emerald-600 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <button
            onClick={handleLogout}
            className="rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-400 hover:text-rose-400 cursor-pointer"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {tab === 'overview' && dashboard && (
          <div className="space-y-6 animate-fade-up">
            {/* Visual Hero Banner */}
            <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-slate-900 shadow-2xl">
              <img
                src="/images/hero-farm.jpg"
                alt="Village Command Center"
                className="absolute inset-0 h-full w-full object-cover opacity-30"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/85 to-emerald-950/60" />
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 p-6">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-semibold text-emerald-300 border border-emerald-500/30">
                    <Sprout className="h-3.5 w-3.5 animate-float-slow" />
                    Live Village Intelligence
                  </span>
                  <h1 className="mt-2 text-2xl font-bold text-white">
                    Village Command Center — {user.name}
                  </h1>
                  <p className="mt-1 max-w-2xl text-sm text-slate-300">
                    Real-time 72-hour storm-damage PMFBY deadlines, district crop outbreaks, and locally validated treatment efficacy
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setTab('cropsos')}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow transition hover:-translate-y-0.5 hover:bg-emerald-500 cursor-pointer"
                  >
                    + Diagnose Crop
                  </button>
                  <button
                    onClick={() => setTab('kavach')}
                    className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white shadow transition hover:-translate-y-0.5 hover:bg-amber-500 cursor-pointer"
                  >
                    + 72h Storm Claim
                  </button>
                </div>
              </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div
                onClick={() => setTab('kavach')}
                className="cursor-pointer rounded-2xl border border-rose-500/40 bg-rose-950/25 p-4 transition duration-200 hover:-translate-y-1 hover:border-rose-400/60"
              >
                <div className="flex items-center justify-between text-xs text-rose-300">
                  <span>Urgent 72h PMFBY Claims</span>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-500/20 animate-pulse-ring">
                    <Clock className="h-3.5 w-3.5" />
                  </span>
                </div>
                <p className="mt-2 text-2xl font-bold text-white">
                  {dashboard.summary.urgent_72h_claims}
                </p>
                <p className="mt-1 text-xs text-rose-200/80">
                  {dashboard.summary.submitted_claims} already submitted
                </p>
              </div>

              <div
                onClick={() => setTab('cropsos')}
                className="cursor-pointer rounded-2xl border border-slate-800 bg-slate-900/70 p-4 hover:border-slate-700"
              >
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Local Treatment Recovery</span>
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                </div>
                <p className="mt-2 text-2xl font-bold text-white">
                  {dashboard.summary.recovery_rate}%
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Across {dashboard.summary.validated_outcomes} validated outcomes
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Active Outbreak Clusters</span>
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                </div>
                <p className="mt-2 text-2xl font-bold text-white">
                  {dashboard.summary.active_outbreaks}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  District clusters in last 14 days
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Total CropSOS Cases</span>
                  <Sprout className="h-4 w-4 text-cyan-400" />
                </div>
                <p className="mt-2 text-2xl font-bold text-white">
                  {dashboard.summary.total_cases}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Building hyper-local knowledge base
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {/* Urgent 72h Claims */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-white">
                    72-Hour PMFBY Claim Deadlines
                  </h3>
                  <button
                    onClick={() => setTab('kavach')}
                    className="text-xs font-medium text-amber-300 hover:underline cursor-pointer"
                  >
                    Manage All →
                  </button>
                </div>
                {dashboard.urgent_claims.length === 0 ? (
                  <p className="text-sm text-slate-400">No pending draft claims.</p>
                ) : (
                  dashboard.urgent_claims.map((cl) => (
                    <div
                      key={cl.id}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-white">
                          {cl.farmer_name} — {cl.crop_name} ({cl.village})
                        </p>
                        <p className="text-xs text-slate-400">
                          {cl.calamity_type.replace('_', ' ')} • {cl.estimated_loss_pct}% loss
                        </p>
                      </div>
                      <span className="rounded-full bg-rose-500/20 px-2.5 py-1 text-xs font-bold text-rose-300">
                        {cl.hours_remaining}h {cl.minutes_remaining}m left
                      </span>
                    </div>
                  ))
                )}
              </div>

              {/* Local Treatment Efficacy Leaderboard */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
                <h3 className="flex items-center gap-2 text-base font-semibold text-white">
                  <Sparkles className="h-4 w-4 text-emerald-400" />
                  Locally Validated Treatment Efficacy
                </h3>
                {dashboard.treatment_leaderboard.map((tr) => (
                  <div key={tr.treatment_id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-200 font-medium">{tr.treatment_name}</span>
                      <span className="text-emerald-300 font-semibold">
                        {tr.success_rate}% ({tr.sample_size} verified)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${tr.success_rate}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Outbreak Radar */}
            {dashboard.outbreaks.length > 0 && (
              <div className="rounded-2xl border border-amber-500/30 bg-amber-950/15 p-5 space-y-3">
                <h3 className="flex items-center gap-2 text-base font-semibold text-amber-200">
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                  Micro-Outbreak Early Warning Radar
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {dashboard.outbreaks.map((ob, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-amber-500/25 bg-slate-950/70 p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-white">
                          {ob.problem_name} ({ob.crop_name})
                        </span>
                        <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-xs font-semibold text-amber-300">
                          {ob.case_count} cases
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        District: <strong className="text-slate-200">{ob.district}</strong> (PIN{' '}
                        {ob.pincode}) • Latest: {ob.latest_case_date}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'cropsos' && (
          <CropSosView
            cases={cases}
            experts={experts}
            defaultDistrict={user.district}
            defaultVillage={user.village}
            onRefresh={loadAll}
          />
        )}

        {tab === 'kavach' && (
          <KisanKavachView
            claims={claims}
            defaultDistrict={user.district}
            defaultVillage={user.village}
            onRefresh={loadAll}
          />
        )}

        {tab === 'experts' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-white">Nearby KVK &amp; Agricultural Experts</h2>
              <p className="text-sm text-slate-400">
                Connect with Krishi Vigyan Kendra (KVK) specialists when local remedies need verification
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {experts.map((ex) => (
                <div
                  key={ex.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-white">{ex.name}</h3>
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs text-emerald-300">
                      {ex.district}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">
                    {ex.designation} • {ex.organization}
                  </p>
                  <p className="text-xs text-slate-400">Specialties: {ex.specialty_crops}</p>
                  <p className="text-xs font-semibold text-cyan-300">Helpline: {ex.phone}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
