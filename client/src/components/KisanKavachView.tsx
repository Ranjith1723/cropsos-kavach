import { useEffect, useState } from 'react';
import {
  CloudLightning,
  Clock,
  Volume2,
  FileText,
  CheckCircle2,
  Camera,
  Copy,
  Trash2,
} from 'lucide-react';
import { api, speakText } from '../api';
import { PageTransition } from './LivingFields';
import type { CalamityType, ClaimWithCountdown, LangCode, StormSurvivalAdvice } from '../types';

interface Props {
  claims: ClaimWithCountdown[];
  defaultDistrict: string;
  defaultVillage: string;
  lang: LangCode;
  onRefresh: () => Promise<void>;
}

const urgencyStyles: Record<ClaimWithCountdown['urgency_tier'], string> = {
  critical: 'border-[#fb7185]/45 bg-[#fb7185]/10 text-[#fb7185]',
  urgent: 'border-amber-400/40 bg-amber-500/10 text-amber-200',
  normal: 'border-[#22c55e]/30 bg-[#062c1e]/75 text-[#e7e0d0]',
  expired: 'border-[#e7e0d0]/15 bg-[#031811]/80 text-[#e7e0d0]/55',
  submitted: 'border-[#a3e635]/35 bg-[#062c1e]/80 text-[#a3e635]',
};

