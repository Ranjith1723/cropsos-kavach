import { useWords } from '../words';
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
    q: 'Do I need an account?',
    a: 'No. Save the case ID and use your phone number to check a guest report.',
  },
  {
    q: 'Who can see demo records?',
    a: 'Your demo uses a temporary database separate from live reports. Reset clears your sample session.',
  },
  {
    q: 'Why is the sample too small?',
    a: 'A rate is shown only after five recorded outcomes. Reported results cannot guarantee treatment success.',
  },
  {
    q: 'Does this app submit insurance claims?',
    a: 'No. Contact your insurer directly. This tool only organises documentation.',
  },
];

export function AuthScreen({ lang, onChangeLang, onAuthenticated }: Props) {
  const w = useWords();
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
  const [application, setApplication] = useState('');
  const [role, setRole] = useState<'farmer' | 'volunteer' | 'applicant'>('farmer');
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
              role: role === 'applicant' ? 'farmer' : role,
              application:
                role === 'farmer'
                  ? ''
                  : (role === 'applicant' ? 'Expert' : 'Coordinator') + ' / ' + application,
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
      'Add photos, symptoms and voice notes. Ask a specialist to check possible causes.',
    ],
    [
      ShieldCheck,
      'KisanKavach',
      'Storm claims',
      'Collect photos and export a damage summary for your insurer.',
    ],
    [Users, 'Expert Network', 'KVK guidance', 'Find an available specialist and track their response.'],
    [
      ChartNoAxesCombined,
      'Village Intelligence',
      'Outbreak alerts',
      'Similar reports are signals for review. They do not confirm an outbreak.',
    ],
    [Sprout, 'Crop Recovery', 'Follow-up tracking', 'Compare progress on days 3, 7 and 14.'],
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
                <a href="#workflow">{w('How it works')}</a>
                <a href="#questions">{w('FAQs')}</a>
              </>
            )}
            <button onClick={() => navigate('track')}>
              <Search size={17} />
              {w('Track Case')}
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
            {w('Sign In')} <ArrowRight size={16} />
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
              <div className="eyeline">{w('Village agricultural intelligence')}</div>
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
                  {w('Report a Crop Emergency')} <ArrowRight size={19} />
                </button>
                <button disabled={loading} onClick={handleDemo}>
                  <Play size={16} fill="currentColor" />
                  {loading ? w('Opening...') : w('Explore Village Demo')}
                </button>
              </div>
              <div className="notes">
                <button onClick={() => speakText('home', lang)}>
                  <Volume2 size={17} />
                  {t.voiceGuide}
                </button>{' '}
                {w('• Demo uses sample data')}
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
                  key={w(title)}
                  onClick={() => {
                    selectFeature(i);
                    info.current?.showModal();
                  }}
                >
                  <Icon size={29} strokeWidth={1.6} />
                  <span>
                    {w(title)}
                    <small>{w(caption)}</small>
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <dialog ref={info} aria-label="Feature details">
        <button className="close" aria-label="Close" onClick={() => info.current?.close()}>
          <X />
        </button>
        <h2>{w(features[feature][1])}</h2>
        <p className="my-5">{w(features[feature][3])}</p>
        <button
          className="text-lime-300"
          disabled={loading}
          onClick={() => {
            info.current?.close();
            void handleDemo();
          }}
        >
          {w('Explore Village Demo')}
        </button>
      </dialog>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-12">
        {/* Track Case Drawer */}
        {showTracker && (
          <section className="rounded-3xl border border-[#22c55e]/30 bg-[#062c1e]/90 p-6 space-y-4 animate-fade-up">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#f8f6f0]">{w('Track Submitted Emergency Report')}</h2>
              <button
                onClick={() => navigate('home')}
                className="text-xs text-[#e7e0d0]/70 hover:text-white cursor-pointer"
              >
                {w('Close')}
              </button>
            </div>
            <form onSubmit={handleTrackLookup} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                required
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value)}
                placeholder={w('Case ID (e.g. CSOS-2026-0006)')}
                className={inputClass}
              />
              <input
                required
                value={trackPhone}
                onChange={(e) => setTrackPhone(e.target.value)}
                placeholder={w('Phone Number')}
                className={inputClass}
              />
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-[#22c55e] px-4 py-2 text-sm font-bold text-[#031811] hover:bg-[#a3e635] cursor-pointer"
              >
                {w('Check Status')}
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
                  Severity: <strong className="uppercase">{trackedCase.severity_level}</strong> • Expert
                  Verified: <strong>{trackedCase.expert_verified ? 'Yes' : 'Pending Review'}</strong>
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
                {w('← Back to Homepage')}
              </button>
            </div>
            {import.meta.env.VITE_PERSISTENT !== 'true' && (
              <p className="text-amber-200 text-sm">{w('Temporary storage. Use fictional details only.')}</p>
            )}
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
          <button className="close" aria-label="Close" onClick={() => login.current?.close()}>
            <X />
          </button>
          <div className="space-y-4">
            <h2>{w('Live Workspace')}</h2>
            {import.meta.env.VITE_PERSISTENT !== 'true' && (
              <p className="text-amber-200 text-sm">{w('Temporary storage. Use fictional details only.')}</p>
            )}
            <p className="text-sm">{w('Sign in or register to work with real village records.')}</p>
            <div className="flex rounded-xl border border-[#22c55e]/20 bg-[#031811] p-1 text-xs">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`min-h-[38px] flex-1 rounded-lg font-medium cursor-pointer ${
                  mode === 'login' ? 'bg-[#22c55e] text-[#031811] font-bold' : 'text-[#e7e0d0]'
                }`}
              >
                {w('Sign In')}
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`min-h-[38px] flex-1 rounded-lg font-medium cursor-pointer ${
                  mode === 'register' ? 'bg-[#22c55e] text-[#031811] font-bold' : 'text-[#e7e0d0]'
                }`}
              >
                {w('Create Real Account')}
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
                    placeholder={w('Full Name')}
                    className={inputClass}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      placeholder={w('District')}
                      className={inputClass}
                    />
                    <input
                      required
                      value={village}
                      onChange={(e) => setVillage(e.target.value)}
                      placeholder={w('Village')}
                      className={inputClass}
                    />
                  </div>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as 'farmer' | 'volunteer' | 'applicant')}
                    className={inputClass}
                  >
                    <option value="volunteer">{w('Gram Sahayak / Volunteer')}</option>
                    <option value="farmer">{w('Farmer')}</option>
                    <option value="applicant">{w('Expert application')}</option>
                  </select>
                  {role !== 'farmer' && (
                    <>
                      <textarea
                        className={inputClass}
                        value={application}
                        onChange={(e) => setApplication(e.target.value)}
                        required
                        minLength={8}
                        maxLength={440}
                        placeholder={w('Organisation, state, mandal, qualifications and specialisation')}
                      />
                      <p className="text-xs">
                        {w(
                          'Staff access requires independent verification. Only your own records are available until approval.',
                        )}
                      </p>
                    </>
                  )}
                </>
              )}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={w('Email')}
                className={inputClass}
              />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={w('Password')}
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
                    {w(
                      'I consent to storing crop reports & photos for diagnosis and anonymised village alerts.',
                    )}
                  </span>
                </label>
              )}
              <button
                type="submit"
                disabled={loading}
                className="min-h-[44px] w-full rounded-xl bg-[#22c55e] py-2.5 text-sm font-bold text-[#031811] hover:bg-[#a3e635] cursor-pointer"
              >
                {mode === 'login' ? w('Sign In') : w('Create Account')}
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
                  1. {w('Guided CropSOS Reporting')}
                </div>
                <p className="text-xs leading-relaxed text-[#e7e0d0]/80">{w(features[0][3])}</p>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-bold text-[#22c55e]">
                  <CheckCircle2 className="h-4 w-4" />
                  2. {w('Expert Network')}
                </div>
                <p className="text-xs leading-relaxed text-[#e7e0d0]/80">{w(features[2][3])}</p>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
                  <Clock className="h-4 w-4" />
                  3. {w('Crop Recovery')}
                </div>
                <p className="text-xs leading-relaxed text-[#e7e0d0]/80">{w(features[4][3])}</p>
              </div>
            </section>

            {/* FAQ */}
            <section id="questions" className="space-y-4">
              <div className="flex items-center gap-2 text-[#a3e635] text-xs font-semibold uppercase tracking-wider">
                <HelpCircle className="h-4 w-4" />
                {w('FAQs')}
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
                        <span>{w(item.q)}</span>
                        <ChevronDown
                          className={`h-4 w-4 text-[#a3e635] shrink-0 transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-3.5 text-xs leading-relaxed text-[#e7e0d0]/85 border-t border-[#22c55e]/15 pt-2.5">
                          {w(item.a)}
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
