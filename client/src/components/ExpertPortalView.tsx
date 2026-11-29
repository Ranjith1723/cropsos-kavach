import { useState } from 'react';
import { ShieldCheck, Filter, CheckCircle2, AlertTriangle } from 'lucide-react';
import { api } from '../api';
import type { CropCase, SeverityLevel } from '../types';

interface Props {
  cases: CropCase[];
  onRefresh: () => Promise<void>;
}

const severityBadge: Record<SeverityLevel, string> = {
  critical: 'bg-[#fb7185]/20 text-[#fb7185] border-[#fb7185]/40',
  high: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  moderate: 'bg-[#22c55e]/20 text-[#22c55e] border-[#22c55e]/40',
  low: 'bg-slate-700/40 text-slate-300 border-slate-700',
};

export function ExpertPortalView({ cases, onRefresh }: Props) {
  const [districtFilter, setDistrictFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [correctedProblem, setCorrectedProblem] = useState('');
  const [expertNotes, setExpertNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const districts = Array.from(new Set(cases.map((c) => c.district)));

  const filtered = cases.filter((c) => {
    if (districtFilter !== 'ALL' && c.district !== districtFilter) return false;
    if (severityFilter !== 'ALL' && c.severity_level !== severityFilter) return false;
    return true;
  });

  async function handleSubmitReview(e: React.FormEvent, caseId: number) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.expertReviewCase(caseId, correctedProblem.trim(), expertNotes.trim());
      setReviewingId(null);
      setCorrectedProblem('');
      setExpertNotes('');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#f8f6f0] flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#a3e635]" />
            Agricultural Expert Review Portal
          </h2>
          <p className="text-sm text-[#e7e0d0]/75">
            Verify AI-estimated diagnoses, correct misclassifications, and log audited KVK guidance
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Filter className="h-4 w-4 text-[#22c55e]" />
          <select
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            className="rounded-xl border border-[#22c55e]/30 bg-[#062c1e] px-3 py-1.5 text-[#f8f6f0]"
          >
            <option value="ALL">All Districts</option>
            {districts.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="rounded-xl border border-[#22c55e]/30 bg-[#062c1e] px-3 py-1.5 text-[#f8f6f0]"
          >
            <option value="ALL">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="moderate">Moderate</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((c) => (
          <div
            key={c.id}
            className="rounded-2xl border border-[#22c55e]/20 bg-[#062c1e]/70 p-4 space-y-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                {c.photo_data && (
                  <img
                    src={c.photo_data}
                    alt={c.crop_name}
                    className="h-16 w-16 rounded-xl object-cover border border-[#22c55e]/30"
                  />
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#031811] px-2 py-0.5 text-[11px] font-mono text-[#a3e635]">
                      {c.case_code}
                    </span>
                    <span className="text-sm font-bold text-[#f8f6f0]">
                      {c.crop_name} — {c.expert_corrected_problem || c.predicted_problem_name}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${severityBadge[c.severity_level || 'moderate']}`}
                    >
                      {c.severity_level || 'moderate'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#e7e0d0]/80">
                    {c.village}, {c.district} • Soil: {c.soil_type} • AI Confidence: {c.confidence_score}%
                  </p>
                  {c.severity_reason && (
                    <p className="mt-0.5 text-[11px] text-[#e7e0d0]/60">{c.severity_reason}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {c.expert_verified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#22c55e]/20 px-3 py-1 text-xs font-semibold text-[#a3e635]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Expert Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-300">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Needs Review
                  </span>
                )}
                <button
                  onClick={() => {
                    setReviewingId(reviewingId === c.id ? null : c.id);
                    setCorrectedProblem(c.expert_corrected_problem || c.predicted_problem_name);
                    setExpertNotes(c.expert_notes || '');
                  }}
                  className="rounded-xl border border-[#22c55e]/40 bg-[#031811] px-3 py-1.5 text-xs font-semibold text-[#a3e635] hover:bg-[#22c55e]/10 cursor-pointer"
                >
                  {reviewingId === c.id ? 'Cancel' : 'Review / Correct'}
                </button>
              </div>
            </div>

            {c.expert_notes && (
              <div className="rounded-xl border border-[#22c55e]/25 bg-[#031811]/70 p-3 text-xs text-[#e7e0d0]">
                <strong className="text-[#a3e635]">Expert Guidance:</strong> {c.expert_notes}
              </div>
            )}

            {reviewingId === c.id && (
              <form
                onSubmit={(e) => handleSubmitReview(e, c.id)}
                className="rounded-xl border border-[#a3e635]/30 bg-[#031811] p-4 space-y-3"
              >
                <div>
                  <label className="block text-xs text-[#e7e0d0]/80 mb-1">
                    Confirmed / Corrected Diagnosis
                  </label>
                  <input
                    required
                    value={correctedProblem}
                    onChange={(e) => setCorrectedProblem(e.target.value)}
                    className="w-full rounded-xl border border-[#22c55e]/30 bg-[#062c1e] px-3 py-2 text-sm text-[#f8f6f0]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#e7e0d0]/80 mb-1">
                    Verified Agronomic Recommendation &amp; Precautions
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={expertNotes}
                    onChange={(e) => setExpertNotes(e.target.value)}
                    placeholder="Confirm dosage, PHI days, or drainage action..."
                    className="w-full rounded-xl border border-[#22c55e]/30 bg-[#062c1e] px-3 py-2 text-sm text-[#f8f6f0]"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-[#22c55e] px-4 py-2 text-xs font-bold text-[#031811] hover:bg-[#a3e635] cursor-pointer"
                  >
                    {saving ? 'Saving Audit...' : 'Verify & Log Decision'}
                  </button>
                </div>
              </form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