export function KisanKavachView({
  claims,
  defaultDistrict,
  defaultVillage,
  lang,
  onRefresh,
}: Props) {
  const [advCrop, setAdvCrop] = useState('Paddy');
  const [advStage, setAdvStage] = useState('Ready to Harvest');
  const [advCalamity, setAdvCalamity] = useState<CalamityType>('cyclone');
  const [advSoil, setAdvSoil] = useState('black_cotton');
  const [advice, setAdvice] = useState<StormSurvivalAdvice | null>(null);

  const [showClaimForm, setShowClaimForm] = useState(false);
  const [farmerName, setFarmerName] = useState('');
  const [district, setDistrict] = useState(defaultDistrict);
  const [village, setVillage] = useState(defaultVillage);
  const [pincode, setPincode] = useState('522236');
  const [cropName, setCropName] = useState('Paddy');
  const [calamityType, setCalamityType] = useState<CalamityType>('cyclone');
  const [calamityTime, setCalamityTime] = useState(() => {
    const d = new Date(Date.now() - 6 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 16);
  });
  const [surveyNo, setSurveyNo] = useState('');
  const [policyNo, setPolicyNo] = useState('');
  const [acres, setAcres] = useState(2.5);
  const [lossPct, setLossPct] = useState(60);
  const [beforePhoto, setBeforePhoto] = useState('');
  const [afterPhoto, setAfterPhoto] = useState('');
  const [notes, setNotes] = useState('');

  const [summaryClaim, setSummaryClaim] = useState<ClaimWithCountdown | null>(null);
  const [copied, setCopied] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  function formatLiveCountdown(deadlineIso: string) {
    const diff = Math.max(0, new Date(deadlineIso).getTime() - nowMs);
    const hrs = Math.floor(diff / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }

  async function handleGetAdvice(e: React.FormEvent) {
    e.preventDefault();
    const res = await api.getStormAdvice({
      crop_name: advCrop,
      growth_stage: advStage,
      calamity_type: advCalamity,
      soil_type: advSoil,
    });
    setAdvice(res.advice);
  }

  function readFileAsDataUrl(file: File | undefined, setter: (v: string) => void) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setter(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function handleCreateClaim(e: React.FormEvent) {
    e.preventDefault();
    await api.createClaim({
      farmer_name: farmerName.trim(),
      district,
      village,
      pincode,
      crop_name: cropName,
      calamity_type: calamityType,
      calamity_timestamp: new Date(calamityTime).toISOString(),
      survey_number: surveyNo.trim(),
      policy_number: policyNo.trim(),
      affected_acres: acres,
      estimated_loss_pct: lossPct,
      before_photo: beforePhoto,
      after_photo: afterPhoto,
      notes: notes.trim(),
    });
    setFarmerName('');
    setSurveyNo('');
    setPolicyNo('');
    setBeforePhoto('');
    setAfterPhoto('');
    setNotes('');
    setShowClaimForm(false);
    await onRefresh();
  }

  async function handleSubmitClaim(id: number) {
    await api.submitClaim(id);
    await onRefresh();
  }

  async function handleDeleteClaim(id: number) {
    await api.deleteClaim(id);
    await onRefresh();
  }

  function buildSummaryText(c: ClaimWithCountdown): string {
    return [
      'PMFBY LOCALIZED CALAMITY INTIMATION SUMMARY (72-HOUR WINDOW)',
      '------------------------------------------------------------',
      `Farmer Name: ${c.farmer_name}`,
      `Location: ${c.village}, ${c.district} (PIN: ${c.pincode})`,
      `Crop: ${c.crop_name} | Survey/Khasra No: ${c.survey_number}`,
      `PMFBY Policy ID: ${c.policy_number || 'Pending Verification'}`,
      `Calamity: ${c.calamity_type.toUpperCase()} at ${new Date(c.calamity_timestamp).toLocaleString()}`,
      `Affected Area: ${c.affected_acres} acres | Estimated Loss: ${c.estimated_loss_pct}%`,
      `Evidence Attached: Before Photo (${c.before_photo ? 'Yes' : 'No'}), After Photo (${c.after_photo ? 'Yes' : 'No'})`,
      `Status: ${c.status.toUpperCase()} | Deadline: ${new Date(c.deadline_iso).toLocaleString()}`,
      `Notes: ${c.notes || 'N/A'}`,
      '------------------------------------------------------------',
      'Disclaimer: Prepared via CropSOS Kavach documentation helper. Submit officially via PMFBY Portal/App/CSC.',
    ].join('\n');
  }

  async function handleCopySummary(c: ClaimWithCountdown) {
    await navigator.clipboard.writeText(buildSummaryText(c));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const inputClass =
    'w-full min-h-[44px] rounded-xl border border-[#22c55e]/30 bg-[#031811] px-3.5 py-2 text-sm text-[#f8f6f0] focus:border-[#a3e635] focus:outline-none';

  return (
    <PageTransition>
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              KisanKavach Storm Shield
            </p>
            <h2 className="mt-1 text-2xl font-bold text-[#f8f6f0]">
              Storm Survival &amp; 72-Hour PMFBY Documentation
            </h2>
            <p className="mt-1 text-sm text-[#e7e0d0]/75">
              The 72-hour timer is a planning reminder. Confirm the applicable deadline with your insurer. This tool does not file claims.
            </p>
          </div>

          <button
            onClick={() => setShowClaimForm((v) => !v)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-[#031811] transition hover:bg-amber-400 cursor-pointer"
          >
            <Clock className="h-4 w-4" />
            New 72h PMFBY Claim
          </button>
        </div>

        {/* PMFBY Compliance & Checklist */}
        <section className="rounded-2xl border border-amber-500/30 bg-[#062c1e]/85 p-5 text-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-amber-300">
              PMFBY Localized Calamity Checklist (Source: PMFBY Operational Guidelines • Verified 2026-10-15)
            </span>
            <span className="rounded-full bg-[#031811] px-3 py-1 text-[11px] text-[#e7e0d0]/80">
              Documentation Helper Only
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-[#e7e0d0]/90">
            <span>✓ Confirm your reporting window with your insurer</span>
            <span>✓ Timestamped Before/After field damage photographs</span>
            <span>✓ Land Survey / Khasra Number &amp; PMFBY Policy ID</span>
            <span>✓ Submit via official PMFBY Portal, Crop Insurance App, or CSC</span>
          </div>
          <p className="text-[11px] text-amber-200/85 pt-2 border-t border-amber-500/20">
            Disclaimer: CropSOS Kavach is an independent documentation assistant—not an authorised insurer or government representative—and cannot guarantee insurance eligibility or claim approval.
          </p>
        </section>

        {/* Unified Living Fields Storm Survival Advisor (No Blue/Purple) */}
        <section className="rounded-2xl border border-[#22c55e]/25 bg-[#062c1e]/75 p-5 space-y-4">
          <h3 className="flex items-center gap-2 text-base font-semibold text-[#f8f6f0]">
            <CloudLightning className="h-4 w-4 text-amber-300" />
            Pre-Storm Crop &amp; Land Survival Advisor
          </h3>
          <form onSubmit={handleGetAdvice} className="grid grid-cols-1 gap-3 sm:grid-cols-5 items-end">
            <div>
              <label className="block text-xs text-[#e7e0d0]/75 mb-1">Crop</label>
              <select value={advCrop} onChange={(e) => setAdvCrop(e.target.value)} className={inputClass}>
                {['Paddy', 'Cotton', 'Tomato', 'Chilli', 'Wheat', 'Banana'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#e7e0d0]/75 mb-1">Growth Stage</label>
              <select value={advStage} onChange={(e) => setAdvStage(e.target.value)} className={inputClass}>
                {['Seedling', 'Vegetative', 'Flowering', 'Fruiting', 'Ready to Harvest'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#e7e0d0]/75 mb-1">Land / Soil Type</label>
              <select value={advSoil} onChange={(e) => setAdvSoil(e.target.value)} className={inputClass}>
                <option value="black_cotton">Black Cotton (Regur)</option>
                <option value="alluvial">Alluvial / River Delta</option>
                <option value="red_loamy">Red Loamy Soil</option>
                <option value="coastal_saline">Coastal Saline Land</option>
                <option value="sandy_loam">Sandy Loam</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#e7e0d0]/75 mb-1">Weather Threat</label>
              <select
                value={advCalamity}
                onChange={(e) => setAdvCalamity(e.target.value as CalamityType)}
                className={inputClass}
              >
                <option value="cyclone">Cyclone / Tufan</option>
                <option value="heavy_rain">Heavy Unseasonal Rain</option>
                <option value="hailstorm">Hailstorm</option>
                <option value="waterlogging">Field Waterlogging</option>
              </select>
            </div>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-[#22c55e] px-4 py-2 text-sm font-bold text-[#031811] transition hover:bg-[#a3e635] cursor-pointer"
            >
              Get Survival Steps
            </button>
          </form>

          {advice && (
            <div className="rounded-xl border border-[#a3e635]/30 bg-[#031811]/85 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#a3e635]">{advice.headline}</h4>
                <button
                  type="button"
                  onClick={() => speakText(advice.voice_script, lang)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#22c55e]/35 bg-[#062c1e] px-3 py-1.5 text-xs font-semibold text-[#a3e635] cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Listen Instructions
                </button>
              </div>
              <ol className="space-y-1.5 text-xs text-[#e7e0d0] list-decimal list-inside">
                {advice.steps.map((st, i) => (
                  <li key={i}>{st}</li>
                ))}
              </ol>
            </div>
          )}
        </section>

        {/* New Claim Form */}
        {showClaimForm && (
          <form
            onSubmit={handleCreateClaim}
            className="rounded-2xl border border-amber-500/35 bg-[#062c1e]/90 p-5 space-y-4"
          >
            <h3 className="text-sm font-bold text-[#f8f6f0]">
              Log Localized Storm Damage (72h PMFBY Window)
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                required
                value={farmerName}
                onChange={(e) => setFarmerName(e.target.value)}
                placeholder="Farmer Name"
                className={inputClass}
              />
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
              <input
                required
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="Pin-code"
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <select value={cropName} onChange={(e) => setCropName(e.target.value)} className={inputClass}>
                {['Paddy', 'Cotton', 'Tomato', 'Chilli', 'Wheat'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <select
                value={calamityType}
                onChange={(e) => setCalamityType(e.target.value as CalamityType)}
                className={inputClass}
              >
                <option value="cyclone">Cyclone / Tufan</option>
                <option value="heavy_rain">Heavy Rain</option>
                <option value="hailstorm">Hailstorm</option>
                <option value="waterlogging">Waterlogging</option>
              </select>
              <input
                type="datetime-local"
                required
                value={calamityTime}
                onChange={(e) => setCalamityTime(e.target.value)}
                className={inputClass}
              />
              <input
                required
                value={surveyNo}
                onChange={(e) => setSurveyNo(e.target.value)}
                placeholder="Survey / Khasra No."
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                value={policyNo}
                onChange={(e) => setPolicyNo(e.target.value)}
                placeholder="PMFBY Policy ID (optional)"
                className={inputClass}
              />
              <div>
                <label className="block text-[11px] text-[#e7e0d0]/75 mb-1">Affected Acres</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.1"
                  value={acres}
                  onChange={(e) => setAcres(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#e7e0d0]/75 mb-1">Estimated Loss (%)</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={lossPct}
                  onChange={(e) => setLossPct(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[#22c55e]/40 bg-[#031811] px-3 py-2 text-xs text-[#e7e0d0]">
                <Camera className="h-4 w-4 text-[#a3e635]" />
                <span>{beforePhoto ? 'Before Photo Attached ✓' : 'Upload Before-Storm Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => readFileAsDataUrl(e.target.files?.[0], setBeforePhoto)}
                  className="hidden"
                />
              </label>
              <label className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[#fb7185]/40 bg-[#031811] px-3 py-2 text-xs text-[#e7e0d0]">
                <Camera className="h-4 w-4 text-[#fb7185]" />
                <span>{afterPhoto ? 'After-Damage Photo Attached ✓' : 'Capture / Upload Damage Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => readFileAsDataUrl(e.target.files?.[0], setAfterPhoto)}
                  className="hidden"
                />
              </label>
            </div>

            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Damage details (e.g. lodging, submerged field)"
              className={inputClass}
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowClaimForm(false)}
                className="min-h-[44px] rounded-xl border border-[#22c55e]/30 px-4 py-2 text-xs text-[#e7e0d0] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-amber-500 px-5 py-2 text-xs font-bold text-[#031811] hover:bg-amber-400 cursor-pointer"
              >
                Start 72h Claim Tracker
              </button>
            </div>
          </form>
        )}

        {/* Claims List */}
        {claims.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#22c55e]/25 p-8 text-center text-sm text-[#e7e0d0]/70">
            No storm-damage claims recorded yet. Click &quot;New 72h PMFBY Claim&quot; to begin documenting an incident.
          </div>
        ) : (
          <div className="space-y-3">
            {claims.map((claim) => (
              <div
                key={claim.id}
                className={`rounded-2xl border p-4 space-y-3 ${urgencyStyles[claim.urgency_tier]}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {claim.is_demo === 1 && (
                        <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                          Demo Record
                        </span>
                      )}
                      <span className="rounded bg-[#031811] px-2 py-0.5 text-xs font-semibold text-[#f8f6f0]">
                        {claim.crop_name}
                      </span>
                      <span className="text-sm font-bold text-[#f8f6f0]">{claim.farmer_name}</span>
                      <span className="text-xs opacity-80">
                        • {claim.village}, {claim.district} ({claim.survey_number})
                      </span>
                    </div>
                    <p className="mt-1 text-xs opacity-90">
                      {claim.calamity_type.replace('_', ' ').toUpperCase()} • {claim.affected_acres} acres •{' '}
                      <strong>{claim.estimated_loss_pct}% est. loss</strong>
                    </p>
                  </div>

                  <div className="text-right">
                    {claim.urgency_tier === 'submitted' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#22c55e]/20 px-3 py-1 text-xs font-bold text-[#a3e635]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Marked Submitted
                      </span>
                    ) : claim.urgency_tier === 'expired' ? (
                      <span className="rounded-full bg-[#031811] px-3 py-1 text-xs font-bold text-[#e7e0d0]/60">
                        72h Window Elapsed
                      </span>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full bg-[#031811]/90 px-3 py-1 text-xs font-bold tabular-nums ${
                          claim.urgency_tier === 'critical' ? 'animate-pulse-ring text-[#fb7185]' : ''
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        {formatLiveCountdown(claim.deadline_iso)} left
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#22c55e]/15 text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSummaryClaim(claim)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#031811] px-3 py-1.5 font-medium text-[#f8f6f0] hover:bg-[#062c1e] cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5 text-[#a3e635]" />
                      Incident Summary
                    </button>
                    <button
                      onClick={() =>
                        speakText(
                          `PMFBY Claim for ${claim.farmer_name}, ${claim.crop_name}. ${
                            claim.status === 'draft'
                              ? `${claim.hours_remaining} hours remaining in 72 hour reporting window.`
                              : 'Claim marked submitted.'
                          }`,
                          lang
                        )
                      }
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-[#031811] px-3 py-1.5 text-[#a3e635] cursor-pointer"
                      aria-label="Listen to claim status"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {claim.status === 'draft' && (
                      <button
                        onClick={() => handleSubmitClaim(claim.id)}
                        className="min-h-[40px] rounded-xl bg-[#22c55e] px-3.5 py-1.5 font-bold text-[#031811] hover:bg-[#a3e635] cursor-pointer"
                      >
                        Mark as reported externally
                      </button>
                    )}
                    <button
                      onClick={() => handleDeleteClaim(claim.id)}
                      className="min-h-[40px] rounded-xl p-2 text-[#e7e0d0]/60 hover:text-[#fb7185] cursor-pointer"
                      aria-label="Delete claim"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Ready-to-Submit Summary Modal */}
        {summaryClaim && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4">
            <div className="w-full max-w-lg rounded-2xl border border-[#22c55e]/30 bg-[#062c1e] p-6 space-y-4 shadow-2xl">
              <h3 className="text-base font-bold text-[#f8f6f0]">
                PMFBY Localized Calamity Incident Summary
              </h3>
              <pre className="whitespace-pre-wrap rounded-xl border border-[#22c55e]/20 bg-[#031811] p-4 text-xs text-[#e7e0d0] font-mono">
                {buildSummaryText(summaryClaim)}
              </pre>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => handleCopySummary(summaryClaim)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#22c55e] px-4 py-2 text-xs font-bold text-[#031811] hover:bg-[#a3e635] cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copied ? 'Copied!' : 'Copy Summary'}
                </button>
                <button
                  onClick={() => setSummaryClaim(null)}
                  className="min-h-[40px] rounded-xl border border-[#22c55e]/30 px-4 py-2 text-xs text-[#e7e0d0] cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
