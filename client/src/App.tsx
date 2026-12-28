import { FieldScene } from './components/FieldScene';
import { Records } from './components/Records';
import { words, Language } from './words';
import { stopSpeech } from './api';
import { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Stethoscope,
  ShieldAlert,
  PhoneCall,
  LogOut,
  Sprout,
  CalendarClock,
  ShieldCheck,
  Wifi,
  WifiOff,
  RefreshCw,
  Menu,
  X,
} from 'lucide-react';
import { api, getOfflineQueue, getStoredToken, setOfflineQueue, setStoredToken } from './api';
import { LANG_LABELS, UI_TEXT } from './i18n';
import { PageTransition } from './components/LivingFields';
import type { ClaimWithCountdown, CropCase, DashboardData, Expert, LangCode, PublicUser } from './types';
import { AuthScreen } from './components/AuthScreen';
import { CropSosView } from './components/CropSosView';
import { KisanKavachView } from './components/KisanKavachView';
import { RecoveryView } from './components/RecoveryView';
import { ExpertPortalView } from './components/ExpertPortalView';

type Tab = 'overview' | 'cropsos' | 'kavach' | 'recovery' | 'experts' | 'expertPortal';

export function App() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [lang, setLang] = useState<LangCode>(() => {
    const stored = localStorage.getItem('kavach-language');
    return stored === 'hi' || stored === 'te' ? stored : 'en';
  });
  const w = words(lang);
  useEffect(() => {
    document.documentElement.lang = lang;
    return () => stopSpeech();
  }, [lang]);
  const [guide, setGuide] = useState('');
  useEffect(() => {
    const handler = (e: Event) => setGuide((e as CustomEvent).detail || '');
    window.addEventListener('guide', handler);
    return () => window.removeEventListener('guide', handler);
  }, []);
  const audio = guide ? (
    <button
      role="status"
      onClick={stopSpeech}
      className="fixed z-50 bottom-4 right-4 bg-lime-200 text-green-950 shadow-xl rounded-full px-5 py-3 cursor-pointer"
    >
      {guide === 'error' ? w('Audio unavailable') : w('Stop audio')} ×
    </button>
  ) : null;
  const [updated, setUpdated] = useState('');
  const [selectedCase, setSelectedCase] = useState<number>();
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState<Tab>('overview');
  useEffect(() => {
    stopSpeech();
  }, [tab]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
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
    setUpdated(new Date().toLocaleTimeString());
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
        if (!localStorage.getItem('kavach-language')) setLang(res.user.preferred_language || 'en');
        return loadAll();
      })
      .catch(() => setStoredToken(null))
      .finally(() => setChecking(false));
  }, [loadAll]);

  async function handleAuthenticated(u: PublicUser) {
    stopSpeech();
    setUser(u);
    setQueuedCount(getOfflineQueue().length);
    await loadAll();
  }

  function confirmExit() {
    return window.confirm(
      'Leave this workspace? Unsaved forms and any unsynced drafts in this session will be lost.',
    );
  }

  async function resetDemo() {
    if (!user?.is_demo || !confirmExit()) return;
    try {
      const session = await api.loginDemo();
      setStoredToken(session.token);
      setCases([]);
      setClaims([]);
      setExperts([]);
      setDashboard(null);
      setTour(-1);
      setTab('overview');
      setResetError('');
      await handleAuthenticated(session.user);
    } catch {
      setResetError('Unable to refresh demo. Reload the page to reconnect.');
    }
  }

  function handleLogout() {
    if (!confirmExit()) return;
    setCases([]);
    setClaims([]);
    setExperts([]);
    setTour(-1);
    setResetError('');
    setQueuedCount(0);
    setTab('overview');
    setSelectedCase(undefined);
    stopSpeech();
    setStoredToken(null);
    setUser(null);
    setDashboard(null);
    setMobileMenuOpen(false);
  }

  async function handleChangeLang(next: LangCode) {
    stopSpeech();
    localStorage.setItem('kavach-language', next);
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
    return (
      <Language.Provider value={lang}>
        {audio}
        <AuthScreen lang={lang} onChangeLang={handleChangeLang} onAuthenticated={handleAuthenticated} />
      </Language.Provider>
    );
  }

  const t = UI_TEXT[lang];
  const reviewer = Boolean(user.is_demo) || user.role === 'expert';
  const navItems = (
    [
      { id: 'overview', label: t.tabOverview, icon: LayoutDashboard },
      { id: 'cropsos', label: t.tabReport, icon: Stethoscope },
      { id: 'kavach', label: t.tabKavach, icon: ShieldAlert },
      { id: 'recovery', label: t.tabRecovery, icon: CalendarClock },
      { id: 'experts', label: t.tabExperts, icon: PhoneCall },
      { id: 'expertPortal', label: t.tabExpertPortal, icon: ShieldCheck },
    ] as const
  ).filter((item) => reviewer || item.id !== 'expertPortal');
  const steps: [Tab, string][] = [
    ['overview', 'Check the sample village dashboard and spot reports needing attention.'],
    ['cropsos', 'Explore the six reporting steps using fictional farmer details only.'],
    ['expertPortal', 'Review a sample case as a simulated specialist.'],
    ['kavach', 'Inspect a sample claim and its evidence checklist. No claim is sent.'],
    ['recovery', 'Record a follow-up and compare the reported crop condition.'],
    ['experts', 'Explore the illustrative expert directory.'],
  ];
  function visit(index: number) {
    stopSpeech();
    setTour(index);
    if (steps[index]) setTab(steps[index][0]);
    window.scrollTo(0, 0);
  }

  return (
    <Language.Provider value={lang}>
      {audio}
      <div className={'workspace overflow-x-clip text-[#f8f6f0] ' + (tour >= 0 ? 'tour-active' : '')}>
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-40 border-b border-[#22c55e]/20 bg-[#031811]/95 backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#22c55e]/20 text-[#a3e635] border border-[#22c55e]/40">
                <Sprout className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[13px] sm:text-base font-bold text-[#f8f6f0] block leading-tight">
                  CropSOS Kavach
                </span>
                <span className="hidden sm:block text-[11px] text-[#e7e0d0]/70 truncate">
                  {user.is_demo ? w('Demo · Sample data') : w('Live workspace')} · {user.village}
                </span>
              </div>
            </div>

            <span className="sm:hidden text-[10px] text-lime-200">
              {user.is_demo ? w('Demo') : w('Live')}
            </span>
            {/* Desktop Navigation */}
            <nav className="hidden xl:flex items-center gap-1 rounded-xl border border-[#22c55e]/20 bg-[#062c1e] p-1">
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
                className={`hidden sm:inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium ${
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
                className="hidden xl:inline-flex min-h-[36px] items-center justify-center rounded-xl border border-[#22c55e]/20 bg-[#062c1e] p-2 text-[#e7e0d0] hover:text-[#fb7185] cursor-pointer"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>

              <button
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="xl:hidden inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[#22c55e]/30 bg-[#062c1e] text-[#a3e635] cursor-pointer"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Responsive Drawer */}
          {mobileMenuOpen && (
            <div className="xl:hidden border-t border-[#22c55e]/20 bg-[#062c1e] px-4 py-3 space-y-1.5">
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
                <span>{w('Sign Out')}</span>
              </button>
            </div>
          )}
        </header>

        {user.is_demo ? (
          <aside className="border-y border-amber-300/20 bg-amber-950/60 text-amber-100 text-xs">
            <div className="mx-auto max-w-7xl flex flex-wrap items-center gap-4 px-5 py-3">
              <span className="mr-auto">
                <strong>{w('Demo · Sample data')}</strong> /{' '}
                {w('Simulated reviews and claims. Use fictional details.')}
              </span>
              <button className="underline cursor-pointer" onClick={() => visit(tour < 0 ? 0 : -1)}>
                {w(tour < 0 ? w('Presentation mode') : w('End tour'))}
              </button>
              <button className="operations underline cursor-pointer" onClick={resetDemo}>
                {w('Reset demo')}
              </button>
              <button className="operations underline cursor-pointer" onClick={handleLogout}>
                {w('Exit demo')}
              </button>
            </div>
            {resetError && <p role="alert">{resetError}</p>}
            {tour >= 0 && (
              <div
                className="bg-lime-100 text-emerald-950 flex flex-wrap items-center justify-center gap-4 p-4 text-sm"
                aria-live="polite"
              >
                <strong>
                  {tour + 1} / {steps.length}
                </strong>
                {w(steps[tour][1])}
                {tour > 0 && (
                  <button className="underline cursor-pointer" onClick={() => visit(tour - 1)}>
                    {w('Back')}
                  </button>
                )}
                <button
                  className="cursor-pointer bg-emerald-950 text-white rounded-full px-4 py-2"
                  onClick={() => visit(tour === steps.length - 1 ? -1 : tour + 1)}
                >
                  {w(tour === steps.length - 1 ? w('Finish') : w('Next'))}
                </button>
              </div>
            )}
          </aside>
        ) : (
          <div className="bg-emerald-900 text-center text-sm text-lime-100 py-2">
            {import.meta.env.VITE_PERSISTENT !== 'true' &&
              w('Temporary storage. Use fictional details only.')}{' '}
            / {w('Live workspace')} · {user.village} / {w(user.role)}
          </div>
        )}

        {/* Offline / Sync Banner */}
        {(!isOnline || queuedCount > 0) && (
          <div className="border-b border-amber-500/30 bg-amber-950/40 px-4 py-2 text-xs text-amber-200">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
              <span>
                {!isOnline ? t.offlineBanner : `${queuedCount} offline draft report(s) ready to sync.`}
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
          <FieldScene
            view={tab}
            title={navItems.find((n) => n.id === tab)?.label || ''}
            place={user.village + ' · ' + user.district + ' / ' + w(user.role)}
          >
            {tab === 'overview' && (
              <>
                <button onClick={() => setTab('cropsos')}>+ {t.tabReport}</button>
                <button onClick={() => setTab('kavach')}>{w('Document damage')} →</button>
              </>
            )}
          </FieldScene>
          {tab === 'overview' && dashboard && (
            <Records
              cases={cases}
              data={dashboard}
              updated={updated}
              refresh={loadAll}
              open={(target, id) => {
                setSelectedCase(id);
                setTab(target);
                window.scrollTo(0, 0);
              }}
            />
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

          {tab === 'recovery' && <RecoveryView initialId={selectedCase} cases={cases} onRefresh={loadAll} />}

          {tab === 'experts' && (
            <PageTransition>
              <div className="space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-[#f8f6f0]">
                    {w('KVK & Agricultural Expert Directory')}
                  </h2>
                  <p className="text-sm text-[#e7e0d0]/75">
                    Reference directory for crop verification (sample entries clearly tagged when in demo
                    mode)
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {experts.length === 0 && (
                    <p className="text-sm text-lime-100">{w('No verified contacts are listed yet.')}</p>
                  )}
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
                              {w('Sample Directory')}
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
                      <button
                        className="rounded-full bg-lime-200 text-emerald-950 px-4 py-2"
                        onClick={() => setTab(user.is_demo ? 'expertPortal' : 'cropsos')}
                      >
                        {w('Open consultation')}
                      </button>
                      <p className="text-xs font-semibold text-[#a3e635]">
                        {ex.phone || w('Simulated specialist')}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </PageTransition>
          )}

          {reviewer && tab === 'expertPortal' && <ExpertPortalView cases={cases} onRefresh={loadAll} />}
        </main>
      </div>
    </Language.Provider>
  );
}

export default App;
