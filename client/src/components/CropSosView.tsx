import { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Stethoscope,
  Volume2,
  UserCheck,
  Sparkles,
  Mic,
  AlertTriangle,
  ShieldCheck,
} from 'lucide-react';
import { api, enqueueOfflineItem, speakText } from '../api';
import { ScanningImage } from './LivingFields';
import type { CropCase, DiagnosisResult, Expert, LangCode, OutcomeStatus } from '../types';

interface Props {
  cases: CropCase[];
  experts: Expert[];
  defaultDistrict: string;
  defaultVillage: string;
  lang: LangCode;
  onRefresh: () => Promise<void>;
  onOfflineQueued: () => void;
}

const CROP_CARDS = [
  { id: 'Paddy', emoji: '🌾', hi: 'धान / వరి' },
  { id: 'Cotton', emoji: '☁️', hi: 'कपास / పత్తి' },
  { id: 'Tomato', emoji: '🍅', hi: 'टमाटर / టమోటా' },
  { id: 'Chilli', emoji: '🌶️', hi: 'मिर्च / మిర్చి' },
  { id: 'Wheat', emoji: '🌾', hi: 'गेहूं / గోధుమ' },
  { id: 'Potato', emoji: '🥔', hi: 'आलू / బంగాళాదుంప' },
];

const WEATHER_CARDS = [
  { id: 'cyclone_rain', label: 'Cyclone / Tufan', emoji: '🌪️' },
  { id: 'heavy_rain', label: 'Heavy Rain', emoji: '🌧️' },
  { id: 'waterlogging', label: 'Waterlogging', emoji: '🌊' },
  { id: 'humid', label: 'Humid / Cloudy', emoji: '☁️' },
  { id: 'dry_heat', label: 'Dry Heatwave', emoji: '☀️' },
];

const SYMPTOM_OPTIONS = [
  { id: 'yellow_leaf_tips', label: 'Yellowing Leaf Tips' },
  { id: 'water_soaked_lesions', label: 'Water-Soaked Spots' },
  { id: 'diamond_spots', label: 'Diamond / Spindle Spots' },
  { id: 'dark_water_spots', label: 'Dark Brown Patches' },
  { id: 'white_mold_underside', label: 'White Mold Under Leaf' },
  { id: 'curled_leaves', label: 'Curled / Twisted Leaves' },
  { id: 'wilting', label: 'Sudden Wilting / Drooping' },
  { id: 'fruit_rot', label: 'Fruit / Boll Rotting' },
];

