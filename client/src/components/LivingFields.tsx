import { useState, type ReactNode } from 'react';
import { ScanLine, MapPin, ShieldAlert, Stethoscope } from 'lucide-react';

/** SVG Stroke-Drawing Agricultural Field Boundary Animation (respects reduced motion) */
export function FieldBoundaryAnimation({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 800 220"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <path
        d="M20 180 C 160 120, 280 190, 420 110 C 560 30, 680 120, 780 60"
        stroke="url(#lf-lime)"
        strokeWidth="2"
        strokeDasharray="1000"
        className="animate-draw-stroke opacity-60"
      />
      <path
        d="M40 200 C 200 150, 340 210, 500 140 C 640 80, 720 150, 790 105"
        stroke="#22c55e"
        strokeWidth="1.2"
        strokeDasharray="1000"
        className="animate-draw-stroke-slow opacity-40"
      />
      <defs>
        <linearGradient id="lf-lime" x1="0" y1="0" x2="800" y2="0" gradientUnits="userSpaceOnUse">
          <stop stopColor="#22c55e" stopOpacity="0.2" />
          <stop offset="0.5" stopColor="#a3e635" stopOpacity="0.9" />
          <stop offset="1" stopColor="#22c55e" stopOpacity="0.2" />
        </linearGradient>
      </defs>
    </svg>
  );
}

const SAMPLE_ZONES = [
  {
    id: 'zone-a',
    x: '24%',
    y: '48%',
    title: 'Plot A — Paddy (Flowering)',
    detail: 'Illustrative example: Leaf tip yellowing flagged for symptom + soil review.',
    badge: 'CropSOS Triage',
    icon: Stethoscope,
  },
  {
    id: 'zone-b',
    x: '56%',
    y: '34%',
    title: 'Plot B — Drainage Corridor',
    detail: 'Illustrative example: Black Cotton soil trench alert before heavy rain.',
    badge: 'Land & Storm Guide',
    icon: MapPin,
  },
  {
    id: 'zone-c',
    x: '78%',
    y: '62%',
    title: 'Plot C — Storm-Affected Sector',
    detail: 'Illustrative example: 72-hour PMFBY calamity documentation workflow.',
    badge: 'KisanKavach 72h',
    icon: ShieldAlert,
  },
];

