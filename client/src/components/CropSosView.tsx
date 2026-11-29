import { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Stethoscope,
  Volume2,
  UserCheck,
  Sparkles,
} from 'lucide-react';
import { api, speakText } from '../api';
import type { CropCase, DiagnosisResult, Expert, OutcomeStatus } from '../types';

interface Props {
  cases: CropCase[];
  experts: Expert[];
  defaultDistrict: string;
  defaultVillage: string;
  onRefresh: () => Promise<void>;
}

const CROP_CARDS = [
  { id: 'Paddy', emoji: '🌾', hi: 'धान' },
  { id: 'Cotton', emoji: '☁️', hi: 'कपास' },
  { id: 'Tomato', emoji: '🍅', hi: 'टमाटर' },
  { id: 'Chilli', emoji: '🌶️', hi: 'मिर्च' },
  { id: 'Wheat', emoji: '🌾', hi: 'गेहूं' },
  { id: 'Potato', emoji: '🥔', hi: 'आलू' },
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

export function CropSosView({ cases, experts, defaultDistrict, defaultVillage, onRefresh }: Props) {
  const [farmerName, setFarmerName] = useState('');
  const [district, setDistrict] = useState(defaultDistrict);
  const [village, setVillage] = useState(defaultVillage);
  const [pincode, setPincode] = useState('522236');
  const [cropName, setCropName] = useState('Paddy');
  const [growthStage, setGrowthStage] = useState('Flowering');
  const [weather, setWeather] = useState('cyclone_rain');
  const [symptoms, setSymptoms] = useState<string[]>(['yellow_leaf_tips', 'water_soaked_lesions']);
  const [description, setDescription] = useState('');
  const [photoData, setPhotoData] = useState('');

  const [diagnoses, setDiagnoses] = useState<DiagnosisResult[] | null>(null);
  const [selectedTreatmentId, setSelectedTreatmentId] = useState('');
  const [selectedTreatmentName, setSelectedTreatmentName] = useState('');
  const [saving, setSaving] = useState(false);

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

  async function handleRunDiagnosis(e: React.FormEvent) {
    e.preventDefault();
    const res = await api.diagnose({
      crop_name: cropName,
      district,
      weather_condition: weather,
      symptoms,
      description,
    });
    setDiagnoses(res.diagnoses);
    const firstTreatment = res.diagnoses[0]?.treatments[0];
    if (firstTreatment) {
      setSelectedTreatmentId(firstTreatment.id);
      setSelectedTreatmentName(firstTreatment.name);
    }
  }

  async function handleSaveCase() {
    if (!farmerName.trim()) return;
    setSaving(true);
    try {
      await api.createCase({
        farmer_name: farmerName.trim(),
        district,
        village,
        pincode,
        crop_name: cropName,
        growth_stage: growthStage,
        weather_condition: weather,
        symptoms,
        description,
        photo_data: photoData,
        selected_treatment_id: selectedTreatmentId,
        selected_treatment_name: selectedTreatmentName,
      });
      setFarmerName('');
      setDescription('');
      setPhotoData('');
      setDiagnoses(null);
      await onRefresh();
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
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white">
          CropSOS: Symptom Diagnosis &amp; Local Treatment Efficacy
        </h2>
        <p className="text-sm text-slate-400">
          Diagnose crop problems (works with or without photos), compare treatments ranked by{' '}
          <strong className="text-emerald-300">verified local district recovery</strong>, and log outcomes.
        </p>
      </div>

      {/* Diagnosis Form */}
      <form
        onSubmit={handleRunDiagnosis}
        className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Farmer Name</label>
            <input
              required
              value={farmerName}
              onChange={(e) => setFarmerName(e.target.value)}
              placeholder="e.g. Subba Rao"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">District</label>
            <input
              required
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Village</label>
            <input
              required
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Pin-code</label>
            <input
              required
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs text-slate-400 mb-2">
              1. Tap Your Crop (फसल चुनें)
            </label>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {CROP_CARDS.map((c) => {
                const active = cropName === c.id;
                return (
                  <button
                    type="button"
                    key={c.id}
                    onClick={() => setCropName(c.id)}
                    className={`flex flex-col items-center justify-center rounded-xl border py-2.5 px-2 text-xs font-medium transition duration-200 hover:-translate-y-0.5 cursor-pointer ${
                      active
                        ? 'border-emerald-400 bg-emerald-500/20 text-white shadow-md shadow-emerald-900/30'
                        : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span className="text-xl mb-1">{c.emoji}</span>
                    <span>{c.id}</span>
                    <span className="text-[10px] text-slate-400">{c.hi}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-slate-400 mb-1">2. Growth Stage</label>
              <select
                value={growthStage}
                onChange={(e) => setGrowthStage(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                {['Seedling', 'Vegetative', 'Flowering', 'Fruiting / Boll', 'Ready to Harvest'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">3. Recent Weather</label>
              <div className="flex flex-wrap gap-1.5">
                {WEATHER_CARDS.map((w) => {
                  const active = weather === w.id;
                  return (
                    <button
                      type="button"
                      key={w.id}
                      onClick={() => setWeather(w.id)}
                      className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs transition cursor-pointer ${
                        active
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                          : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span>{w.emoji}</span>
                      <span>{w.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-2">Select Observed Symptoms (1-Tap)</label>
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
                      ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200'
                      : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600'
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
            <label className="block text-xs text-slate-400 mb-1">
              Crop Photo (Optional — works on low bandwidth without photo)
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-300 hover:border-emerald-500/50">
              <Camera className="h-4 w-4 text-emerald-400" />
              <span>{photoData ? 'Photo attached ✓' : 'Upload crop photo'}</span>
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Additional Notes</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Leaves yellowing after 2 days of rain"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 cursor-pointer"
          >
            <Stethoscope className="h-4 w-4" />
            Analyze Problem &amp; Local Solutions
          </button>
        </div>
      </form>

      {/* Diagnosis Results + Local Treatment Efficacy */}
      {diagnoses && diagnoses[0] && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                  {diagnoses[0].confidence_score}% Match
                </span>
                <span className="text-xs text-slate-400">{diagnoses[0].category}</span>
              </div>
              <h3 className="mt-1 text-lg font-bold text-white">{diagnoses[0].problem_name}</h3>
              <p className="mt-1 text-sm text-slate-300">{diagnoses[0].summary}</p>
            </div>
            <button
              type="button"
              onClick={() =>
                speakText(
                  `Diagnosis: ${diagnoses[0].problem_name}. ${diagnoses[0].summary}. Top recommended treatment: ${diagnoses[0].treatments[0]?.name}.`
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-slate-900 px-3 py-2 text-xs font-medium text-emerald-300 hover:bg-slate-800 cursor-pointer"
            >
              <Volume2 className="h-4 w-4" />
              Listen Advice
            </button>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Treatment Options (Ranked by Local Verified Success in {district})
            </h4>
            {diagnoses[0].treatments.map((tr) => {
              const selected = selectedTreatmentId === tr.id;
              return (
                <div
                  key={tr.id}
                  onClick={() => {
                    setSelectedTreatmentId(tr.id);
                    setSelectedTreatmentName(tr.name);
                  }}
                  className={`cursor-pointer rounded-xl border p-3.5 transition ${
                    selected
                      ? 'border-emerald-400 bg-slate-900'
                      : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white">{tr.name}</span>
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] uppercase text-slate-300">
                        {tr.type}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      {tr.local_success_rate !== null ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-semibold text-emerald-300">
                          <Sparkles className="h-3 w-3" />
                          {tr.local_success_rate}% Local Success ({tr.local_sample_size} cases)
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-slate-300">
                          ~{tr.global_efficacy}% Est. Efficacy
                        </span>
                      )}
                      <span className="font-semibold text-amber-300">₹{tr.cost_per_acre_inr}/acre</span>
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    Dosage: {tr.dosage} • Safe harvest wait (PHI): {tr.phi_days} days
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
              className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-500 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Case & Track Treatment Outcome'}
            </button>
          </div>
        </div>
      )}

      {/* Historical Cases & Outcome Validation Loop */}
      <div className="space-y-3">
        <h3 className="text-base font-semibold text-white">
          Reported Cases &amp; Local Outcome Validation ({cases.length})
        </h3>
        {cases.map((c) => {
          const districtExpert =
            experts.find((e) => e.district.toLowerCase() === c.district.toLowerCase()) ?? experts[0];
          return (
            <div
              key={c.id}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  {c.photo_data && (
                    <img
                      src={c.photo_data}
                      alt={c.crop_name}
                      className="h-14 w-14 rounded-xl object-cover border border-slate-700"
                    />
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-300">
                        {c.crop_name}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        {c.predicted_problem_name}
                      </span>
                      <span className="text-xs text-slate-400">
                        • {c.farmer_name} ({c.village}, {c.district})
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      Treatment: <strong className="text-slate-200">{c.selected_treatment_name}</strong>
                    </p>
                  </div>
                </div>

                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                    c.outcome_status === 'recovered'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : c.outcome_status === 'partial'
                        ? 'bg-amber-500/20 text-amber-300'
                        : c.outcome_status === 'failed'
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  Outcome: {c.outcome_status}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/80 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-slate-400">Did it work?</span>
                  {(['recovered', 'partial', 'failed'] as const).map((st) => (
                    <button
                      key={st}
                      onClick={() => handleLogOutcome(c.id, st)}
                      className={`rounded-lg border px-2.5 py-1 capitalize cursor-pointer ${
                        c.outcome_status === st
                          ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200'
                          : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                {districtExpert && (
                  <button
                    onClick={() => handleEscalate(c.id, districtExpert.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-cyan-300 hover:bg-cyan-500/20 cursor-pointer"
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
