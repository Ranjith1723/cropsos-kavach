import { useState } from 'react';
import { api } from '../api';
import type { CropCase, DashboardData } from '../types';
import { useWords } from '../words';

type EventRow = { action: string; actor_role: string; created_at: string; details: string };
export function History({ id }: { id: number }) {
  const [events, setEvents] = useState<EventRow[]>();
  const [error, setError] = useState(false);
  const t = useWords();
  return (
    <details
      className="mt-3 text-sm"
      onToggle={async (e) => {
        if (e.currentTarget.open)
          try {
            setError(false);
            setEvents((await api.history(id)).events);
          } catch {
            setError(true);
          }
      }}
    >
      <summary className="cursor-pointer text-lime-200">{t('Case history')}</summary>
      {error
        ? t('Could not load records')
        : events?.length === 0
          ? t('No activity yet')
          : events?.map((v, i) => (
              <div key={i} className="my-2 border-l border-lime-500 pl-3">
                <small>
                  {v.created_at} UTC · {t(v.actor_role)}
                </small>
                <p>
                  {v.action.replaceAll('_', ' ')} · {v.details}
                </p>
              </div>
            ))}
    </details>
  );
}

export function Records({
  cases,
  data,
  open,
  updated,
  refresh,
}: {
  cases: CropCase[];
  data: DashboardData;
  open: (tab: 'kavach' | 'cropsos' | 'recovery' | 'experts' | 'expertPortal', id?: number) => void;
  updated: string;
  refresh: () => Promise<void>;
}) {
  const t = useWords();
  const [filters, set] = useState<Record<string, string>>({});
  const fields = [
    'crop_name',
    'village',
    'severity_level',
    'outcome_status',
    'expert_verified',
    'review_status',
  ] as const;
  const labels = [
    'All crops',
    'All villages',
    'All severities',
    'All outcomes',
    'Verification',
    'Consultations',
  ];
  const edit = (k: string, v: string) => set((old) => ({ ...old, [k]: v }));
  const rows = cases.filter(
    (c) =>
      fields.every((k) => !filters[k] || String(c[k]) === filters[k]) &&
      (!filters.date || c.created_at.slice(0, 10) >= filters.date) &&
      (!filters.search ||
        [
          c.case_code,
          c.crop_name,
          c.farmer_name,
          c.village,
          c.expert_corrected_problem,
          c.predicted_problem_name,
        ]
          .join(' ')
          .toLowerCase()
          .includes(filters.search.trim().toLowerCase())),
  );
  const crops = Array.from(new Set(rows.map((c) => c.crop_name)));
  const summary = data.summary;
  const jump = (f: Record<string, string>) => {
    set(f);
    document.getElementById('reports')?.scrollIntoView({ block: 'start' });
  };
  return (
    <div className="records">
      <div className="stats">
        {[
          [t('Crop reports'), cases.length, () => jump({})],
          [t('Awaiting review'), summary.needs_expert_review, () => jump({ expert_verified: '0' })],
          [t('Recovery pending'), summary.pending_followups, () => jump({ outcome_status: 'pending' })],
          [t('Urgent reminders'), summary.urgent_72h_claims, () => open('kavach')],
          [
            t('Village signals'),
            data.outbreaks.length,
            () => document.getElementById('signals')?.scrollIntoView(),
          ],
        ].map(([name, count, go]) => (
          <button key={String(name)} onClick={go as () => void}>
            <span>{String(name)} ↗</span>
            <b>{String(count)}</b>
          </button>
        ))}
      </div>
      <section id="reports">
        <div className="flex justify-between gap-3 items-center flex-wrap">
          <h2>
            {t('Field records')} · {rows.length}
          </h2>
          <button onClick={refresh}>
            {t('Updated')} {updated} ↻
          </button>
        </div>
        <div className="filters">
          <input
            type="search"
            placeholder={t('Search reports')}
            value={filters.search || ''}
            onChange={(e) => edit('search', e.target.value)}
          />
          {fields.map((k, i) => (
            <select
              aria-label={t(labels[i])}
              key={k}
              value={filters[k] || ''}
              onChange={(e) => edit(k, e.target.value)}
            >
              <option value="">{t(labels[i])}</option>
              {Array.from(new Set(cases.map((c) => String(c[k])))).map((v) => (
                <option key={v} value={v}>
                  {t(k === 'expert_verified' ? (v === '1' ? 'Reviewed' : 'Pending') : v)}
                </option>
              ))}
            </select>
          ))}
          <label>
            {t('Since')}{' '}
            <input type="date" value={filters.date || ''} onChange={(e) => edit('date', e.target.value)} />
          </label>
          <button onClick={() => set({})}>{t('Clear filters')}</button>
        </div>
        <div className="report-layout">
          <div>
            {rows.length === 0 && <p>{t('No matching reports')}</p>}
            {rows.map((c) => (
              <details key={c.id} className="case-row">
                <summary>
                  <strong>
                    {t(c.crop_name)} · {c.village}
                  </strong>{' '}
                  / {t(c.severity_level)}{' '}
                  <div>
                    {c.case_code} · {c.created_at.slice(0, 10)} · {t(c.outcome_status)}
                  </div>
                </summary>
                <p>
                  {c.expert_corrected_problem || c.predicted_problem_name} · {t(c.review_status || 'pending')}
                </p>
                <p>
                  {c.expert_notes} {c.next_visit}
                </p>
                <History id={c.id} />
                <button onClick={() => open('recovery', c.id)}>{t('View recovery')} →</button>
              </details>
            ))}
          </div>
          <div>
            <h3>{t('Crop distribution')}</h3>
            {crops.map((crop) => {
              const n = rows.filter((r) => r.crop_name === crop).length;
              return (
                <button className="crop-bar" key={crop} onClick={() => edit('crop_name', crop)}>
                  {t(crop)} · {n}
                  <i key={n / rows.length} style={{ width: (100 * n) / rows.length + '%' }} />
                </button>
              );
            })}
            <h3>{t('Recorded outcomes')}</h3>
            {(['recovered', 'partial', 'failed'] as const).map((v) => (
              <button key={v} className="mr-3" onClick={() => edit('outcome_status', v)}>
                {t(v)} · {rows.filter((r) => r.outcome_status === v).length}
              </button>
            ))}
          </div>
        </div>
      </section>
      <section id="signals">
        <h2>
          {t('Village signals')} · 14 {t('days')}
        </h2>
        {data.is_demo && (
          <div className="sample-map">
            <svg viewBox="0 0 800 180" preserveAspectRatio="none" aria-hidden="true">
              <path
                fill="#2d5235"
                d="M0 4L154 0 240 74 130 170 0 160ZM265 6H635L600 110 275 85Z M355 130L643 100 778 176H275Z"
              />
              <path stroke="#619e95" strokeWidth="15" fill="none" d="M-10 120Q150 62 355 103T820 45" />
              <path stroke="#d9ca87" strokeWidth="3" fill="none" d="M170 -2L291 123 522 42 720 181" />
            </svg>
            {['Tadikonda', 'Mangalagiri', 'Tenali'].map((v, i) => {
              const group = cases.filter((c) => c.village === v);
              return (
                <button
                  key={v}
                  style={{ left: [6, 39, 67][i] + '%', top: [15, 52, 7][i] + '%' }}
                  onClick={() => jump({ village: v })}
                >
                  <b />
                  {v} · {group.length}
                </button>
              );
            })}
          </div>
        )}
        {data.is_demo && <small>{t('Illustrative map · Sample villages only')}</small>}
        <p>{t('Similar reports are signals for review. They do not confirm an outbreak.')}</p>
        {data.outbreaks.length === 0 && <p>{t('No clusters in the available records')}</p>}
        {data.outbreaks.map((o, i) => (
          <button
            key={i}
            className="signal"
            onClick={() => jump({ crop_name: o.crop_name, village: o.village || '' })}
          >
            <i />
            {o.village} · {o.district} / {t(o.crop_name)} · {o.problem_name} · {o.verified_count}/
            {o.case_count} {t('Reviewed')} · {o.latest_case_date}
          </button>
        ))}
      </section>
      <section>
        <h2>{t('Treatment outcomes')}</h2>
        {data.treatment_leaderboard.map((v) => (
          <p key={v.treatment_id}>
            {v.treatment_name} · {v.successful_outcomes}/{v.sample_size} {t('recovered')} ·{' '}
            {v.missing_followups} {t('pending')} ·{' '}
            {v.success_rate == null ? t('Insufficient sample') : v.success_rate + '%'}
          </p>
        ))}
        {!data.treatment_leaderboard.length && <p>{t('No activity yet')}</p>}
      </section>
    </div>
  );
}