/** Signature Living Fields Interactive Scanner Visual (Clearly Marked Illustrative Preview) */
export function LivingFieldScanner({
  onSelectFeature,
}: {
  onSelectFeature?: (featureId: string) => void;
}) {
  const [activeZone, setActiveZone] = useState(SAMPLE_ZONES[0]);

  return (
    <div className="relative overflow-hidden rounded-3xl border border-[#22c55e]/30 bg-[#062c1e] shadow-2xl">
      <div className="relative h-64 sm:h-72 w-full overflow-hidden">
        <img
          src="/images/hero-farm.jpg"
          alt="Aerial Indian agricultural fields"
          className="h-full w-full object-cover opacity-55 transition-transform duration-700 hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#031811] via-[#031811]/35 to-transparent" />
        <FieldBoundaryAnimation className="absolute inset-0 h-full w-full" />

        {/* Horizontal Agricultural Scanning Pulse */}
        <div className="pointer-events-none absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-[#a3e635]/20 to-transparent animate-horizontal-scan" />

        {/* Top Label */}
        <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#a3e635]/40 bg-[#031811]/90 px-3 py-1 text-[11px] font-semibold text-[#a3e635]">
            <ScanLine className="h-3.5 w-3.5" />
            Living Fields Scanner • Illustrative Preview
          </span>
          <span className="rounded-full bg-[#031811]/85 px-2.5 py-1 text-[10px] text-[#e7e0d0]/80">
            Tap markers to inspect workflow
          </span>
        </div>

        {/* Interactive Zone Markers */}
        {SAMPLE_ZONES.map((zone) => {
          const isSelected = activeZone.id === zone.id;
          const Icon = zone.icon;
          return (
            <button
              key={zone.id}
              type="button"
              onClick={() => {
                setActiveZone(zone);
                onSelectFeature?.(zone.id);
              }}
              style={{ left: zone.x, top: zone.y }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                isSelected
                  ? 'border-[#a3e635] bg-[#22c55e] text-[#031811] scale-105 shadow-lg'
                  : 'border-[#22c55e]/50 bg-[#031811]/90 text-[#f8f6f0] hover:border-[#a3e635]'
              }`}
            >
              <Icon className="h-3 w-3" />
              <span className="hidden sm:inline">{zone.badge}</span>
            </button>
          );
        })}
      </div>

      {/* Active Marker Caption Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#22c55e]/20 bg-[#031811]/90 px-5 py-3.5">
        <div>
          <p className="text-xs font-bold text-[#a3e635]">{activeZone.title}</p>
          <p className="text-xs text-[#e7e0d0]/85">{activeZone.detail}</p>
        </div>
        <span className="text-[10px] uppercase tracking-wider text-[#e7e0d0]/55">
          Sample Visualization Only
        </span>
      </div>
    </div>
  );
}

/** Agricultural Scanning Overlay over Uploaded Crop Photo */
export function ScanningImage({
  src,
  alt,
  scanning,
  stageLabel,
}: {
  src: string;
  alt: string;
  scanning: boolean;
  stageLabel?: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#22c55e]/30 bg-[#031811]">
      <img src={src} alt={alt} className="h-52 w-full object-cover" />
      {scanning && (
        <>
          <div
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(163,230,53,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(163,230,53,0.18) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          />
          <div className="pointer-events-none absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#a3e635] to-transparent shadow-[0_0_16px_#a3e635] animate-scan-line" />
          {stageLabel && (
            <div className="absolute bottom-3 left-3 rounded-full bg-[#031811]/90 px-3 py-1 text-xs font-semibold text-[#a3e635] border border-[#a3e635]/40">
              {stageLabel}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** Animated Plant Visual Metaphor for Recovery Timeline */
export function RecoveryPlant({ stage }: { stage: 'initial' | 'treated' | 'improving' | 'recovered' }) {
  const leafColor =
    stage === 'recovered'
      ? '#a3e635'
      : stage === 'improving'
        ? '#22c55e'
        : stage === 'treated'
          ? '#eab308'
          : '#fb7185';
  const scale =
    stage === 'recovered' ? 1.08 : stage === 'improving' ? 1 : stage === 'treated' ? 0.92 : 0.85;

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#22c55e]/20 bg-[#062c1e]/60 p-4">
      <svg
        width="76"
        height="76"
        viewBox="0 0 80 80"
        fill="none"
        style={{ transform: `scale(${scale})`, transition: 'transform 400ms ease' }}
        aria-label={`Visual recovery stage: ${stage}`}
      >
        <path d="M40 70 V30" stroke="#22c55e" strokeWidth="3" strokeLinecap="round" />
        <path
          d="M40 48 C26 46, 18 36, 22 26 C32 28, 38 38, 40 48 Z"
          fill={leafColor}
          fillOpacity="0.85"
        />
        <path
          d="M40 40 C54 38, 62 28, 58 18 C48 20, 42 30, 40 40 Z"
          fill={leafColor}
        />
        <ellipse cx="40" cy="70" rx="18" ry="4" fill="#22c55e" fillOpacity="0.25" />
      </svg>
      <span className="mt-1 text-[11px] font-medium text-[#e7e0d0] capitalize">
        Illustrative Stage: {stage}
      </span>
    </div>
  );
}

/** Outbreak Cluster Pulse Marker */
export function OutbreakPulse({ severity }: { severity: 'critical' | 'warning' }) {
  return (
    <span className="relative flex h-3 w-3 shrink-0">
      <span
        className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${
          severity === 'critical' ? 'bg-[#fb7185]' : 'bg-amber-400'
        }`}
      />
      <span
        className={`relative inline-flex h-3 w-3 rounded-full ${
          severity === 'critical' ? 'bg-[#fb7185]' : 'bg-amber-400'
        }`}
      />
    </span>
  );
}

export function PageTransition({ children }: { children: ReactNode }) {
  return <div className="animate-fade-up">{children}</div>;
}