export function CropSosView({
  cases,
  experts,
  defaultDistrict,
  defaultVillage,
  lang,
  onRefresh,
  onOfflineQueued,
}: Props) {
  const [farmerName, setFarmerName] = useState('');
  const [district, setDistrict] = useState(defaultDistrict);
  const [village, setVillage] = useState(defaultVillage);
  const [pincode, setPincode] = useState('522236');
  const [soilType, setSoilType] = useState('black_cotton');
  const [cropName, setCropName] = useState('Paddy');
  const [cropVariety, setCropVariety] = useState('');
  const [growthStage, setGrowthStage] = useState('Flowering');
  const [weather, setWeather] = useState('cyclone_rain');
  const [onsetDate, setOnsetDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [areaAcres, setAreaAcres] = useState(1.5);
  const [isSpreading, setIsSpreading] = useState(true);
  const [symptoms, setSymptoms] = useState<string[]>(['yellow_leaf_tips', 'water_soaked_lesions']);
  const [description, setDescription] = useState('');
  const [photoData, setPhotoData] = useState('');

  const [scanning, setScanning] = useState(false);
  const [listening, setListening] = useState(false);
  const [diagnoses, setDiagnoses] = useState<DiagnosisResult[] | null>(null);
  const [selectedTreatmentId, setSelectedTreatmentId] = useState('');
  const [selectedTreatmentName, setSelectedTreatmentName] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  function toggleSymptom(id: string) {
    setSymptoms((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  }

  function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPhotoData(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function handleVoiceInput() {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setStatusMsg('Voice input is not supported in this browser — please type symptoms below.');
      return;
    }

    const rec = new SpeechRec() as {
      lang: string;
      interimResults: boolean;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    };
    rec.lang = lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript || '';
      if (transcript) {
        setDescription((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  }

  async function handleRunDiagnosis(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg(null);
    setScanning(true);
    try {
      const res = await api.diagnose({
        crop_name: cropName,
        district,
        weather_condition: weather,
        symptoms,
        description,
        photo_data: photoData,
        is_spreading: isSpreading,
        affected_area_acres: areaAcres,
      });
      setDiagnoses(res.diagnoses);
      const firstTreatment = res.diagnoses[0]?.treatments[0];
      if (firstTreatment) {
        setSelectedTreatmentId(firstTreatment.id);
        setSelectedTreatmentName(firstTreatment.name);
      }
    } catch {
      setStatusMsg('Network unavailable for live analysis — save as offline draft below.');
    } finally {
      setScanning(false);
    }
  }

  async function handleSaveCase() {
    if (!farmerName.trim()) {
      setStatusMsg('Please enter Farmer Name before saving.');
      return;
    }
    setSaving(true);
    setStatusMsg(null);
    const payload = {
      farmer_name: farmerName.trim(),
      district,
      village,
      pincode,
      soil_type: soilType,
      crop_name: cropName,
      crop_variety: cropVariety.trim(),
      growth_stage: growthStage,
      weather_condition: weather,
      symptom_onset_date: onsetDate,
      affected_area_acres: areaAcres,
      is_spreading: isSpreading,
      symptoms,
      description,
      photo_data: photoData,
      selected_treatment_id: selectedTreatmentId,
      selected_treatment_name: selectedTreatmentName,
    };

    try {
      if (!navigator.onLine) throw new Error('Offline');
      await api.createCase(payload);
      setFarmerName('');
      setDescription('');
      setPhotoData('');
      setDiagnoses(null);
      setStatusMsg('Case saved & verified in CropSOS database.');
      await onRefresh();
    } catch {
      enqueueOfflineItem('case', payload);
      onOfflineQueued();
      setStatusMsg('Saved offline! Will sync automatically when internet returns.');
    } finally {
      setSaving(false);
    }
  }

  async function handleLogOutcome(caseId: number, status: Exclude<OutcomeStatus, 'pending'>) {
    await api.logOutcome(caseId, status, `Marked as ${status} via follow-up`);
    await onRefresh();
  }

  async function handleEscalate(caseId: number, expertId: number) {
    await api.escalateCase(caseId, expertId);
    await onRefresh();
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h2 className="text-xl font-bold text-[#f8f6f0]">
          CropSOS: Emergency Reporting &amp; Scientific Treatment Intelligence
        </h2>
        <p className="text-sm text-[#e7e0d0]/75">
          Uncertainty-aware diagnosis with ICAR/KVK-sourced guidance, PPE &amp; PHI safety, and local recovery tracking
        </p>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-[#a3e635]/40 bg-[#062c1e] px-4 py-2.5 text-xs font-medium text-[#a3e635]">
          {statusMsg}
        </div>
      )}

      {/* Reporting Form */}
      <form
        onSubmit={handleRunDiagnosis}
        className="rounded-2xl border border-[#22c55e]/20 bg-[#062c1e]/70 p-5 space-y-4"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="block text-xs text-[#e7e0d0]/75 mb-1">Farmer Name</label>
            <input
              required
              value={farmerName}
              onChange={(e) => setFarmerName(e.target.value)}
              placeholder="e.g. Subba Rao"
              className="w-full rounded-xl border border-[#22c55e]/30 bg-[#031811] px-3 py-2 text-sm text-[#f8f6f0]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#e7e0d0]/75 mb-1">District</label>
            <input
              required
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full rounded-xl border border-[#22c55e]/30 bg-[#031811] px-3 py-2 text-sm text-[#f8f6f0]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#e7e0d0]/75 mb-1">Village</label>
            <input
              required
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              className="w-full rounded-xl border border-[#22c55e]/30 bg-[#031811] px-3 py-2 text-sm text-[#f8f6f0]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#e7e0d0]/75 mb-1">Pin-code</label>
            <input
              required
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              className="w-full rounded-xl border border-[#22c55e]/30 bg-[#031811] px-3 py-2 text-sm text-[#f8f6f0]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#e7e0d0]/75 mb-1">Land / Soil Type</label>
            <select
              value={soilType}
              onChange={(e) => setSoilType(e.target.value)}
              className="w-full rounded-xl border border-[#22c55e]/30 bg-[#031811] px-3 py-2 text-sm text-[#f8f6f0]"
            >
              <option value="black_cotton">Black Cotton (Regur)</option>
              <option value="alluvial">Alluvial / Delta</option>
              <option value="red_loamy">Red Loamy</option>
              <option value="coastal_saline">Coastal Saline</option>
              <option value="sandy_loam">Sandy Loam</option>
            </select>
          </div>
        </div>

        {/* Visual Crop Selector */}
        <div>
          <label className="block text-xs text-[#e7e0d0]/75 mb-2">
            1. Tap Your Crop (పంట / फसल)
          </label>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {CROP_CARDS.map((c) => {
              const active = cropName === c.id;
              return (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => setCropName(c.id)}
                  className={`flex flex-col items-center justify-center rounded-xl border py-2.5 px-2 text-xs font-medium transition hover:-translate-y-0.5 cursor-pointer ${
                    active
                      ? 'border-[#a3e635] bg-[#22c55e]/20 text-white'
                      : 'border-[#22c55e]/20 bg-[#031811] text-[#e7e0d0]'
                  }`}
                >
                  <span className="text-xl mb-1">{c.emoji}</span>
                  <span>{c.id}</span>
                  <span className="text-[10px] text-[#e7e0d0]/60">{c.hi}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div>
            <label className="block text-xs text-[#e7e0d0]/75 mb-1">Variety (optional)</label>
            <input
              value={cropVariety}
              onChange={(e) => setCropVariety(e.target.value)}
              placeholder="e.g. BPT-5204"
              className="w-full rounded-xl border border-[#22c55e]/30 bg-[#031811] px-3 py-2 text-sm text-[#f8f6f0]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#e7e0d0]/75 mb-1">Growth Stage</label>
            <select
              value={growthStage}
              onChange={(e) => setGrowthStage(e.target.value)}
              className="w-full rounded-xl border border-[#22c55e]/30 bg-[#031811] px-3 py-2 text-sm text-[#f8f6f0]"
            >
              {['Seedling', 'Vegetative', 'Flowering', 'Fruiting / Boll', 'Ready to Harvest'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#e7e0d0]/75 mb-1">Symptoms Started</label>
            <input
              type="date"
              value={onsetDate}
              onChange={(e) => setOnsetDate(e.target.value)}
              className="w-full rounded-xl border border-[#22c55e]/30 bg-[#031811] px-3 py-2 text-sm text-[#f8f6f0]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#e7e0d0]/75 mb-1">Affected Acres &amp; Spread</label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                step="0.5"
                min="0.1"
                value={areaAcres}
                onChange={(e) => setAreaAcres(Number(e.target.value))}
                className="w-20 rounded-xl border border-[#22c55e]/30 bg-[#031811] px-2.5 py-2 text-sm text-[#f8f6f0]"
              />
              <label className="flex items-center gap-1.5 text-xs text-[#e7e0d0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isSpreading}
                  onChange={(e) => setIsSpreading(e.target.checked)}
                />
                Spreading?
              </label>
            </div>
          </div>
        </div>

        {/* Weather & Symptoms */}
        <div>
          <label className="block text-xs text-[#e7e0d0]/75 mb-1.5">Recent Weather</label>
          <div className="flex flex-wrap gap-1.5">
            {WEATHER_CARDS.map((w) => (
              <button
                type="button"
                key={w.id}
                onClick={() => setWeather(w.id)}
                className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs transition cursor-pointer ${
                  weather === w.id
                    ? 'border-[#a3e635] bg-[#22c55e]/20 text-white'
                    : 'border-[#22c55e]/20 bg-[#031811] text-[#e7e0d0]'
                }`}
              >
                <span>{w.emoji}</span>
                <span>{w.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs text-[#e7e0d0]/75 mb-2">Observed Symptoms (1-Tap)</label>
          <div className="flex flex-wrap gap-2">
            {SYMPTOM_OPTIONS.map((sym) => {
              const active = symptoms.includes(sym.id);
              return (
                <button
                  type="button"
                  key={sym.id}
                  onClick={() => toggleSymptom(sym.id)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'border-[#a3e635] bg-[#22c55e]/20 text-white'
                      : 'border-[#22c55e]/20 bg-[#031811] text-[#e7e0d0]'
                  }`}
                >
                  {sym.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 items-center">
          <div>
            <label className="block text-xs text-[#e7e0d0]/75 mb-1">
              Crop Photo (Optional — works without photo on slow networks)
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[#22c55e]/40 bg-[#031811] px-3 py-2 text-xs text-[#e7e0d0]">
              <Camera className="h-4 w-4 text-[#a3e635]" />
              <span>{photoData ? 'Photo attached ✓' : 'Capture / Upload crop photo'}</span>
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>
          </div>
          <div>
            <label className="block text-xs text-[#e7e0d0]/75 mb-1">Voice / Text Description</label>
            <div className="flex gap-2">
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Speak or type crop symptoms..."
                className="flex-1 rounded-xl border border-[#22c55e]/30 bg-[#031811] px-3 py-2 text-sm text-[#f8f6f0]"
              />
              <button
                type="button"
                onClick={handleVoiceInput}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                  listening
                    ? 'border-[#fb7185] bg-[#fb7185]/20 text-[#fb7185]'
                    : 'border-[#22c55e]/30 bg-[#031811] text-[#a3e635]'
                }`}
                title="Voice Reporting"
              >
                <Mic className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {photoData && (
          <ScanningImage
            src={photoData}
            alt="Uploaded crop preview"
            scanning={scanning}
            stageLabel={scanning ? 'Evaluating symptoms & image quality...' : undefined}
          />
        )}

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#22c55e] px-5 py-2.5 text-sm font-bold text-[#031811] hover:bg-[#a3e635] cursor-pointer"
          >
            <Stethoscope className="h-4 w-4" />
            Analyze Problem &amp; Uncertainty
          </button>
        </div>
      </form>

      {/* Uncertainty-Aware Diagnosis & Scientific Treatment Plan */}
      {diagnoses && diagnoses[0] && (
        <div className="rounded-2xl border border-[#a3e635]/40 bg-[#062c1e]/90 p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#22c55e]/20 px-2.5 py-0.5 text-xs font-bold text-[#a3e635]">
                  {diagnoses[0].confidence_score}% Symptom Match
                </span>
                <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-semibold text-amber-300 uppercase">
                  Severity: {diagnoses[0].severity}
                </span>
                <span className="text-xs text-[#e7e0d0]/70">{diagnoses[0].category}</span>
              </div>
              <h3 className="mt-1.5 text-lg font-bold text-white">{diagnoses[0].problem_name}</h3>
              <p className="mt-1 text-sm text-[#e7e0d0]">{diagnoses[0].summary}</p>
            </div>
            <button
              type="button"
              onClick={() =>
                speakText(
                  `${diagnoses[0].problem_name}. ${diagnoses[0].uncertainty_note}`,
                  lang
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#22c55e]/40 bg-[#031811] px-3 py-2 text-xs font-semibold text-[#a3e635] cursor-pointer"
            >
              <Volume2 className="h-4 w-4" />
              Listen Advice
            </button>
          </div>

          {/* Uncertainty & Image Quality Notice */}
          <div className="rounded-xl border border-amber-500/30 bg-amber-950/25 p-3 text-xs space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              Uncertainty &amp; Verification Notice ({diagnoses[0].uncertainty_level.replace('_', ' ')})
            </div>
            <p className="text-[#e7e0d0]">{diagnoses[0].uncertainty_note}</p>
            <p className="text-[#e7e0d0]/75">{diagnoses[0].image_quality_note}</p>
            {diagnoses[0].alternative_possibilities.length > 0 && (
              <p className="text-[#e7e0d0]/80">
                Alternatives to rule out: {diagnoses[0].alternative_possibilities.join(' • ')}
              </p>
            )}
          </div>

          {/* Treatments with Scientific Metadata */}
          <div className="space-y-3">
            {diagnoses[0].treatments.map((tr) => {
              const selected = selectedTreatmentId === tr.id;
              return (
                <div
                  key={tr.id}
                  onClick={() => {
                    setSelectedTreatmentId(tr.id);
                    setSelectedTreatmentName(tr.name);
                  }}
                  className={`cursor-pointer rounded-xl border p-4 space-y-1.5 transition ${
                    selected
                      ? 'border-[#a3e635] bg-[#031811]'
                      : 'border-[#22c55e]/20 bg-[#031811]/60 hover:border-[#22c55e]/40'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-white">{tr.name}</span>
                      <span className="rounded bg-[#062c1e] px-2 py-0.5 text-[10px] uppercase text-[#a3e635]">
                        {tr.type}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded bg-[#22c55e]/15 px-2 py-0.5 text-[10px] text-[#22c55e]">
                        <ShieldCheck className="h-3 w-3" />
                        {tr.evidence_label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      {tr.local_success_rate !== null && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#22c55e]/20 px-2.5 py-0.5 font-semibold text-[#a3e635]">
                          <Sparkles className="h-3 w-3" />
                          {tr.local_success_rate}% Local ({tr.local_sample_size} cases)
                        </span>
                      )}
                      <span className="font-semibold text-amber-300">₹{tr.cost_per_acre_inr}/acre</span>
                    </div>
                  </div>
                  <p className="text-xs text-[#e7e0d0]">
                    <strong>Dosage &amp; Method:</strong> {tr.dosage} — {tr.application_method}
                  </p>
                  <p className="text-[11px] text-rose-200/90">
                    <strong>Safety &amp; PPE:</strong> {tr.precautions} PPE: {tr.ppe_guidance} •{' '}
                    <strong>PHI:</strong> {tr.phi_days} days
                  </p>
                  <p className="text-[11px] text-[#e7e0d0]/60">
                    Source: {tr.source} (Verified {tr.last_verified_date})
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveCase}
              className="rounded-xl bg-[#22c55e] px-5 py-2.5 text-sm font-bold text-[#031811] hover:bg-[#a3e635] cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Report & Generate Case ID'}
            </button>
          </div>
        </div>
      )}

      {/* Historical Cases */}
      <div className="space-y-3">
        <h3 className="text-base font-semibold text-[#f8f6f0]">
          Reported Cases &amp; Outcome Validation ({cases.length})
        </h3>
        {cases.map((c) => {
          const districtExpert =
            experts.find((e) => e.district.toLowerCase() === c.district.toLowerCase()) ?? experts[0];
          return (
            <div
              key={c.id}
              className="rounded-2xl border border-[#22c55e]/20 bg-[#062c1e]/60 p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#031811] px-2 py-0.5 text-[11px] font-mono text-[#a3e635]">
                      {c.case_code}
                    </span>
                    <span className="text-sm font-semibold text-white">
                      {c.crop_name} — {c.expert_corrected_problem || c.predicted_problem_name}
                    </span>
                    <span className="text-xs text-[#e7e0d0]/70">
                      • {c.farmer_name} ({c.village}, {c.district})
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#e7e0d0]/80">
                    Treatment: <strong>{c.selected_treatment_name || 'Pending Expert Review'}</strong>
                  </p>
                </div>

                <span className="rounded-full bg-[#031811] px-2.5 py-0.5 text-xs font-semibold capitalize text-[#a3e635]">
                  {c.outcome_status}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#22c55e]/15 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-[#e7e0d0]/70">Outcome:</span>
                  {(['recovered', 'partial', 'failed'] as const).map((st) => (
                    <button
                      key={st}
                      onClick={() => handleLogOutcome(c.id, st)}
                      className={`rounded-lg border px-2.5 py-1 capitalize cursor-pointer ${
                        c.outcome_status === st
                          ? 'border-[#a3e635] bg-[#22c55e]/20 text-white'
                          : 'border-[#22c55e]/20 bg-[#031811] text-[#e7e0d0]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                {districtExpert && (
                  <button
                    onClick={() => handleEscalate(c.id, districtExpert.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#22c55e]/30 bg-[#031811] px-2.5 py-1 text-[#a3e635] cursor-pointer"
                  >
                    {c.escalated_expert_id ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Escalated to KVK Expert
                      </>
                    ) : (
                      <>
                        <UserCheck className="h-3.5 w-3.5" />
                        Escalate to {districtExpert.name}
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
