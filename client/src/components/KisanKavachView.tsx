import { photo } from '../photo';
import { useWords } from '../words';
import { useEffect, useState } from 'react';
import { CloudLightning, Clock, Volume2, FileText, CheckCircle2, Camera, Copy, Trash2 } from 'lucide-react';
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
  unconfirmed: 'border-amber-400/40 bg-amber-500/10 text-amber-200',
  critical: 'border-[#fb7185]/45 bg-[#fb7185]/10 text-[#fb7185]',
  urgent: 'border-amber-400/40 bg-amber-500/10 text-amber-200',
  normal: 'border-[#22c55e]/30 bg-[#062c1e]/75 text-[#e7e0d0]',
  expired: 'border-[#e7e0d0]/15 bg-[#031811]/80 text-[#e7e0d0]/55',
  submitted: 'border-[#a3e635]/35 bg-[#062c1e]/80 text-[#a3e635]',
};

export function KisanKavachView({ claims, defaultDistrict, defaultVillage, lang, onRefresh }: Props) {
  const w = useWords();
  const [category, setCategory] = useState('unknown');
  const [error, setError] = useState('');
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
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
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
    photo(file)
      .then((img) => setter(img.src))
      .catch(() => setError(w('Cannot read this photo')));
  }

  async function handleCreateClaim(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api.createClaim({
        report_category: category,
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
    } catch {
      setError('Check the incident time, photos and required fields. Nothing was confirmed.');
      return;
    }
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
    if (!confirm(w('Delete this incident record?'))) return;
    await api.deleteClaim(id);
    await onRefresh();
  }

  function buildSummaryText(c: ClaimWithCountdown): string {
    return [
      c.is_demo ? 'SAMPLE ONLY / SIMULATED INCIDENT' : 'INCIDENT RECORD / NOT AN OFFICIAL SUBMISSION',
      'Category: ' + c.report_category,
      '------------------------------------------------------------',
      `Farmer Name: ${c.farmer_name}`,
      `Location: ${c.village}, ${c.district} (PIN: ${c.pincode})`,
      `Crop: ${c.crop_name} | Survey/Khasra No: ${c.survey_number}`,
      `PMFBY Policy ID: ${c.policy_number || 'Pending Verification'}`,
      `Calamity: ${c.calamity_type.toUpperCase()} at ${new Date(c.calamity_timestamp).toLocaleString()}`,
      `Affected Area: ${c.affected_acres} acres | Estimated Loss: ${c.estimated_loss_pct}%`,
      `Evidence Attached: Before Photo (${c.before_photo ? 'Yes' : 'No'}), After Photo (${c.after_photo ? 'Yes' : 'No'})`,
      `Status: ${c.status.toUpperCase()} | Reminder: ${c.deadline_iso ? new Date(c.deadline_iso).toLocaleString() : 'Confirm with insurer'}`,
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
              {w('KisanKavach Storm Shield')}
            </p>
            <h2 className="mt-1 text-2xl font-bold text-[#f8f6f0]">{w('Storm damage documentation')}</h2>
            <p className="mt-1 text-sm text-[#e7e0d0]/75">
              {w(
                'The 72-hour timer is a planning reminder. Confirm the applicable deadline with your insurer. This tool does not file claims.',
              )}
            </p>
          </div>

          <button
            onClick={() => setShowClaimForm((v) => !v)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-[#031811] transition hover:bg-amber-400 cursor-pointer"
          >
            <Clock className="h-4 w-4" />
            {w('New incident')}
          </button>
        </div>

        {/* PMFBY Compliance & Checklist */}
        <section className="rounded-2xl border border-amber-500/30 bg-[#062c1e]/85 p-5 text-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-amber-300">
              <a
                href="https://www.pmfby.gov.in/guidelines"
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                {w('PMFBY operational guidelines ↗')}
              </a>
            </span>
            <span className="rounded-full bg-[#031811] px-3 py-1 text-[11px] text-[#e7e0d0]/80">
              {w('Documentation Helper Only')}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-[#e7e0d0]/90">
            {[
              'Confirm the reporting window',
              'Keep before and after photos',
              'Check survey and policy numbers',
              'Report directly to the insurer',
            ].map((text) => (
              <span key={text}>• {w(text)}</span>
            ))}
          </div>
          <p className="text-[11px] text-amber-200/85 pt-2 border-t border-amber-500/20">
            {w('No. Contact your insurer directly. This tool only organises documentation.').replace(
              /^[^.]+\. /,
              '',
            )}
          </p>
        </section>

        {/* Unified Living Fields Storm Survival Advisor (No Blue/Purple) */}
        <section className="rounded-2xl border border-[#22c55e]/25 bg-[#062c1e]/75 p-5 space-y-4">
          <h3 className="flex items-center gap-2 text-base font-semibold text-[#f8f6f0]">
            <CloudLightning className="h-4 w-4 text-amber-300" />
            {w('Pre-Storm Crop & Land Survival Advisor')}
          </h3>
          <form onSubmit={handleGetAdvice} className="grid grid-cols-1 gap-3 sm:grid-cols-5 items-end">
            <div>
              <label className="block text-xs text-[#e7e0d0]/75 mb-1">{w('Crop')}</label>
              <select value={advCrop} onChange={(e) => setAdvCrop(e.target.value)} className={inputClass}>
                {['Paddy', 'Cotton', 'Tomato', 'Chilli', 'Wheat', 'Banana'].map((c) => (
                  <option key={c} value={c}>
                    {w(c)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#e7e0d0]/75 mb-1">{w('Growth Stage')}</label>
              <select value={advStage} onChange={(e) => setAdvStage(e.target.value)} className={inputClass}>
                {['Seedling', 'Vegetative', 'Flowering', 'Fruiting', 'Ready to Harvest'].map((s) => (
                  <option key={s} value={s}>
                    {w(s)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#e7e0d0]/75 mb-1">{w('Land / Soil Type')}</label>
              <select value={advSoil} onChange={(e) => setAdvSoil(e.target.value)} className={inputClass}>
                <option value="black_cotton">{w('Black Cotton (Regur)')}</option>
                <option value="alluvial">{w('Alluvial / River Delta')}</option>
                <option value="red_loamy">{w('Red Loamy Soil')}</option>
                <option value="coastal_saline">{w('Coastal Saline Land')}</option>
                <option value="sandy_loam">{w('Sandy Loam')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#e7e0d0]/75 mb-1">{w('Weather Threat')}</label>
              <select
                value={advCalamity}
                onChange={(e) => setAdvCalamity(e.target.value as CalamityType)}
                className={inputClass}
              >
                <option value="cyclone">{w('Cyclone / Tufan')}</option>
                <option value="heavy_rain">{w('Heavy Unseasonal Rain')}</option>
                <option value="hailstorm">{w('Hailstorm')}</option>
                <option value="waterlogging">{w('Field Waterlogging')}</option>
              </select>
            </div>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-[#22c55e] px-4 py-2 text-sm font-bold text-[#031811] transition hover:bg-[#a3e635] cursor-pointer"
            >
              {w('Get Survival Steps')}
            </button>
          </form>

          {advice && (
            <div className="rounded-xl border border-[#a3e635]/30 bg-[#031811]/85 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#a3e635]">
                  {lang === 'en' ? advice.headline : w('Weather Threat') + ' · ' + w(advice.crop_name)}
                </h4>
                <button
                  type="button"
                  onClick={() => speakText('storm', lang)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#22c55e]/35 bg-[#062c1e] px-3 py-1.5 text-xs font-semibold text-[#a3e635] cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  {w('Listen Instructions')}
                </button>
              </div>
              <ol className="space-y-1.5 text-xs text-[#e7e0d0] list-decimal list-inside">
                {(lang === 'en'
                  ? advice.steps
                  : [
                      w('Check local warnings and stay away from flooded fields.'),
                      w('Keep before and after photos'),
                      w('Report directly to the insurer'),
                    ]
                ).map((st, i) => (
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
            <h3 className="text-sm font-bold text-[#f8f6f0]">{w('Document damage')}</h3>
            {error && <p role="alert">{error}</p>}
            <label className="block">
              {w('Reporting category')}
              <select className={inputClass} value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="unknown">{w('Unconfirmed or other loss')}</option>
                <option value="localized">{w('Notified localised calamity')}</option>
                <option value="post_harvest">{w('Notified post-harvest loss')}</option>
              </select>
            </label>
            <p>
              {category === 'unknown'
                ? w('Confirm the event category with your insurer immediately.')
                : w('72-hour reminder only. Check your crop, policy and state notification.')}
            </p>
            <progress
              className="w-full accent-lime-300"
              max={5}
              value={[farmerName, surveyNo, beforePhoto, afterPhoto, notes].filter(Boolean).length}
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                required
                value={farmerName}
                onChange={(e) => setFarmerName(e.target.value)}
                placeholder={w('Farmer Name')}
                className={inputClass}
              />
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
              <input
                required
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder={w('Pin-code')}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <select
                value={w(cropName || '')}
                onChange={(e) => setCropName(e.target.value)}
                className={inputClass}
              >
                {['Paddy', 'Cotton', 'Tomato', 'Chilli', 'Wheat'].map((c) => (
                  <option key={c} value={c}>
                    {w(c)}
                  </option>
                ))}
              </select>
              <select
                value={calamityType}
                onChange={(e) => setCalamityType(e.target.value as CalamityType)}
                className={inputClass}
              >
                <option value="cyclone">{w('Cyclone / Tufan')}</option>
                <option value="heavy_rain">{w('Heavy Rain')}</option>
                <option value="hailstorm">{w('Hailstorm')}</option>
                <option value="waterlogging">{w('Waterlogging')}</option>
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
                placeholder={w('Survey / Khasra No.')}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                value={policyNo}
                onChange={(e) => setPolicyNo(e.target.value)}
                placeholder={w('PMFBY Policy ID (optional)')}
                className={inputClass}
              />
              <div>
                <label className="block text-[11px] text-[#e7e0d0]/75 mb-1">{w('Affected Acres')}</label>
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
                <label className="block text-[11px] text-[#e7e0d0]/75 mb-1">{w('Estimated Loss (%)')}</label>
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
                <span>{beforePhoto ? 'Before Photo Attached ✓' : w('Upload Before-Storm Photo')}</span>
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
                <span>
                  {afterPhoto ? 'After-Damage Photo Attached ✓' : w('Capture / Upload Damage Photo')}
                </span>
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
              placeholder={w('Damage details (e.g. lodging, submerged field)')}
              className={inputClass}
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowClaimForm(false)}
                className="min-h-[44px] rounded-xl border border-[#22c55e]/30 px-4 py-2 text-xs text-[#e7e0d0] cursor-pointer"
              >
                {w('Cancel')}
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-amber-500 px-5 py-2 text-xs font-bold text-[#031811] hover:bg-amber-400 cursor-pointer"
              >
                {w('Save incident')}
              </button>
            </div>
          </form>
        )}

        {/* Claims List */}
        {claims.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#22c55e]/25 p-8 text-center text-sm text-[#e7e0d0]/70">
            No storm-damage claims recorded yet. Click &quot;New incident&quot; to begin documenting an
            incident.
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
                          {w('Demo Record')}
                        </span>
                      )}
                      <span className="rounded bg-[#031811] px-2 py-0.5 text-xs font-semibold text-[#f8f6f0]">
                        {w(claim.crop_name || '')}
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
                        {w('Marked Submitted')}
                      </span>
                    ) : !claim.deadline_iso ? (
                      <span>{w('Confirm deadline with insurer')}</span>
                    ) : Date.parse(claim.deadline_iso) <= nowMs ? (
                      <span className="rounded-full bg-[#031811] px-3 py-1 text-xs font-bold text-[#e7e0d0]/60">
                        {w('Reminder elapsed')}
                      </span>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full bg-[#031811]/90 px-3 py-1 text-xs font-bold tabular-nums ${
                          claim.urgency_tier === 'critical' ? 'animate-pulse-ring text-[#fb7185]' : ''
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        {formatLiveCountdown(claim.deadline_iso)} {w('left')}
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
                      {w('Incident Summary')}
                    </button>
                    <button
                      onClick={() => speakText(claim.status === 'draft' ? 'draft' : 'sent', lang)}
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
                        {w('Mark as reported externally')}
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
                {w('PMFBY Localized Calamity Incident Summary')}
              </h3>
              <pre className="whitespace-pre-wrap rounded-xl border border-[#22c55e]/20 bg-[#031811] p-4 text-xs text-[#e7e0d0] font-mono">
                {buildSummaryText(summaryClaim)}
              </pre>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => {
                    const href = URL.createObjectURL(
                      new Blob([buildSummaryText(summaryClaim)], { type: 'text/plain;charset=utf-8' }),
                    );
                    const a = document.createElement('a');
                    a.href = href;
                    a.download =
                      (summaryClaim.is_demo ? 'sample-' : '') + 'incident-' + summaryClaim.id + '.txt';
                    a.click();
                    setTimeout(() => URL.revokeObjectURL(href), 2000);
                  }}
                  className="p-3 text-lime-200"
                >
                  {w('Download summary')}
                </button>
                <button
                  type="button"
                  onClick={() => handleCopySummary(summaryClaim)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#22c55e] px-4 py-2 text-xs font-bold text-[#031811] hover:bg-[#a3e635] cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copied ? 'Copied!' : w('Copy Summary')}
                </button>
                <button
                  onClick={() => setSummaryClaim(null)}
                  className="min-h-[40px] rounded-xl border border-[#22c55e]/30 px-4 py-2 text-xs text-[#e7e0d0] cursor-pointer"
                >
                  {w('Close')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
