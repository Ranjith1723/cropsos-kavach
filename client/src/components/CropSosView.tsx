import { photo } from '../photo';
import { useWords } from '../words';
import { useState, useEffect, useRef } from 'react';
import {
  Camera,
  CheckCircle2,
  Stethoscope,
  Volume2,
  UserCheck,
  Mic,
  AlertTriangle,
  ShieldCheck,
  ArrowLeft,
  ArrowRight,
  X,
} from 'lucide-react';
import { api, enqueueOfflineItem, setStoredToken, speakText } from '../api';
import { PageTransition, ScanningImage } from './LivingFields';
import type { CropCase, DiagnosisResult, Expert, LangCode, OutcomeStatus, PublicUser } from '../types';

interface Props {
  cases: CropCase[];
  experts: Expert[];
  defaultDistrict: string;
  defaultVillage: string;
  lang: LangCode;
  isGuestEmergency?: boolean;
  onRefresh: () => Promise<void>;
  onOfflineQueued: () => void;
  onGuestSubmitted?: (user: PublicUser, token: string, caseCode: string) => void;
}

const STEPS = [
  '1. Farmer & Farm',
  '2. Crop & Stage',
  '3. Symptoms & Weather',
  '4. Photos & Voice',
  '5. Area & Spread',
  '6. Review & Analyze',
];

