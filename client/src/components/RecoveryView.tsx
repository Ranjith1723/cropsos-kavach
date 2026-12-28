import { photo } from '../photo';
import { useWords } from '../words';
import { useEffect, useState } from 'react';
import { CalendarClock, Camera, PlusCircle } from 'lucide-react';
import { api } from '../api';
import { RecoveryPlant } from './LivingFields';
import type { CaseFollowup, CropCase } from '../types';

interface Props {
  initialId?: number;
  cases: CropCase[];
  onRefresh: () => Promise<void>;
}

export function RecoveryView({ cases, onRefresh, initialId }: Props) {
  const w = useWords();
  const [selectedCaseId, setSelectedCaseId] = useState<number>(initialId ?? cases[0]?.id ?? 0);
  const [followups, setFollowups] = useState<CaseFollowup[]>([]);
  const [day, setDay] = useState<number>(3);
  const [status, setStatus] = useState<'improved' | 'same' | 'worsened' | 'recovered'>('improved');
  const [observations, setObservations] = useState('');
  const [treatment, setTreatment] = useState('');
  const [photoData, setPhotoData] = useState('');

  const activeCase = cases.find((c) => c.id === selectedCaseId) ?? cases[0];

  useEffect(() => {
    setFollowups([]);
    setObservations('');
    setTreatment('');
    setPhotoData('');
    if (!activeCase) return;
    let current = true;
    api
      .getFollowups(activeCase.id)
      .then((res) => {
        if (current) setFollowups(res.followups);
      })
      .catch(() => {
        if (current) setFollowups([]);
      });
    return () => {
      current = false;
    };
  }, [activeCase?.id]);

  function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    photo(file)
      .then((img) => setPhotoData(img.src))
      .catch(() => alert(w('Cannot read this photo')));
  }

  async function handleAddFollowup(e: React.FormEvent) {
    e.preventDefault();
    if (!activeCase) return;
    try {
      await api.addFollowup(activeCase.id, {
        followup_day: day,
        condition_status: status,
        observations: observations.trim(),
        treatment,
        photo_data: photoData,
      });
      setObservations('');
      setTreatment('');
      setPhotoData('');
      const res = await api.getFollowups(activeCase.id);
      setFollowups(res.followups);
      await onRefresh();
    } catch {
      alert(w('Check your connection and retry'));
    }
  }

  const plantStage: 'initial' | 'treated' | 'improving' | 'recovered' =
    activeCase?.outcome_status === 'recovered' || followups.some((f) => f.condition_status === 'recovered')
      ? 'recovered'
      : followups.some((f) => f.condition_status === 'improved')
        ? 'improving'
        : followups.length > 0
          ? 'treated'
          : 'initial';

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#f8f6f0] flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-[#a3e635]" />
            {w('Crop Recovery Centre (Day 3 / Day 7 / Day 14)')}
          </h2>
          <p className="text-sm text-[#e7e0d0]/75">
            {w('Track follow-up observations, compare field photos, and record real treatment outcomes')}
          </p>
        </div>

        <select
          value={activeCase?.id || ''}
          onChange={(e) => setSelectedCaseId(Number(e.target.value))}
          aria-label="Select case"
          className="min-w-0 max-w-full rounded-xl border border-[#22c55e]/30 bg-[#062c1e] px-3 py-2 text-sm text-[#f8f6f0]"
        >
          {cases.map((c) => (
            <option key={c.id} value={c.id}>
              {c.case_code} — {c.farmer_name} ({w(c.crop_name || '')}: {c.predicted_problem_name})
            </option>
          ))}
        </select>
      </div>

      {activeCase && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="space-y-4">
            <RecoveryPlant stage={plantStage} />
            <div className="rounded-2xl border border-[#22c55e]/20 bg-[#062c1e]/70 p-4 text-xs space-y-1.5">
              <p className="text-[#a3e635] font-semibold">{w('Timeline Summary')}</p>
              <p>
                {w('Case:')} {activeCase.case_code}
              </p>
              <p>
                {w('Treatment:')} {activeCase.selected_treatment_name}
              </p>
              <p>
                {w('Current Outcome:')}{' '}
                <strong className="capitalize">{w(activeCase.outcome_status || '')}</strong>
              </p>
              <p className="text-[11px] text-[#e7e0d0]/60 pt-1">
                {w('The plant illustrates recorded observations only.')}
              </p>
            </div>

            {/* Before vs Follow-Up Photo Comparison */}
            <div className="rounded-2xl border border-[#22c55e]/20 bg-[#062c1e]/70 p-4 space-y-2.5">
              <p className="text-xs font-semibold text-[#f8f6f0]">
                {w('Before / Follow-Up Photo Comparison')}
              </p>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-xl border border-[#22c55e]/20 bg-[#031811] p-2 text-center">
                  {activeCase.photos[0] ? (
                    <img
                      src={activeCase.photos[0]}
                      alt="Initial reported crop"
                      className="h-24 w-full rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-24 items-center justify-center text-[#e7e0d0]/50">
                      {w('No initial photo')}
                    </div>
                  )}
                  <span className="mt-1 block text-[#e7e0d0]/75">{w('Day 0 (Reported)')}</span>
                </div>
                <div className="rounded-xl border border-[#22c55e]/20 bg-[#031811] p-2 text-center">
                  {(() => {
                    const latestPhoto = [...followups]
                      .reverse()
                      .find((f) => Boolean(f.photo_data))?.photo_data;
                    return latestPhoto ? (
                      <img
                        src={latestPhoto}
                        alt="Latest follow-up crop"
                        className="h-24 w-full rounded-lg object-cover"
                      />
                    ) : (
                      <div className="flex h-24 items-center justify-center text-[#e7e0d0]/50">
                        {w('No follow-up photo')}
                      </div>
                    );
                  })()}
                  <span className="mt-1 block text-[#a3e635]">{w('Latest Follow-Up')}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <form
              onSubmit={handleAddFollowup}
              className="rounded-2xl border border-[#22c55e]/25 bg-[#062c1e]/70 p-4 space-y-3"
            >
              <h3 className="text-sm font-semibold text-[#f8f6f0] flex items-center gap-2">
                <PlusCircle className="h-4 w-4 text-[#a3e635]" />
                {w('Log Follow-Up Check')}
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <select
                  value={day}
                  onChange={(e) => setDay(Number(e.target.value))}
                  className="rounded-xl border border-[#22c55e]/30 bg-[#031811] px-3 py-2 text-sm text-[#f8f6f0]"
                >
                  <option value={3}>{w('Day 3 Follow-Up')}</option>
                  <option value={7}>{w('Day 7 Follow-Up')}</option>
                  <option value={14}>{w('Day 14 Follow-Up')}</option>
                </select>
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as 'improved' | 'same' | 'worsened' | 'recovered')
                  }
                  className="rounded-xl border border-[#22c55e]/30 bg-[#031811] px-3 py-2 text-sm text-[#f8f6f0]"
                >
                  <option value="improved">{w('Visible Improvement')}</option>
                  <option value="same">{w('No Change Yet')}</option>
                  <option value="worsened">{w('Worsened / Spreading')}</option>
                  <option value="recovered">{w('Fully Recovered')}</option>
                </select>
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[#22c55e]/40 bg-[#031811] px-3 py-2 text-xs text-[#e7e0d0]">
                  <Camera className="h-4 w-4 text-[#a3e635]" />
                  <span>{photoData ? 'Follow-up Photo ✓' : w('Add Photo')}</span>
                  <input type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
                </label>
              </div>
              <input
                className="rounded-xl bg-emerald-950 w-full p-3"
                placeholder={w('Treatment applied')}
                value={treatment}
                maxLength={300}
                onChange={(e) => setTreatment(e.target.value)}
              />
              <input
                required
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                placeholder={w('Describe new leaf growth, lesion drying, or remaining symptoms...')}
                className="w-full rounded-xl border border-[#22c55e]/30 bg-[#031811] px-3 py-2 text-sm text-[#f8f6f0]"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="rounded-xl bg-[#22c55e] px-4 py-2 text-xs font-bold text-[#031811] hover:bg-[#a3e635] cursor-pointer"
                >
                  {w('Save Follow-Up')}
                </button>
              </div>
            </form>

            <div className="space-y-2.5">
              {followups.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#22c55e]/20 p-6 text-center text-xs text-[#e7e0d0]/70">
                  {w('No activity yet')}
                </div>
              ) : (
                followups.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-[#22c55e]/20 bg-[#062c1e]/60 p-3.5"
                  >
                    <div className="flex items-start gap-3">
                      {f.photo_data && (
                        <img
                          src={f.photo_data}
                          alt={`Day ${f.followup_day}`}
                          className="h-12 w-12 rounded-lg object-cover border border-[#22c55e]/30"
                        />
                      )}
                      <div>
                        <span className="text-xs font-bold text-[#a3e635]">
                          {w('Day')} {f.followup_day} • {f.condition_status.toUpperCase()}
                        </span>
                        <p className="mt-0.5 text-xs text-[#f8f6f0]">
                          {f.observations} · {w(f.recorded_by || '')} · {f.treatment}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] text-[#e7e0d0]/60">{f.created_at.slice(0, 10)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
