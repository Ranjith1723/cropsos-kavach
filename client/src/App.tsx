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
  Sparkles,
  CalendarClock,
  ShieldCheck,
  Wifi,
  WifiOff,
  RefreshCw,
  Menu,
  X,
} from 'lucide-react';
import {
  api,
  getOfflineQueue,
  getStoredToken,
  setOfflineQueue,
  setStoredToken,
} from './api';
import { LANG_LABELS, UI_TEXT } from './i18n';
import { LivingFieldScanner, OutbreakPulse, PageTransition } from './components/LivingFields';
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cropFilter, setCropFilter] = useState('ALL');
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [queuedCount, setQueuedCount] = useState(() => getOfflineQueue().length);

  const [tour, setTour] = useState(-1);
  const [resetError, setResetError] = useState('');
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [cases, setCases] = useState<CropCase[]>([]);
  const [claims, setClaims] = useState<ClaimWithCountdown[]>([]);
  const [experts, setExperts] = useState<Expert[]>([]);

  const loadAll = useCallback(async () => {
    const session = getStoredToken();
    const [d, cs, cl, ex] = await Promise.all([
      api.getDashboard(),
      api.getCases(),
      api.getClaims(),
      api.getExperts(),
    ]);
    if (!session || session !== getStoredToken()) return;
    setDashboard(d);
    setCases(cs.cases);
    setClaims(cl.claims);
    setExperts(ex.experts);
  }, []);

  const syncOfflineQueue = useCallback(async () => {
    const session = getStoredToken();
    const queue = getOfflineQueue();
    if (queue.length === 0) return;
    const remaining = [];
    for (const item of queue) {
      if (!session || session !== getStoredToken()) return;
      try {
        if (item.kind === 'case') await api.createCase(item.payload);
        else await api.createClaim(item.payload);
      } catch {
        remaining.push(item);
      }
    }
    if (session !== getStoredToken()) return;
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
    setQueuedCount(getOfflineQueue().length);
    await loadAll();
  }

  function confirmExit() {
    return window.confirm('Leave this workspace? Unsaved forms and any unsynced drafts in this session will be lost.');
  }

  async function resetDemo() {
    if (!user?.is_demo || !confirmExit()) return;
    try {
      const session = await api.loginDemo();
      setStoredToken(session.token);
      setCases([]); setClaims([]); setExperts([]); setDashboard(null);
      setTour(-1); setTab('overview'); setResetError('');
      await handleAuthenticated(session.user);
    } catch {
      setResetError('Unable to refresh demo. Reload the page to reconnect.');
    }
  }

  function handleLogout() {
    if (!confirmExit()) return;
    setCases([]); setClaims([]); setExperts([]); setTour(-1); setResetError('');
    setQueuedCount(0); setTab('overview'); setCropFilter('ALL');
    setStoredToken(null);
    setUser(null);
    setDashboard(null);
    setMobileMenuOpen(false);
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
  const reviewer = Boolean(user.is_demo) || user.role === 'expert';
  const navItems = ([
    { id: 'overview', label: t.tabOverview, icon: LayoutDashboard },
    { id: 'cropsos', label: t.tabReport, icon: Stethoscope },
    { id: 'kavach', label: t.tabKavach, icon: ShieldAlert },
    { id: 'recovery', label: t.tabRecovery, icon: CalendarClock },
    { id: 'experts', label: t.tabExperts, icon: PhoneCall },
    { id: 'expertPortal', label: t.tabExpertPortal, icon: ShieldCheck },
  ] as const).filter(item => reviewer || item.id !== 'expertPortal');
  const steps: [Tab, string][] = [
    ['overview', 'Check the sample village dashboard and spot reports needing attention.'],
    ['cropsos', 'Explore the six reporting steps using fictional farmer details only.'],
    ['expertPortal', 'Review a sample case as a simulated specialist.'],
    ['kavach', 'Inspect a sample claim and its evidence checklist. No claim is sent.'],
    ['recovery', 'Record a follow-up and compare the reported crop condition.'],
    ['experts', 'Explore the illustrative expert directory.'],
  ];
  function visit(index: number) {
    setTour(index);
    if (steps[index]) setTab(steps[index][0]);
  }

  const filteredCases =
    cropFilter === 'ALL' ? cases : cases.filter((c) => c.crop_name === cropFilter);
  const availableCrops = Array.from(new Set(cases.map((c) => c.crop_name)));

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#031811] text-[#f8f6f0]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 border-b border-[#22c55e]/20 bg-[#031811]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#22c55e]/20 text-[#a3e635] border border-[#22c55e]/40">
              <Sprout className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span className="text-base font-bold text-[#f8f6f0] truncate block">
                CropSOS Kavach
              </span>
              <span className="hidden sm:block text-[11px] text-[#e7e0d0]/70 truncate">
                {user.village}, {user.district}
              </span>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 rounded-xl border border-[#22c55e]/20 bg-[#062c1e] p-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                    tab === item.id
                      ? 'bg-[#22c55e] text-[#031811] font-bold shadow'
                      : 'text-[#e7e0d0] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Controls + Mobile Hamburger */}
          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium ${
                isOnline ? 'bg-[#22c55e]/15 text-[#a3e635]' : 'bg-[#fb7185]/20 text-[#fb7185]'
              }`}
            >
              {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              <span className="hidden sm:inline">{isOnline ? 'Online' : 'Offline'}</span>
            </span>

            <select
              value={lang}
              onChange={(e) => void handleChangeLang(e.target.value as LangCode)}
              className="min-h-[36px] rounded-lg border border-[#22c55e]/30 bg-[#062c1e] px-2 py-1 text-xs text-[#f8f6f0]"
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
              className="hidden md:inline-flex min-h-[36px] items-center justify-center rounded-xl border border-[#22c55e]/20 bg-[#062c1e] p-2 text-[#e7e0d0] hover:text-[#fb7185] cursor-pointer"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>

            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[#22c55e]/30 bg-[#062c1e] text-[#a3e635] cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Responsive Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#22c55e]/20 bg-[#062c1e] px-4 py-3 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium cursor-pointer ${
                    tab === item.id
                      ? 'bg-[#22c55e] text-[#031811] font-bold'
                      : 'text-[#e7e0d0] hover:bg-[#031811]/60'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              onClick={handleLogout}
              className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium text-[#fb7185] hover:bg-[#031811]/60 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        )}
      </header>

      {user.is_demo ? (
        <aside className="border-y border-amber-300/20 bg-amber-950/60 text-amber-100 text-xs">
          <div className="mx-auto max-w-7xl flex flex-wrap items-center gap-4 px-5 py-3">
            <span className="mr-auto"><strong>DEMO MODE</strong> / Sample data only. Reviews and claims are simulated. Use fictional details.</span>
            <button className="underline cursor-pointer" onClick={() => visit(tour < 0 ? 0 : -1)}>{tour < 0 ? 'Guided tour' : 'End tour'}</button>
            <button className="underline cursor-pointer" onClick={resetDemo}>Reset demo</button>
            <button className="underline cursor-pointer" onClick={handleLogout}>Exit demo</button>
          </div>
          {resetError && <p role="alert">{resetError}</p>}
          {tour >= 0 && <div className="bg-lime-100 text-emerald-950 flex flex-wrap items-center justify-center gap-4 p-4 text-sm" aria-live="polite">
            <strong>{tour+1} / {steps.length}</strong>{steps[tour][1]}
            {tour > 0 && <button className="underline cursor-pointer" onClick={()=>visit(tour-1)}>Back</button>}
            <button className="cursor-pointer bg-emerald-950 text-white rounded-full px-4 py-2" onClick={()=>visit(tour===steps.length-1 ? -1 : tour+1)}>{tour===steps.length-1 ? 'Finish' : 'Next'}</button>
          </div>}
        </aside>
      ) : <div className="bg-emerald-900 text-center text-sm text-lime-100 py-2">Live workspace / {user.village}, {user.district} / {user.role}</div>}

      {/* Offline / Sync Banner */}
      {(!isOnline || queuedCount > 0) && (
        <div className="border-b border-amber-500/30 bg-amber-950/40 px-4 py-2 text-xs text-amber-200">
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

      {/* Main Container with safe top clearance below sticky header */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {tab === 'overview' && dashboard && (
          <PageTransition>
            <div className="space-y-8">
              {/* Asymmetric Editorial Top Row: Command Summary + Living Fields Scanner */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
                <div className="lg:col-span-5 space-y-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#062c1e] px-3 py-1 text-[11px] font-semibold text-[#a3e635] border border-[#22c55e]/30">
                    <Sprout className="h-3.5 w-3.5" />
                    {user.is_demo ? 'Demo Workspace' : 'Live Farmer Workspace'}
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-[#f8f6f0] leading-tight">
                    Command Center — {user.name}
                  </h1>
                  <p className="text-sm text-[#e7e0d0]/80 leading-relaxed">
                    Prioritized actions across crop emergencies, expert reviews, Day 3/7/14 follow-ups, and 72-hour PMFBY deadlines.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <button
                      onClick={() => setTab('cropsos')}
                      className="min-h-[44px] rounded-xl bg-[#22c55e] px-4 py-2 text-xs font-bold text-[#031811] shadow transition hover:-translate-y-0.5 hover:bg-[#a3e635] cursor-pointer"
                    >
                      + Report Crop Emergency
                    </button>
                    <button
                      onClick={() => setTab('kavach')}
                      className="min-h-[44px] rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25 cursor-pointer"
                    >
                      + 72h PMFBY Claim
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7">
                  {user.is_demo ? <LivingFieldScanner
                    onSelectFeature={(id) => {
                      if (id === 'zone-a') setTab('cropsos');
                      else if (id === 'zone-b' || id === 'zone-c') setTab('kavach');
                    }}
                  /> : <div className="rounded-3xl border border-lime-200/20 bg-emerald-950 p-6">
                      <h3 className="text-xl font-bold">Your crop reports</h3>
                      {cases.length === 0 && <p className="my-4">No reports yet. Register a crop problem to start tracking recovery.</p>}
                      {cases.slice(0, 4).map(record => <div key={record.id} className="flex justify-between border-b border-white/10 py-3 text-sm">
                        <span>{record.crop_name} / {record.village}</span><span>{record.outcome_status}</span>
                      </div>)}
                      <button onClick={()=>setTab('cropsos')} className="mt-5 text-lime-200 underline cursor-pointer">Open CropSOS</button>
                    </div>}
                </div>
              </div>

              {/* Actionable Decision Strip */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <button
                  type="button"
                  onClick={() => setTab('kavach')}
                  className="text-left cursor-pointer rounded-2xl border border-[#fb7185]/40 bg-[#fb7185]/10 p-4 transition hover:-translate-y-1"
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
                    {dashboard.summary.submitted_claims} marked submitted → Open
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setTab(reviewer ? 'expertPortal' : 'experts')}
                  className="text-left cursor-pointer rounded-2xl border border-[#22c55e]/25 bg-[#062c1e]/75 p-4 transition hover:-translate-y-1"
                >
                  <div className="flex items-center justify-between text-xs text-[#e7e0d0]/80">
                    <span>Needs Expert Review</span>
                    <ShieldCheck className="h-4 w-4 text-[#a3e635]" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-white">
                    {dashboard.summary.needs_expert_review}
                  </p>
                  <p className="mt-1 text-xs text-[#e7e0d0]/70">
                    {reviewer ? 'Open Expert Portal' : 'Find local experts'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setTab('recovery')}
                  className="text-left cursor-pointer rounded-2xl border border-[#22c55e]/25 bg-[#062c1e]/75 p-4 transition hover:-translate-y-1"
                >
                  <div className="flex items-center justify-between text-xs text-[#e7e0d0]/80">
                    <span>Pending Follow-Ups</span>
                    <CalendarClock className="h-4 w-4 text-[#22c55e]" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-white">
                    {dashboard.summary.pending_followups}
                  </p>
                  <p className="mt-1 text-xs text-[#e7e0d0]/70">
                    {dashboard.summary.validated_outcomes} outcomes logged → Open
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setTab('cropsos')}
                  className="text-left cursor-pointer rounded-2xl border border-[#22c55e]/25 bg-[#062c1e]/75 p-4 transition hover:-translate-y-1"
                >
                  <div className="flex items-center justify-between text-xs text-[#e7e0d0]/80">
                    <span>Suspected Village Clusters</span>
                    <AlertTriangle className="h-4 w-4 text-amber-400" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-white">
                    {dashboard.summary.active_outbreaks}
                  </p>
                  <p className="mt-1 text-xs text-[#e7e0d0]/70">
                    Deduplicated 14-day radar →
                  </p>
                </button>
              </div>

              {/* Filterable Recent Crop Reports + Urgent 72h Deadlines */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <section className="rounded-2xl border border-[#22c55e]/20 bg-[#062c1e]/60 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-[#f8f6f0]">
                      Recent Crop Reports ({filteredCases.length})
                    </h3>
                    <select
                      value={cropFilter}
                      onChange={(e) => setCropFilter(e.target.value)}
                      className="rounded-lg border border-[#22c55e]/30 bg-[#031811] px-2.5 py-1 text-xs text-[#f8f6f0]"
                    >
                      <option value="ALL">All Crops</option>
                      {availableCrops.map((cr) => (
                        <option key={cr}>{cr}</option>
                      ))}
                    </select>
                  </div>
                  {filteredCases.length === 0 ? (
                    <p className="text-sm text-[#e7e0d0]/65">
                      No crop reports found for this filter. Submit a report via CropSOS.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {filteredCases.slice(0, 4).map((c) => (
                        <div
                          key={c.id}
                          onClick={() => setTab('cropsos')}
                          className="cursor-pointer flex items-center justify-between rounded-xl border border-[#22c55e]/15 bg-[#031811]/80 p-3 hover:border-[#a3e635]/40"
                        >
                          <div>
                            <p className="text-sm font-medium text-white">
                              {c.case_code} — {c.crop_name} ({c.expert_corrected_problem || c.predicted_problem_name})
                            </p>
                            <p className="text-xs text-[#e7e0d0]/70">
                              {c.village}, {c.district} • Severity: {c.severity_level}
                            </p>
                          </div>
                          <span className="text-[11px] font-semibold text-[#a3e635]">
                            {c.expert_verified ? 'Verified' : 'AI Draft'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Honest Sample-Size Treatment Outcome Summary */}
                <section className="rounded-2xl border border-[#22c55e]/20 bg-[#062c1e]/60 p-5 space-y-4">
                  <div>
                    <h3 className="flex items-center gap-2 text-base font-semibold text-[#f8f6f0]">
                      <Sparkles className="h-4 w-4 text-[#a3e635]" />
                      Treatment Outcome Summary (Honest Sample Counts)
                    </h3>
                    <p className="text-xs text-[#e7e0d0]/65">
                      Effectiveness % is withheld whenever fewer than 5 resolved follow-ups exist.
                    </p>
                  </div>
                  {dashboard.treatment_leaderboard.length === 0 ? (
                    <p className="text-sm text-[#e7e0d0]/65">
                      No treatment follow-ups recorded yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {dashboard.treatment_leaderboard.map((tr) => (
                        <div
                          key={tr.treatment_id}
                          className="rounded-xl border border-[#22c55e]/15 bg-[#031811]/80 p-3 space-y-1.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#f8f6f0]">{tr.treatment_name}</span>
                            <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                              {tr.validation_status === 'insufficient_sample'
                                ? `Insufficient sample (n=${tr.sample_size})`
                                : `${tr.success_rate}% (${tr.sample_size} cases)`}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-3 text-[11px] text-[#e7e0d0]/75">
                            <span>Recorded: {tr.recorded_cases}</span>
                            <span className="text-[#a3e635]">Successful: {tr.successful_outcomes}</span>
                            <span className="text-[#fb7185]">Unsuccessful: {tr.unsuccessful_outcomes}</span>
                            <span>Missing follow-ups: {tr.missing_followups}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* Privacy-Preserving Village Outbreak Intelligence */}
              {dashboard.outbreaks.length > 0 && (
                <section className="rounded-2xl border border-amber-500/30 bg-[#062c1e]/75 p-5 space-y-3">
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
                          Region: <strong>{ob.district}</strong> (PIN {ob.pincode}) • {ob.case_count}{' '}
                          deduplicated reports • Latest: {ob.latest_case_date}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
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
            lang={lang}
            onRefresh={loadAll}
          />
        )}

        {tab === 'recovery' && <RecoveryView cases={cases} onRefresh={loadAll} />}

        {tab === 'experts' && (
          <PageTransition>
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-[#f8f6f0]">
                  KVK &amp; Agricultural Expert Directory
                </h2>
                <p className="text-sm text-[#e7e0d0]/75">
                  Reference directory for crop verification (sample entries clearly tagged when in demo mode)
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {experts.length === 0 && <p className="text-sm text-lime-100">No verified contacts are listed yet.</p>}
                  {experts.map((ex) => (
                  <div
                    key={ex.id}
                    className="rounded-2xl border border-[#22c55e]/20 bg-[#062c1e]/70 p-5 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-semibold text-white">{ex.name}</h3>
                      <div className="flex items-center gap-1.5">
                        {ex.is_demo === 1 && (
                          <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                            Sample Directory
                          </span>
                        )}
                        <span className="rounded-full bg-[#22c55e]/20 px-2.5 py-0.5 text-xs text-[#a3e635]">
                          {ex.district}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-[#e7e0d0]">
                      {ex.designation} • {ex.organization}
                    </p>
                    <p className="text-xs text-[#e7e0d0]/75">Specialties: {ex.specialty_crops}</p>
                    <p className="text-xs font-semibold text-[#a3e635]">Contact: {ex.phone}</p>
                  </div>
                ))}
              </div>
            </div>
          </PageTransition>
        )}

        {reviewer && tab === 'expertPortal' && <ExpertPortalView cases={cases} onRefresh={loadAll} />}
      </main>
    </div>
  );
}

export default App;