const CROP_CARDS = [
  { id: 'Paddy', emoji: '🌾', sub: 'వరి / धान' },
  { id: 'Cotton', emoji: '☁️', sub: 'పత్తి / कपास' },
  { id: 'Tomato', emoji: '🍅', sub: 'టమోటా / टमाटर' },
  { id: 'Chilli', emoji: '🌶️', sub: 'మిర్చి / मिर्च' },
  { id: 'Wheat', emoji: '🌾', sub: 'గోధుమ / गेहूं' },
  { id: 'Potato', emoji: '🥔', sub: 'బంగాళాదుంప / आलू' },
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
  isGuestEmergency = false,
  onRefresh,
  onOfflineQueued,
  onGuestSubmitted,
}: Props) {
  const w = useWords();
  const [requestId, newRequest] = useState(() => crypto.randomUUID());
  const recognition = useRef<{ abort: () => void } | null>(null);
  useEffect(
    () => () => {
      recognition.current?.abort();
    },
    [lang],
  );
  const [step, setStep] = useState(1);

  // Step 1
  const [farmerName, setFarmerName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [district, setDistrict] = useState(defaultDistrict);
  const [village, setVillage] = useState(defaultVillage);
  const [pincode, setPincode] = useState('522236');
  const [soilType, setSoilType] = useState('black_cotton');

  // Step 2
  const [cropName, setCropName] = useState('Paddy');
  const [cropVariety, setCropVariety] = useState('');
  const [growthStage, setGrowthStage] = useState('Flowering');

  // Step 3
  const [weather, setWeather] = useState('cyclone_rain');
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [onsetDate, setOnsetDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Step 4
  const [photos, setPhotos] = useState<string[]>([]);
  const [description, setDescription] = useState('');
  const [listening, setListening] = useState(false);

  // Step 5
  const [areaAcres, setAreaAcres] = useState(1.5);
  const [isSpreading, setIsSpreading] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);

  // Step 6 / Results
  const [scanning, setScanning] = useState(false);
  const [analysisStage, setAnalysisStage] = useState('');
  const [diagnoses, setDiagnoses] = useState<DiagnosisResult[] | null>(null);
  const [selectedTreatmentId, setSelectedTreatmentId] = useState('');
  const [selectedTreatmentName, setSelectedTreatmentName] = useState('');
  const [saving, setSaving] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  function toggleSymptom(id: string) {
    setSymptoms((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  }

  const [compressing, setCompressing] = useState(false);
  async function handleMultiPhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, 4 - photos.length);
    e.target.value = '';
    setCompressing(true);
    setStepError(null);
    try {
      for (const file of files) {
        const { src, warning } = await photo(file);
        if (warning) setStepError('Check the light and image size. Try a clearer close-up.');
        setPhotos((prev) => [...prev, src].slice(0, 4));
      }
    } catch {
      setStepError('Cannot read this photo');
    } finally {
      setCompressing(false);
    }
  }

  function removePhoto(index: number) {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  }

  function handleVoiceInput() {
    const SpeechRec =
      (
        window as unknown as {
          SpeechRecognition?: new () => unknown;
          webkitSpeechRecognition?: new () => unknown;
        }
      ).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setStepError('Voice recognition is not supported in this browser — please type symptoms below.');
      return;
    }

    const rec = new SpeechRec() as {
      lang: string;
      interimResults: boolean;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      abort: () => void;
      start: () => void;
    };
    recognition.current = rec;
    rec.lang = lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript || '';
      if (transcript) {
        setDescription((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => {
      setListening(false);
      setStepError(w('Voice input unavailable. Please type your observations.'));
    };
    rec.onend = () => setListening(false);
    try {
      rec.start();
    } catch {
      rec.onerror();
    }
  }

  function validateAndNext() {
    if (compressing) return;
    setStepError(null);
    if (step === 1) {
      if (!farmerName.trim() || !district.trim() || !village.trim() || !pincode.trim()) {
        setStepError('Please enter farmer name, village, district, and pin-code.');
        return;
      }
      if (isGuestEmergency && contactPhone.trim().length < 6) {
        setStepError('Please enter a phone number so you can track your emergency case.');
        return;
      }
    }
    if (step === 4 && symptoms.length === 0 && !description.trim() && !photos.length) {
      setStepError('Add a symptom, a photo or a description.');
      return;
    }
    if (step === 5 && !consentChecked) {
      setStepError('Please confirm consent to submit an emergency crop report.');
      return;
    }
    setStep((s) => Math.min(6, s + 1));
  }

  async function handleRunDiagnosis() {
    setStepError(null);
    setStatusMsg(null);
    setScanning(true);
    setAnalysisStage('Checking image & symptom inputs...');
    try {
      const fn = isGuestEmergency ? api.emergencyDiagnose : api.diagnose;
      setAnalysisStage('Evaluating crop conditions & local field outcomes...');
      const res = await fn({
        crop_name: cropName,
        district,
        weather_condition: weather,
        symptoms,
        description,
        photo_data: photos[0] || '',
        is_spreading: isSpreading,
        affected_area_acres: areaAcres,
      });
      setDiagnoses(res.diagnoses);
      setSelectedTreatmentId('');
      setSelectedTreatmentName('');
    } catch {
      setStepError('Analysis unavailable. Check your connection and try again.');
    } finally {
      setScanning(false);
      setAnalysisStage('');
    }
  }

  async function handleSubmitReport() {
    if (!consentChecked || saving) return;
    setSaving(true);
    setStepError(null);
    setStatusMsg(null);

    const payload = {
      farmer_name: farmerName.trim(),
      contact_phone: contactPhone.trim(),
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
      photo_data: photos[0] || '',
      photos,
      selected_treatment_id: selectedTreatmentId,
      selected_treatment_name: selectedTreatmentName,
      consent_given: consentChecked,
      request_id: requestId,
    };

    try {
      if (!navigator.onLine) throw new Error('Offline');
      if (isGuestEmergency) {
        const res = await api.emergencyReport(payload);
        setStoredToken(res.tracking_token);
        setStatusMsg(`Emergency report submitted! Tracking Case ID: ${res.crop_case.case_code}`);
        onGuestSubmitted?.(res.user, res.tracking_token, res.crop_case.case_code);
      } else {
        const res = await api.createCase(payload);
        setStatusMsg(`Report confirmed and saved! Case ID: ${res.crop_case.case_code}`);
        newRequest(crypto.randomUUID());
        setConsentChecked(false);
        setContactPhone('');
        setSymptoms([]);
        setSelectedTreatmentId('');
        setSelectedTreatmentName('');
        setFarmerName('');
        setDescription('');
        setPhotos([]);
        setDiagnoses(null);
        setStep(1);
        await onRefresh().catch(() => setStepError('Saved. Refresh to see updated records.'));
      }
    } catch (error) {
      if ((!navigator.onLine || error instanceof TypeError) && !isGuestEmergency) {
        try {
          enqueueOfflineItem('case', payload);
          newRequest(crypto.randomUUID());
          setStep(1);
          setConsentChecked(false);
          setPhotos([]);
          setFarmerName('');
          setContactPhone('');
          setDescription('');
          setSymptoms([]);
          setDiagnoses(null);
          onOfflineQueued();
          setStatusMsg('Draft saved in this tab. Stay signed in to sync when online.');
        } catch {
          setStepError('Draft could not be stored. Keep this form open and retry.');
        }
      } else {
        setStepError(
          error instanceof Error ? error.message : 'Submission unconfirmed. Check your connection.',
        );
      }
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

  const inputClass =
    'w-full min-h-[44px] rounded-xl border border-[#22c55e]/30 bg-[#031811] px-3.5 py-2 text-sm text-[#f8f6f0] focus:border-[#a3e635] focus:outline-none';

  return (
    <PageTransition>
      <div className="space-y-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#a3e635]">
            {w('Guided CropSOS Reporting')}
          </p>
          <h2 className="mt-1 text-2xl font-bold text-[#f8f6f0]">
            {isGuestEmergency ? w('Emergency Crop Report (No Account Needed)') : w('Report Crop Emergency')}
          </h2>
          <p className="mt-1 text-sm text-[#e7e0d0]/75">
            {w('Symptom matching is preliminary. Photos are for expert review.')}
          </p>
        </div>

        {statusMsg && (
          <div className="rounded-2xl border border-[#a3e635]/40 bg-[#062c1e] px-4 py-3 text-sm font-medium text-[#a3e635]">
            {statusMsg}
          </div>
        )}

        {/* 6-Step Progress Bar */}
        <div className="rounded-2xl border border-[#22c55e]/20 bg-[#062c1e]/75 p-5 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#a3e635]">{STEPS[step - 1]}</span>
              <span className="text-[#e7e0d0]/70">
                {w('Step')} {step} {w('of 6')}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#031811] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#22c55e] to-[#a3e635] transition-all duration-300"
                style={{ width: `${(step / 6) * 100}%` }}
              />
            </div>
            <div className="hidden sm:grid grid-cols-6 gap-2 pt-1 text-[11px]">
              {STEPS.map((label, idx) => (
                <button
                  type="button"
                  key={label}
                  onClick={() => {
                    if (idx + 1 <= step) {
                      setDiagnoses(null);
                      setSelectedTreatmentId('');
                      setStep(idx + 1);
                    }
                  }}
                  className={`text-left truncate cursor-pointer ${
                    idx + 1 === step
                      ? 'text-[#a3e635] font-bold'
                      : idx + 1 < step
                        ? 'text-[#22c55e]'
                        : 'text-[#e7e0d0]/40'
                  }`}
                >
                  {w(label)}
                </button>
              ))}
            </div>
          </div>

          {stepError && (
            <div className="rounded-xl border border-[#fb7185]/40 bg-[#fb7185]/15 px-3.5 py-2.5 text-xs text-[#fb7185]">
              {w(stepError)}
            </div>
          )}

          {/* STEP 1: Farmer & Farm */}
          {step === 1 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 animate-fade-up">
              <div>
                <label className="block text-xs text-[#e7e0d0]/80 mb-1">{w('Farmer Name *')}</label>
                <input
                  value={farmerName}
                  onChange={(e) => setFarmerName(e.target.value)}
                  placeholder={w('e.g. Subba Rao')}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-[#e7e0d0]/80 mb-1">
                  {w('Phone Number')} {isGuestEmergency ? '*' : '(optional)'}
                </label>
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder={w('10-digit mobile for case tracking')}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-[#e7e0d0]/80 mb-1">{w('Land / Soil Type *')}</label>
                <select value={soilType} onChange={(e) => setSoilType(e.target.value)} className={inputClass}>
                  <option value="black_cotton">{w('Black Cotton (Regur)')}</option>
                  <option value="alluvial">{w('Alluvial / River Delta')}</option>
                  <option value="red_loamy">{w('Red Loamy Soil')}</option>
                  <option value="coastal_saline">{w('Coastal Saline Land')}</option>
                  <option value="sandy_loam">{w('Sandy Loam')}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#e7e0d0]/80 mb-1">{w('District *')}</label>
                <input
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-[#e7e0d0]/80 mb-1">{w('Village *')}</label>
                <input value={village} onChange={(e) => setVillage(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs text-[#e7e0d0]/80 mb-1">{w('Pin-code *')}</label>
                <input value={pincode} onChange={(e) => setPincode(e.target.value)} className={inputClass} />
              </div>
            </div>
          )}

          {/* STEP 2: Crop, Variety & Growth Stage */}
          {step === 2 && (
            <div className="space-y-4 animate-fade-up">
              <div>
                <label className="block text-xs text-[#e7e0d0]/80 mb-2">{w('Tap Crop (పంట / फसल)')}</label>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                  {CROP_CARDS.map((c) => (
                    <button
                      type="button"
                      key={c.id}
                      onClick={() => setCropName(c.id)}
                      className={`flex min-h-[76px] flex-col items-center justify-center rounded-xl border p-3 text-xs font-medium transition cursor-pointer ${
                        cropName === c.id
                          ? 'border-[#a3e635] bg-[#22c55e]/20 text-white'
                          : 'border-[#22c55e]/20 bg-[#031811] text-[#e7e0d0]'
                      }`}
                    >
                      <span className="text-2xl mb-1">{c.emoji}</span>
                      <span>{w(c.id)}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-[#e7e0d0]/80 mb-1">
                    {w('Crop Variety (optional)')}
                  </label>
                  <input
                    value={cropVariety}
                    onChange={(e) => setCropVariety(e.target.value)}
                    placeholder="e.g. BPT-5204 / MTU-1010"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#e7e0d0]/80 mb-1">{w('Growth Stage')}</label>
                  <select
                    value={w(growthStage || '')}
                    onChange={(e) => setGrowthStage(e.target.value)}
                    className={inputClass}
                  >
                    {['Seedling', 'Vegetative', 'Flowering', 'Fruiting / Boll', 'Ready to Harvest'].map(
                      (s) => (
                        <option key={s} value={s}>
                          {w(s)}
                        </option>
                      ),
                    )}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Symptoms & Weather */}
          {step === 3 && (
            <div className="space-y-4 animate-fade-up">
              <div>
                <label className="block text-xs text-[#e7e0d0]/80 mb-2">
                  {w('Recent Weather Condition')}
                </label>
                <div className="flex flex-wrap gap-2">
                  {WEATHER_CARDS.map((weatherCard) => (
                    <button
                      type="button"
                      key={weatherCard.id}
                      onClick={() => setWeather(weatherCard.id)}
                      className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs transition cursor-pointer ${
                        weather === weatherCard.id
                          ? 'border-[#a3e635] bg-[#22c55e]/20 text-white'
                          : 'border-[#22c55e]/20 bg-[#031811] text-[#e7e0d0]'
                      }`}
                    >
                      <span>{weatherCard.emoji}</span>
                      <span>{w(weatherCard.label)}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#e7e0d0]/80 mb-2">{w('Observed Symptoms')}</label>
                <div className="flex flex-wrap gap-2">
                  {SYMPTOM_OPTIONS.map((sym) => (
                    <button
                      type="button"
                      key={sym.id}
                      onClick={() => toggleSymptom(sym.id)}
                      className={`min-h-[40px] rounded-xl border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                        symptoms.includes(sym.id)
                          ? 'border-[#a3e635] bg-[#22c55e]/20 text-white'
                          : 'border-[#22c55e]/20 bg-[#031811] text-[#e7e0d0]'
                      }`}
                    >
                      {w(sym.label || '')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="max-w-xs">
                <label className="block text-xs text-[#e7e0d0]/80 mb-1">
                  {w('When Did Symptoms Appear?')}
                </label>
                <input
                  type="date"
                  value={onsetDate}
                  onChange={(e) => setOnsetDate(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          )}

          {/* STEP 4: Multi-Photo Upload & Voice/Text */}
          {step === 4 && (
            <div className="space-y-4 animate-fade-up">
              <div>
                <label className="block text-xs text-[#e7e0d0]/80 mb-2">
                  {w('Crop Photographs (Up to 4 photos — optional on slow 2G/3G networks)')}
                </label>
                <label className="flex min-h-[56px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-[#22c55e]/45 bg-[#031811] px-4 py-3 text-xs text-[#e7e0d0]">
                  <Camera className="h-4 w-4 text-[#a3e635]" />
                  <span>
                    {photos.length >= 4
                      ? 'Maximum 4 photos attached'
                      : `${w('Capture Camera / Upload Photos')} (${photos.length}/4)`}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    capture="environment"
                    disabled={compressing || photos.length >= 4}
                    onChange={handleMultiPhotoUpload}
                    className="hidden"
                  />
                </label>

                {photos.length > 0 && (
                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {photos.map((src, idx) => (
                      <div
                        key={idx}
                        className="relative overflow-hidden rounded-xl border border-[#22c55e]/30"
                      >
                        <img src={src} alt={`Crop ${idx + 1}`} className="h-24 w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => removePhoto(idx)}
                          className="absolute top-1.5 right-1.5 rounded-full bg-[#031811]/90 p-1 text-[#fb7185] cursor-pointer"
                          aria-label="Remove photo"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs text-[#e7e0d0]/80 mb-1">
                  {w('Voice or Text Description')}
                </label>
                <div className="flex gap-2">
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={w('Speak in Telugu/Hindi/English or type what you observe...')}
                    className="flex-1 rounded-xl border border-[#22c55e]/30 bg-[#031811] px-3.5 py-2.5 text-sm text-[#f8f6f0]"
                  />
                  <button
                    type="button"
                    onClick={handleVoiceInput}
                    className={`min-w-[48px] rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                      listening
                        ? 'border-[#fb7185] bg-[#fb7185]/20 text-[#fb7185]'
                        : 'border-[#22c55e]/30 bg-[#031811] text-[#a3e635]'
                    }`}
                    title="Voice Reporting"
                  >
                    <Mic className="h-5 w-5 mx-auto" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: Area & Spread */}
          {step === 5 && (
            <div className="space-y-4 animate-fade-up">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-[#e7e0d0]/80 mb-1">{w('Affected Area (Acres)')}</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.1"
                    value={areaAcres}
                    onChange={(e) => setAreaAcres(Number(e.target.value))}
                    className={inputClass}
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex min-h-[44px] items-center gap-2.5 rounded-xl border border-[#22c55e]/30 bg-[#031811] px-4 py-2 text-sm text-[#f8f6f0] cursor-pointer w-full">
                    <input
                      type="checkbox"
                      checked={isSpreading}
                      onChange={(e) => setIsSpreading(e.target.checked)}
                    />
                    <span>{w('Symptoms are actively spreading to nearby plants')}</span>
                  </label>
                </div>
              </div>

              {
                <label className="flex items-start gap-2.5 rounded-xl border border-[#22c55e]/25 bg-[#031811]/70 p-3.5 text-xs text-[#e7e0d0] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentChecked}
                    onChange={(e) => setConsentChecked(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    {w(
                      'I consent to CropSOS Kavach storing this report and photographs for diagnosis, KVK expert review, and anonymised village outbreak alerts (personal contact info is never shown publicly).',
                    )}
                  </span>
                </label>
              }
            </div>
          )}

          {/* STEP 6: Review, Run Analysis & Submit */}
          {step === 6 && (
            <div className="space-y-4 animate-fade-up">
              <div className="rounded-xl border border-[#22c55e]/25 bg-[#031811]/80 p-4 text-xs grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <strong>{w('Farmer')}</strong> {farmerName} ({village}, {district} - {pincode})
                </div>
                <div>
                  <strong>{w('Crop')}</strong> {w(cropName || '')} {cropVariety ? `(${cropVariety})` : ''} •{' '}
                  {w(growthStage || '')}
                </div>
                <div>
                  <strong>{w('Land / Soil Type')}</strong> {soilType} • {weather.replace('_', ' ')}
                </div>
                <div>
                  <strong>{w('Affected Area (Acres)')}</strong> {areaAcres} ·{' '}
                  {w(isSpreading ? 'Spreading' : 'Contained')} • {photos.length} {w('Photo')}
                </div>
              </div>

              {photos[0] && (
                <ScanningImage
                  src={photos[0]}
                  alt="Crop photo for analysis"
                  scanning={scanning}
                  stageLabel={analysisStage || undefined}
                />
              )}

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void handleRunDiagnosis()}
                  disabled={scanning}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#a3e635]/50 bg-[#031811] px-4 py-2 text-sm font-semibold text-[#a3e635] hover:bg-[#22c55e]/15 cursor-pointer"
                >
                  <Stethoscope className="h-4 w-4" />
                  {scanning
                    ? w('Analyzing...')
                    : diagnoses
                      ? w('Re-Run Analysis')
                      : w('Run Preliminary Analysis')}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSubmitReport()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#22c55e] px-5 py-2 text-sm font-bold text-[#031811] hover:bg-[#a3e635] cursor-pointer"
                >
                  {saving ? w('Submitting...') : w('Submit Report & Get Case ID')}
                </button>
              </div>
            </div>
          )}

          {/* Wizard Navigation Buttons */}
          <div className="flex items-center justify-between pt-3 border-t border-[#22c55e]/15">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => {
                setStepError(null);
                setDiagnoses(null);
                setSelectedTreatmentId('');
                setStep((s) => Math.max(1, s - 1));
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#22c55e]/30 px-4 py-2 text-xs font-semibold text-[#e7e0d0] disabled:opacity-35 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              {w('Back')}
            </button>
            {step < 6 && (
              <button
                type="button"
                onClick={validateAndNext}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#22c55e] px-5 py-2 text-xs font-bold text-[#031811] hover:bg-[#a3e635] cursor-pointer"
              >
                {w('Continue')}
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Preliminary Diagnosis & Scientific Treatment Cards */}
        {diagnoses && diagnoses[0] && (
          <div className="rounded-2xl border border-[#a3e635]/40 bg-[#062c1e]/90 p-5 space-y-4 animate-fade-up">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#22c55e]/20 px-2.5 py-0.5 text-xs font-bold text-[#a3e635]">
                    {diagnoses[0].confidence_score}% {w('Symptom match')}
                  </span>
                  <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-semibold text-amber-300 uppercase">
                    {w('Severity')} · {w(diagnoses[0].severity)}
                  </span>
                </div>
                <h3 className="mt-1.5 text-lg font-bold text-[#f8f6f0]">{diagnoses[0].problem_name}</h3>
                <p className="mt-1 text-sm text-[#e7e0d0]">
                  {lang === 'en' ? diagnoses[0].summary : w('Preliminary assessment')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => speakText('review', lang)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#22c55e]/40 bg-[#031811] px-3 py-1.5 text-xs font-semibold text-[#a3e635] cursor-pointer"
              >
                <Volume2 className="h-4 w-4" />
                {w('Listen Advice')}
              </button>
            </div>

            <div className="rounded-xl border border-amber-500/30 bg-amber-950/25 p-3.5 text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                {w('Preliminary assessment')} ({diagnoses[0].uncertainty_level.replace('_', ' ')})
              </div>
              <p className="text-[#e7e0d0]">
                {lang === 'en'
                  ? diagnoses[0].uncertainty_note
                  : w('Ask a specialist to confirm the cause before treatment.')}
              </p>
              <p className="text-[#e7e0d0]/75">
                {lang === 'en'
                  ? diagnoses[0].image_quality_note
                  : w('Photos are reviewed by people. No image diagnosis is performed.')}
              </p>
              {diagnoses[0].alternative_possibilities.length > 0 && (
                <p className="text-[#e7e0d0]/80">
                  {w('Other possibilities')} {diagnoses[0].alternative_possibilities.join(' • ')}
                </p>
              )}
            </div>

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
                    className={`cursor-pointer rounded-xl border p-4 space-y-2 transition ${
                      selected
                        ? 'border-[#a3e635] bg-[#031811]'
                        : 'border-[#22c55e]/20 bg-[#031811]/60 hover:border-[#22c55e]/40'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#f8f6f0]">{tr.name}</span>
                        <span className="rounded bg-[#062c1e] px-2 py-0.5 text-[10px] uppercase text-[#a3e635]">
                          {tr.type}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded bg-[#22c55e]/15 px-2 py-0.5 text-[10px] text-[#22c55e]">
                          <ShieldCheck className="h-3 w-3" />
                          {w('Check with an expert')}
                        </span>
                      </div>
                      <span className="font-semibold text-xs text-amber-300">
                        ~₹{tr.cost_per_acre_inr}/acre
                      </span>
                    </div>

                    <div className="text-[11px] text-[#e7e0d0]/85 flex flex-wrap gap-3">
                      <span>
                        Recorded cases: <strong>{tr.local_sample_size + tr.missing_followups}</strong>
                      </span>
                      <span>
                        Successful: <strong>{tr.successful_outcomes}</strong>
                      </span>
                      <span>
                        Unsuccessful: <strong>{tr.unsuccessful_outcomes}</strong>
                      </span>
                      <span>
                        Pending follow-ups: <strong>{tr.missing_followups}</strong>
                      </span>
                      <span className="text-amber-300">
                        {tr.validation_status === 'insufficient_sample'
                          ? 'Validation: Insufficient sample (<5 resolved cases)'
                          : tr.local_success_rate !== null
                            ? `Field success: ${tr.local_success_rate}% (n=${tr.local_sample_size})`
                            : 'No local outcome sample yet'}
                      </span>
                    </div>

                    <p className="text-xs text-[#e7e0d0]">
                      {w(
                        'Check dosage, protective equipment and harvest interval on the approved product label with a local specialist.',
                      )}
                    </p>
                    <p className="text-[11px] text-[#fb7185]/90">{tr.ppe_guidance}</p>
                    <p className="text-[11px] text-[#e7e0d0]/60">
                      {w('Reference')} {tr.source}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Existing Case Records */}
        {!isGuestEmergency && (
          <div className="space-y-3">
            <h3 className="text-base font-semibold text-[#f8f6f0]">
              {w('Case Records & Outcome Tracking (')}
              {cases.length})
            </h3>
            {cases.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#22c55e]/25 p-8 text-center text-sm text-[#e7e0d0]/70">
                No crop reports recorded in this workspace yet. Complete the 6-step wizard above to submit a
                report.
              </div>
            ) : (
              cases.map((c) => {
                const localExperts = experts.filter(
                  (e) => e.available && e.district.toLowerCase() === c.district.toLowerCase(),
                );
                return (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-[#22c55e]/20 bg-[#062c1e]/60 p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        {c.photos[0] && (
                          <img
                            src={c.photos[0]}
                            alt={w(c.crop_name || '')}
                            className="h-14 w-14 rounded-xl object-cover border border-[#22c55e]/30"
                          />
                        )}
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            {c.is_demo === 1 && (
                              <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                                Demo Data
                              </span>
                            )}
                            <span className="rounded bg-[#031811] px-2 py-0.5 text-[11px] font-mono text-[#a3e635]">
                              {c.case_code}
                            </span>
                            <span className="text-sm font-semibold text-white">
                              {w(c.crop_name || '')} —{' '}
                              {c.expert_corrected_problem || c.predicted_problem_name}
                            </span>
                            <span className="text-xs text-[#e7e0d0]/70">
                              • {c.farmer_name} ({c.village}, {c.district})
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#e7e0d0]/80">
                            {w('Treatment:')}{' '}
                            <strong>{c.selected_treatment_name || 'Pending Expert Review'}</strong>
                          </p>
                        </div>
                      </div>

                      <span className="rounded-full bg-[#031811] px-2.5 py-0.5 text-xs font-semibold capitalize text-[#a3e635]">
                        {w(c.outcome_status || '')}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#22c55e]/15 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[#e7e0d0]/70">{w('Outcome:')}</span>
                        {(['recovered', 'partial', 'failed'] as const).map((st) => (
                          <button
                            key={w(st)}
                            onClick={() => handleLogOutcome(c.id, st)}
                            className={`min-h-[34px] rounded-lg border px-2.5 py-1 capitalize cursor-pointer ${
                              c.outcome_status === st
                                ? 'border-[#a3e635] bg-[#22c55e]/20 text-white'
                                : 'border-[#22c55e]/20 bg-[#031811] text-[#e7e0d0]'
                            }`}
                          >
                            {w(st)}
                          </button>
                        ))}
                      </div>

                      {localExperts.map((districtExpert) => (
                        <div key={districtExpert.id}>
                          <button
                            onClick={() => handleEscalate(c.id, districtExpert.id)}
                            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#22c55e]/30 bg-[#031811] px-3 py-1 text-[#a3e635] cursor-pointer"
                          >
                            {c.escalated_expert_id === districtExpert.id ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {w('Escalated')}
                              </>
                            ) : (
                              <>
                                <UserCheck className="h-3.5 w-3.5" />
                                {w('Escalate to')} {districtExpert.name}
                              </>
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </PageTransition>
  );
}
