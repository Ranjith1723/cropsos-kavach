import { useState } from 'react';
import {
  Sprout,
  ShieldCheck,
  Play,
  Users,
  ChartNoAxesCombined,
  Leaf,
  X,
  Pause,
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
import { useRef } from 'react';
import './landing.css';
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
    a: 'Yes. Tap "Report a Crop Emergency" to submit symptoms, photos, and location immediately. You receive a unique Case ID (e.g., CSOS-2026-0006) to track diagnosis and expert feedback using your phone number.',
  },
  {
    q: 'How is Demo Data kept separate from Real Farmer Records?',
    a: 'Demo reports are marked as samples. The dashboard filters reports by workspace, so you can explore the demo separately from live cases.',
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
  const [role, setRole] = useState<'farmer' | 'volunteer' | 'expert'>(
    'volunteer',
  );
  const [consentGiven, setConsentGiven] = useState(false);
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

  const login = useRef<HTMLDialogElement>(null);
  const info = useRef<HTMLDialogElement>(null);
  const [feature, selectFeature] = useState(0);
  const [paused, pause] = useState(false);
  const features = [
    [
      Leaf,
      'CropSOS',
      'Crop diagnosis',
      'Share photos or describe symptoms by voice or text. Review possible causes and treatment options with a local expert.',
    ],
    [
      ShieldCheck,
      'KisanKavach',
      'Storm claims',
      'Organise before and after photos, record damage and prepare a PMFBY summary. Submit it separately to your insurer.',
    ],
    [
      Users,
      'Expert Network',
      'KVK guidance',
      'Find nearby Krishi Vigyan Kendra specialists and check your case for expert feedback.',
    ],
    [
      ChartNoAxesCombined,
      'Village Intelligence',
      'Outbreak alerts',
      'Explore clusters of similar reports in the Command Center. Clusters are signals for investigation, not confirmed outbreaks.',
    ],
    [
      Sprout,
      'Crop Recovery',
      'Follow-up tracking',
      'Record how your crop responds to treatment and compare progress at follow-up visits.',
    ],
  ] as const;
  const home = !showEmergencyWizard && !showTracker;
  function navigate(target: 'home' | 'track' | 'report') {
    setShowTracker(target === 'track');
    setShowEmergencyWizard(target === 'report');
    window.scrollTo(0, 0);
  }
  return (
    <div className={'landing ' + (paused ? 'still' : '')}>
      <div className={home ? 'valley' : ''}>
        <header className="mast">
          <button className="identity" onClick={() => navigate('home')}>
            <Sprout size={34} />
            CropSOS <span>Kavach</span>
          </button>
          <nav>
            {home && (
              <>
                <a href="#workflow">How it works</a>
                <a href="#questions">FAQs</a>
              </>
            )}
            <button onClick={() => navigate('track')}>
              <Search size={17} />
              Track Case
            </button>
          </nav>
          <label>
            <Globe size={17} />
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => onChangeLang(e.target.value as LangCode)}
            >
              {(['en', 'te', 'hi'] as LangCode[]).map((c) => (
                <option key={c} value={c}>
                  {LANG_LABELS[c]}
                </option>
              ))}
            </select>
            <ChevronDown size={14} />
          </label>
          <button
            className="access"
            onClick={() => {
              setError(null);
              login.current?.showModal();
            }}
          >
            Sign In <ArrowRight size={16} />
          </button>
        </header>
        {home && (
          <>
            <svg
              aria-hidden="true"
              className="terraces"
              viewBox="0 0 1376 768"
              preserveAspectRatio="xMidYMid slice"
            >
              <path
                pathLength="1"
                d="M690 602 C850 561 957 537 1009 471 S1006 404 1106 378 M825 618 C979 572 1045 543 1070 473 S1119 411 1180 376 M926 652 C1124 575 1237 559 1252 493 S1167 397 1260 369"
              />
            </svg>
            <div className="flock" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => (
                <svg key={i} viewBox="0 0 32 12">
                  <path d="M0 2 Q10 0 16 9 Q21 1 32 0 Q22 3 16 12 Q10 4 0 2" />
                </svg>
              ))}
            </div>
            <section className="intro">
              <div className="eyeline">Village agricultural intelligence</div>
              <h1 lang={lang}>
                {lang === 'en' ? (
                  <>
                    Your Crop Has a Problem.<em>We're Here to Help.</em>
                  </>
                ) : (
                  t.heroHeadline
                )}
              </h1>
              <p>{t.heroSub}</p>
              <div className="actions">
                <button onClick={() => navigate('report')}>
                  Report a Crop Emergency <ArrowRight size={19} />
                </button>
                <button disabled={loading} onClick={handleDemo}>
                  <Play size={16} fill="currentColor" />
                  {loading ? 'Opening...' : 'Explore Village Demo'}
                </button>
              </div>
              <div className="notes">
                <button
                  onClick={() =>
                    speakText(t.heroHeadline + ' ' + t.heroSub, lang)
                  }
                >
                  <Volume2 size={17} />
                  {t.voiceGuide}
                </button>{' '}
                &bull; Demo uses sample data
              </div>
              {error && !login.current?.open && <p role="alert">{error}</p>}
            </section>
            <button
              className="motion"
              aria-label={paused ? 'Resume animation' : 'Pause animation'}
              onClick={() => pause(!paused)}
            >
              {paused ? <Play size={15} /> : <Pause size={15} />}
            </button>
            <div className="services">
              {features.map(([Icon, title, caption], i) => (
                <button
                  key={title}
                  onClick={() => {
                    selectFeature(i);
                    info.current?.showModal();
                  }}
                >
                  <Icon size={29} strokeWidth={1.6} />
                  <span>
                    {title}
                    <small>{caption}</small>
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <dialog ref={info} aria-label="Feature details">
        <button
          className="close"
          aria-label="Close"
          onClick={() => info.current?.close()}
        >
          <X />
        </button>
        <h2>{features[feature][1]}</h2>
        <p className="my-5">{features[feature][3]}</p>
        <button
          className="text-lime-300"
          disabled={loading}
          onClick={() => {
            info.current?.close();
            void handleDemo();
          }}
        >
          Explore Village Demo (sample data)
        </button>
      </dialog>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-12">
        {/* Track Case Drawer */}
        {showTracker && (
          <section className="rounded-3xl border border-[#22c55e]/30 bg-[#062c1e]/90 p-6 space-y-4 animate-fade-up">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#f8f6f0]">
                Track Submitted Emergency Report
              </h2>
              <button
                onClick={() => navigate('home')}
                className="text-xs text-[#e7e0d0]/70 hover:text-white cursor-pointer"
              >
                Close
              </button>
            </div>
            <form
              onSubmit={handleTrackLookup}
              className="grid grid-cols-1 gap-3 sm:grid-cols-3"
            >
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
            {trackError && (
              <p className="text-xs text-[#fb7185]">{trackError}</p>
            )}
            {trackedCase && (
              <div className="rounded-2xl border border-[#a3e635]/30 bg-[#031811] p-4 text-xs space-y-1">
                <p className="font-bold text-[#a3e635]">
                  {trackedCase.case_code} — {trackedCase.crop_name} (
                  {trackedCase.expert_corrected_problem ||
                    trackedCase.predicted_problem_name}
                  )
                </p>
                <p>
                  Severity:{' '}
                  <strong className="uppercase">
                    {trackedCase.severity_level}
                  </strong>{' '}
                  • Expert Verified:{' '}
                  <strong>
                    {trackedCase.expert_verified ? 'Yes' : 'Pending Review'}
                  </strong>
                </p>
                {trackedCase.expert_notes && (
                  <p>Expert Notes: {trackedCase.expert_notes}</p>
                )}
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

        <dialog ref={login} aria-label="Live workspace">
          <button
            className="close"
            aria-label="Close"
            onClick={() => login.current?.close()}
          >
            <X />
          </button>
          <div className="space-y-4">
            <h2>Live Workspace</h2>
            <p className="text-sm">
              Sign in or register to work with real village records.
            </p>
            <div className="flex rounded-xl border border-[#22c55e]/20 bg-[#031811] p-1 text-xs">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`min-h-[38px] flex-1 rounded-lg font-medium cursor-pointer ${
                  mode === 'login'
                    ? 'bg-[#22c55e] text-[#031811] font-bold'
                    : 'text-[#e7e0d0]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`min-h-[38px] flex-1 rounded-lg font-medium cursor-pointer ${
                  mode === 'register'
                    ? 'bg-[#22c55e] text-[#031811] font-bold'
                    : 'text-[#e7e0d0]'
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
                    onChange={(e) =>
                      setRole(
                        e.target.value as 'farmer' | 'volunteer' | 'expert',
                      )
                    }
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
                    I consent to storing crop reports &amp; photos for diagnosis
                    and anonymised village alerts (DPDP-aligned).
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
        </dialog>
        {home && (
          <>
            {/* Editorial Workflow Strip (Clean Whitespace, No Box Spam) */}
            <section
              id="workflow"
              className="border-y border-[#22c55e]/20 py-8 grid grid-cols-1 gap-6 md:grid-cols-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-bold text-[#a3e635]">
                  <Stethoscope className="h-4 w-4" />
                  1. Guided 6-Step Reporting
                </div>
                <p className="text-xs leading-relaxed text-[#e7e0d0]/80">
                  Capture multi-angle field photos, record voice symptoms in
                  Telugu/Hindi/English, and log soil type—even on slow networks.
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-bold text-[#22c55e]">
                  <CheckCircle2 className="h-4 w-4" />
                  2. Scientific &amp; Expert Verification
                </div>
                <p className="text-xs leading-relaxed text-[#e7e0d0]/80">
                  Check the available evidence and safety notes, then request
                  expert review if the diagnosis is uncertain.
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
                  <Clock className="h-4 w-4" />
                  3. Recovery &amp; 72h PMFBY Claims
                </div>
                <p className="text-xs leading-relaxed text-[#e7e0d0]/80">
                  Track Day 3/7/14 crop recovery alongside Before/After photo
                  evidence and 72-hour storm-damage checklists.
                </p>
              </div>
            </section>

            {/* FAQ */}
            <section id="questions" className="space-y-4">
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
