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
import type { CalamityType, ClaimWithCountdown, StormSurvivalAdvice } from '../types';

interface Props {
  claims: ClaimWithCountdown[];
  defaultDistrict: string;
  defaultVillage: string;
  onRefresh: () => Promise<void>;
}

const urgencyStyles: Record<ClaimWithCountdown['urgency_tier'], string> = {
  critical: 'border-rose-500/40 bg-rose-950/30 text-rose-300',
  urgent: 'border-amber-500/40 bg-amber-950/25 text-amber-300',
  normal: 'border-cyan-500/30 bg-cyan-950/20 text-cyan-300',
  expired: 'border-slate-700 bg-slate-900 text-slate-400',
  submitted: 'border-emerald-500/30 bg-emerald-950/20 text-emerald-300',
};

export function KisanKavachView({ claims, defaultDistrict, defaultVillage, onRefresh }: Props) {
  // Storm Survival Advisor state
  const [advCrop, setAdvCrop] = useState('Paddy');
  const [advStage, setAdvStage] = useState('Ready to Harvest');
  const [advCalamity, setAdvCalamity] = useState<CalamityType>('cyclone');
  const [advSoil, setAdvSoil] = useState('black_cotton');
  const [advice, setAdvice] = useState<StormSurvivalAdvice | null>(null);

  // 72h PMFBY Claim Form state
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
    ].join('\n');
  }

  async function handleCopySummary(c: ClaimWithCountdown) {
    await navigator.clipboard.writeText(buildSummaryText(c));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#f8f6f0]">
            KisanKavach: Storm Survival &amp; 72-Hour PMFBY Documentation Helper
          </h2>
          <p className="text-sm text-[#e7e0d0]/75">
            Immediate crop-stage protection before cyclones/rain &amp; 72-hour PMFBY loss documentation
          </p>
        </div>

        <button
          onClick={() => setShowClaimForm((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-[#031811] hover:bg-amber-400 cursor-pointer"
        >
          <Clock className="h-4 w-4" />
          New 72h PMFBY Claim
        </button>
      </div>

      {/* PMFBY Compliance & Checklist Card */}
      <div className="rounded-2xl border border-amber-500/30 bg-[#062c1e]/80 p-4 text-xs space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-amber-300">
            PMFBY Localized Calamity Documentation Checklist (Source: PMFBY Operational Guidelines • Verified 2026-10-15)
          </span>
          <span className="rounded-full bg-[#031811] px-2.5 py-0.5 text-[11px] text-[#e7e0d0]/75">
            Documentation Assistant Only
          </span>
        </div>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 text-[#e7e0d0]/85">
          <span>✓ Report localized calamity within 72 hours of event</span>
          <span>✓ Timestamped Before/After field damage photographs</span>
          <span>✓ Land Survey / Khasra Number &amp; PMFBY Policy ID</span>
          <span>✓ Submit via PMFBY Portal, Crop Insurance App, or CSC</span>
        </div>
        <p className="text-[11px] text-amber-200/80 pt-1 border-t border-amber-500/20">
          Disclaimer: CropSOS Kavach is an independent documentation helper—not an authorised insurer or government agency—and cannot guarantee claim eligibility or approval.
        </p>
      </div>

      {/* Storm Survival Advisor */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
        <h3 className="flex items-center gap-2 text-base font-semibold text-white">
          <CloudLightning className="h-4 w-4 text-amber-400" />
          Before-the-Storm Crop Survival Action (3-Tap + Voice)
        </h3>
        <form onSubmit={handleGetAdvice} className="grid grid-cols-1 gap-3 sm:grid-cols-5 items-end">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Crop</label>
            <select
              value={advCrop}
              onChange={(e) => setAdvCrop(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              {['Paddy', 'Cotton', 'Tomato', 'Chilli', 'Wheat', 'Banana'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Growth Stage</label>
            <select
              value={advStage}
              onChange={(e) => setAdvStage(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              {['Seedling', 'Vegetative', 'Flowering', 'Fruiting', 'Ready to Harvest'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Land / Soil Type</label>
            <select
              value={advSoil}
              onChange={(e) => setAdvSoil(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              <option value="black_cotton">Black Cotton (Regur)</option>
              <option value="alluvial">Alluvial / River Delta</option>
              <option value="red_loamy">Red Loamy Soil</option>
              <option value="coastal_saline">Coastal Saline Land</option>
              <option value="sandy_loam">Sandy Loam</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Weather Threat</label>
            <select
              value={advCalamity}
              onChange={(e) => setAdvCalamity(e.target.value as CalamityType)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              <option value="cyclone">Cyclone / Tufan</option>
              <option value="heavy_rain">Heavy Unseasonal Rain</option>
              <option value="hailstorm">Hailstorm</option>
              <option value="waterlogging">Field Waterlogging</option>
            </select>
          </div>
          <button
            type="submit"
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 cursor-pointer"
          >
            Get 3 Survival Steps
          </button>
        </form>

        {advice && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-amber-200">{advice.headline}</h4>
              <button
                type="button"
                onClick={() => speakText(advice.voice_script)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-amber-300 border border-amber-500/30 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Listen Instructions
              </button>
            </div>
            <ol className="space-y-1.5 text-xs text-slate-200 list-decimal list-inside">
              {advice.steps.map((st, i) => (
                <li key={i}>{st}</li>
              ))}
            </ol>
          </div>
        )}
      </div>

      {/* New 72h PMFBY Claim Form */}
      {showClaimForm && (
        <form
          onSubmit={handleCreateClaim}
          className="rounded-2xl border border-amber-500/30 bg-slate-900 p-5 space-y-4"
        >
          <h3 className="text-sm font-semibold text-white">Log Localized Storm Damage (72h PMFBY Window)</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              required
              value={farmerName}
              onChange={(e) => setFarmerName(e.target.value)}
              placeholder="Farmer Name"
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              required
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="District"
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              required
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              placeholder="Village"
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              required
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              placeholder="Pin-code"
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={cropName}
              onChange={(e) => setCropName(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              {['Paddy', 'Cotton', 'Tomato', 'Chilli', 'Wheat'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <select
              value={calamityType}
              onChange={(e) => setCalamityType(e.target.value as CalamityType)}
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              <option value="cyclone">Cyclone / Tufan</option>
              <option value="heavy_rain">Heavy Rain</option>
              <option value="hailstorm">Hailstorm</option>
              <option value="waterlogging">Waterlogging</option>
            </select>
            <div>
              <input
                type="datetime-local"
                required
                value={calamityTime}
                onChange={(e) => setCalamityTime(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <input
              required
              value={surveyNo}
              onChange={(e) => setSurveyNo(e.target.value)}
              placeholder="Survey / Khasra No."
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              value={policyNo}
              onChange={(e) => setPolicyNo(e.target.value)}
              placeholder="PMFBY Policy ID (optional)"
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <div>
              <label className="block text-[11px] text-slate-400">Affected Acres</label>
              <input
                type="number"
                step="0.5"
                min="0.1"
                value={acres}
                onChange={(e) => setAcres(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400">Estimated Loss (%)</label>
              <input
                type="number"
                min="1"
                max="100"
                value={lossPct}
                onChange={(e) => setLossPct(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-300">
              <Camera className="h-4 w-4 text-cyan-400" />
              <span>{beforePhoto ? 'Before Photo Attached ✓' : 'Upload Before-Storm Photo (optional)'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => readFileAsDataUrl(e.target.files?.[0], setBeforePhoto)}
                className="hidden"
              />
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-300">
              <Camera className="h-4 w-4 text-rose-400" />
              <span>{afterPhoto ? 'After-Damage Photo Attached ✓' : 'Upload After-Damage Photo'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => readFileAsDataUrl(e.target.files?.[0], setAfterPhoto)}
                className="hidden"
              />
            </label>
          </div>

          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Damage details (e.g. lodging, submerged field)"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowClaimForm(false)}
              className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-500 cursor-pointer"
            >
              Start 72h Claim Tracker
            </button>
          </div>
        </form>
      )}

      {/* Claims List with Live 72h Countdowns */}
      <div className="space-y-3">
        {claims.map((claim) => (
          <div
            key={claim.id}
            className={`rounded-2xl border p-4 space-y-3 ${urgencyStyles[claim.urgency_tier]}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-slate-900/80 px-2 py-0.5 text-xs font-semibold text-white">
                    {claim.crop_name}
                  </span>
                  <span className="text-sm font-bold text-white">{claim.farmer_name}</span>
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
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Submitted Within 72h
                  </span>
                ) : claim.urgency_tier === 'expired' ? (
                  <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-bold text-slate-400">
                    72h Window Expired
                  </span>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full bg-slate-950/80 px-3 py-1 text-xs font-bold tabular-nums ${
                      claim.urgency_tier === 'critical' ? 'animate-pulse-ring text-rose-300' : ''
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    {formatLiveCountdown(claim.deadline_iso)} left
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-xs">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSummaryClaim(claim)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 font-medium text-white hover:bg-slate-800 cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Ready-to-Submit Summary
                </button>
                <button
                  onClick={() =>
                    speakText(
                      `PMFBY Claim for ${claim.farmer_name}, ${claim.crop_name}. ${
                        claim.status === 'draft'
                          ? `${claim.hours_remaining} hours remaining to submit.`
                          : 'Claim submitted.'
                      }`
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                {claim.status === 'draft' && (
                  <button
                    onClick={() => handleSubmitClaim(claim.id)}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                  >
                    Mark Submitted
                  </button>
                )}
                <button
                  onClick={() => handleDeleteClaim(claim.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Ready-to-Submit Summary Modal */}
      {summaryClaim && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white">Ready-to-Submit PMFBY Claim Summary</h3>
            <pre className="whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs text-slate-200 font-mono">
              {buildSummaryText(summaryClaim)}
            </pre>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => handleCopySummary(summaryClaim)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? 'Copied!' : 'Copy for WhatsApp / CSC'}
              </button>
              <button
                onClick={() => setSummaryClaim(null)}
                className="rounded-lg border border-slate-700 px-3.5 py-2 text-xs text-slate-300 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
