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
  CalendarClock,
  ShieldCheck,
  Wifi,
  WifiOff,
  RefreshCw,
} from 'lucide-react';
import {
  api,
  getOfflineQueue,
  getStoredToken,
  setOfflineQueue,
  setStoredToken,
} from './api';
import { LANG_LABELS, UI_TEXT } from './i18n';
import { FieldBoundaryAnimation, OutbreakPulse, PageTransition } from './components/LivingFields';
import type {
  ClaimWithCountdown,
  CropCase,
  DashboardData,
  Expert,
  LangCode,
  PublicUser,
} from './types';
import { AuthScreen } from './components/AuthScreen';
import { CropSosView } from './components/CropSosView';
import { KisanKavachView } from './components/KisanKavachView';
import { RecoveryView } from './components/RecoveryView';
import { ExpertPortalView } from './components/ExpertPortalView';

type Tab = 'overview' | 'cropsos' | 'kavach' | 'recovery' | 'experts' | 'expertPortal';

export function App() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [lang, setLang] = useState<LangCode>('en');
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState<Tab>('overview');
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [queuedCount, setQueuedCount] = useState(() => getOfflineQueue().length);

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

  const syncOfflineQueue = useCallback(async () => {
    const queue = getOfflineQueue();
    if (queue.length === 0) return;
    const remaining = [];
    for (const item of queue) {
      try {
        if (item.kind === 'case') await api.createCase(item.payload);
        else await api.createClaim(item.payload);
      } catch {
        remaining.push(item);
      }
    }
    setOfflineQueue(remaining);
    setQueuedCount(remaining.length);
    if (remaining.length < queue.length) {
      await loadAll();
    }
  }, [loadAll]);

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      void syncOfflineQueue();
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [syncOfflineQueue]);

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
        setLang(res.user.preferred_language || 'en');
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

  async function handleChangeLang(next: LangCode) {
    setLang(next);
    if (user) {
      try {
        await api.updatePreferences({ preferred_language: next });
      } catch {
        // ignore if offline
      }
    }
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#031811] text-[#a3e635]">
        Loading CropSOS Kavach...
      </div>
    );
  }

  if (!user) {
    return <AuthScreen lang={lang} onChangeLang={setLang} onAuthenticated={handleAuthenticated} />;
  }

  const t = UI_TEXT[lang];

  return (
    <div className="min-h-screen bg-[#031811] text-[#f8f6f0]">
      <header className="sticky top-0 z-30 border-b border-[#22c55e]/20 bg-[#031811]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#22c55e]/20 text-[#a3e635] border border-[#22c55e]/40">
              <Sprout className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold text-[#f8f6f0]">CropSOS Kavach</span>
              <span className="hidden sm:inline-block ml-2 rounded-full bg-[#062c1e] px-2 py-0.5 text-[11px] text-[#e7e0d0]/80">
                {user.village}, {user.district}
              </span>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-1 rounded-xl border border-[#22c55e]/20 bg-[#062c1e] p-1">
            {(
              [
                { id: 'overview', label: t.tabOverview, icon: LayoutDashboard },
                { id: 'cropsos', label: t.tabReport, icon: Stethoscope },
                { id: 'kavach', label: t.tabKavach, icon: ShieldAlert },
                { id: 'recovery', label: t.tabRecovery, icon: CalendarClock },
                { id: 'experts', label: t.tabExperts, icon: PhoneCall },
                { id: 'expertPortal', label: t.tabExpertPortal, icon: ShieldCheck },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                    tab === item.id
                      ? 'bg-[#22c55e] text-[#031811] font-bold shadow'
                      : 'text-[#e7e0d0] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden lg:inline">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium ${
                isOnline
                  ? 'bg-[#22c55e]/15 text-[#a3e635]'
                  : 'bg-[#fb7185]/20 text-[#fb7185]'
              }`}
              title={isOnline ? 'Online' : 'Offline Mode'}
            >
              {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              <span className="hidden sm:inline">{isOnline ? 'Online' : 'Offline'}</span>
            </span>

            <select
              value={lang}
              onChange={(e) => void handleChangeLang(e.target.value as LangCode)}
              className="rounded-lg border border-[#22c55e]/30 bg-[#062c1e] px-2 py-1 text-xs text-[#f8f6f0]"
              aria-label="Language selector"
            >
              {(['te', 'en', 'hi'] as LangCode[]).map((c) => (
                <option key={c} value={c}>
                  {LANG_LABELS[c]}
                </option>
              ))}
            </select>

            <button
              onClick={handleLogout}
              className="rounded-xl border border-[#22c55e]/20 bg-[#062c1e] p-2 text-[#e7e0d0] hover:text-[#fb7185] cursor-pointer"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Offline / Sync Banner */}
      {(!isOnline || queuedCount > 0) && (
        <div className="border-b border-amber-500/30 bg-amber-950/50 px-4 py-2 text-xs text-amber-200">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <span>
              {!isOnline
                ? t.offlineBanner
                : `${queuedCount} offline draft report(s) ready to sync.`}
            </span>
            {isOnline && queuedCount > 0 && (
              <button
                onClick={() => void syncOfflineQueue()}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 font-bold text-[#031811] cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                {t.syncNow}
              </button>
            )}
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {tab === 'overview' && dashboard && (
          <PageTransition>
            <div className="space-y-6">
              {/* Living Fields Hero Banner */}
              <div className="relative overflow-hidden rounded-3xl border border-[#22c55e]/25 bg-[#062c1e] shadow-2xl">
                <img
                  src="/images/hero-farm.jpg"
                  alt="Village Command Center"
                  className="absolute inset-0 h-full w-full object-cover opacity-25"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#031811] via-[#062c1e]/85 to-[#031811]/70" />
                <FieldBoundaryAnimation className="absolute bottom-0 right-0 w-2/3 opacity-40" />
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 p-6">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#22c55e]/20 px-3 py-1 text-[11px] font-semibold text-[#a3e635] border border-[#22c55e]/30">
                      <Sprout className="h-3.5 w-3.5 animate-float-slow" />
                      {t.brandTag}
                    </span>
                    <h1 className="mt-2 text-2xl font-bold text-[#f8f6f0]">
                      Village Command Center — {user.name}
                    </h1>
                    <p className="mt-1 max-w-2xl text-sm text-[#e7e0d0]/80">
                      REPORT → DIAGNOSE → VERIFY → TREAT → MONITOR → RECOVER
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setTab('cropsos')}
                      className="rounded-xl bg-[#22c55e] px-4 py-2 text-xs font-bold text-[#031811] shadow transition hover:-translate-y-0.5 hover:bg-[#a3e635] cursor-pointer"
                    >
                      + Report Crop Emergency
                    </button>
                    <button
                      onClick={() => setTab('kavach')}
                      className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-[#031811] shadow transition hover:-translate-y-0.5 hover:bg-amber-400 cursor-pointer"
                    >
                      + 72h PMFBY Claim
                    </button>
                  </div>
                </div>
              </div>

              {/* KPI Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div
                  onClick={() => setTab('kavach')}
                  className="cursor-pointer rounded-2xl border border-[#fb7185]/40 bg-[#fb7185]/10 p-4 transition hover:-translate-y-1"
                >
                  <div className="flex items-center justify-between text-xs text-[#fb7185]">
                    <span>Urgent 72h PMFBY Claims</span>
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#fb7185]/20 animate-pulse-ring">
                      <Clock className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <p className="mt-2 text-2xl font-bold text-white">
                    {dashboard.summary.urgent_72h_claims}
                  </p>
                  <p className="mt-1 text-xs text-[#e7e0d0]/75">
                    {dashboard.summary.submitted_claims} submitted
                  </p>
                </div>

                <div
                  onClick={() => setTab('recovery')}
                  className="cursor-pointer rounded-2xl border border-[#22c55e]/25 bg-[#062c1e]/80 p-4 transition hover:-translate-y-1"
                >
                  <div className="flex items-center justify-between text-xs text-[#e7e0d0]/75">
                    <span>Field-Validated Outcomes</span>
                    <CheckCircle2 className="h-4 w-4 text-[#a3e635]" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-white">
                    {dashboard.summary.recovery_rate}%
                  </p>
                  <p className="mt-1 text-xs text-[#e7e0d0]/70">
                    Across {dashboard.summary.validated_outcomes} farmer-logged follow-ups
                  </p>
                </div>

                <div className="rounded-2xl border border-[#22c55e]/25 bg-[#062c1e]/80 p-4">
                  <div className="flex items-center justify-between text-xs text-[#e7e0d0]/75">
                    <span>Suspected / Confirmed Clusters</span>
                    <AlertTriangle className="h-4 w-4 text-amber-400" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-white">
                    {dashboard.summary.active_outbreaks}
                  </p>
                  <p className="mt-1 text-xs text-[#e7e0d0]/70">
                    Privacy-safe village aggregation (14d)
                  </p>
                </div>

                <div className="rounded-2xl border border-[#22c55e]/25 bg-[#062c1e]/80 p-4">
                  <div className="flex items-center justify-between text-xs text-[#e7e0d0]/75">
                    <span>Total CropSOS Cases</span>
                    <Sprout className="h-4 w-4 text-[#22c55e]" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-white">
                    {dashboard.summary.total_cases}
                  </p>
                  <p className="mt-1 text-xs text-[#e7e0d0]/70">
                    Click Expert Portal to verify cases
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div className="rounded-2xl border border-[#22c55e]/20 bg-[#062c1e]/70 p-5 space-y-3">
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
                    <p className="text-sm text-[#e7e0d0]/70">No pending draft claims.</p>
                  ) : (
                    dashboard.urgent_claims.map((cl) => (
                      <div
                        key={cl.id}
                        className="flex items-center justify-between rounded-xl border border-[#22c55e]/20 bg-[#031811]/80 p-3"
                      >
                        <div>
                          <p className="text-sm font-medium text-white">
                            {cl.farmer_name} — {cl.crop_name} ({cl.village})
                          </p>
                          <p className="text-xs text-[#e7e0d0]/70">
                            {cl.calamity_type.replace('_', ' ')} • {cl.estimated_loss_pct}% loss
                          </p>
                        </div>
                        <span className="rounded-full bg-[#fb7185]/20 px-2.5 py-1 text-xs font-bold text-[#fb7185]">
                          {cl.hours_remaining}h {cl.minutes_remaining}m left
                        </span>
                      </div>
                    ))
                  )}
                </div>

                <div className="rounded-2xl border border-[#22c55e]/20 bg-[#062c1e]/70 p-5 space-y-3">
                  <h3 className="flex items-center gap-2 text-base font-semibold text-white">
                    <Sparkles className="h-4 w-4 text-[#a3e635]" />
                    Locally Validated Treatment Efficacy
                  </h3>
                  {dashboard.treatment_leaderboard.map((tr) => (
                    <div key={tr.treatment_id} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#f8f6f0] font-medium">{tr.treatment_name}</span>
                        <span className="text-[#a3e635] font-semibold">
                          {tr.success_rate}% ({tr.sample_size} logged)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#031811] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#22c55e] to-[#a3e635]"
                          style={{ width: `${tr.success_rate}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Privacy-Preserving Outbreak Radar */}
              {dashboard.outbreaks.length > 0 && (
                <div className="rounded-2xl border border-amber-500/30 bg-[#062c1e]/80 p-5 space-y-3">
                  <h3 className="flex items-center gap-2 text-base font-semibold text-amber-200">
                    <AlertTriangle className="h-4 w-4 text-amber-400" />
                    Village-Level Outbreak Intelligence (Farmer PII Protected)
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {dashboard.outbreaks.map((ob, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-amber-500/25 bg-[#031811]/80 p-3.5 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <OutbreakPulse severity={ob.severity} />
                            <span className="text-sm font-bold text-white">
                              {ob.problem_name} ({ob.crop_name})
                            </span>
                          </div>
                          <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                            {ob.status === 'expert_confirmed' ? 'Expert Confirmed' : 'Suspected Cluster'}
                          </span>
                        </div>
                        <p className="text-xs text-[#e7e0d0]/75">
                          Region: <strong>{ob.district}</strong> (PIN {ob.pincode}) • {ob.case_count} deduplicated reports • Latest: {ob.latest_case_date}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </PageTransition>
        )}

        {tab === 'cropsos' && (
          <CropSosView
            cases={cases}
            experts={experts}
            defaultDistrict={user.district}
            defaultVillage={user.village}
            lang={lang}
            onRefresh={loadAll}
            onOfflineQueued={() => setQueuedCount(getOfflineQueue().length)}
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

        {tab === 'recovery' && <RecoveryView cases={cases} onRefresh={loadAll} />}

        {tab === 'experts' && (
          <PageTransition>
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-[#f8f6f0]">
                  Nearby KVK &amp; Agricultural Experts
                </h2>
                <p className="text-sm text-[#e7e0d0]/75">
                  Connect with Krishi Vigyan Kendra (KVK) specialists for verification
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {experts.map((ex) => (
                  <div
                    key={ex.id}
                    className="rounded-2xl border border-[#22c55e]/20 bg-[#062c1e]/70 p-5 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-semibold text-white">{ex.name}</h3>
                      <span className="rounded-full bg-[#22c55e]/20 px-2.5 py-0.5 text-xs text-[#a3e635]">
                        {ex.district}
                      </span>
                    </div>
                    <p className="text-xs text-[#e7e0d0]">
                      {ex.designation} • {ex.organization}
                    </p>
                    <p className="text-xs text-[#e7e0d0]/75">Specialties: {ex.specialty_crops}</p>
                    <p className="text-xs font-semibold text-[#a3e635]">Helpline: {ex.phone}</p>
                  </div>
                ))}
              </div>
            </div>
          </PageTransition>
        )}

        {tab === 'expertPortal' && <ExpertPortalView cases={cases} onRefresh={loadAll} />}
      </main>
    </div>
  );
}

export default App;
