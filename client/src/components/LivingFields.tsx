import type { ReactNode } from 'react';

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
      <circle cx="420" cy="110" r="5" fill="#a3e635" className="animate-pulse" />
      <circle cx="640" cy="95" r="4" fill="#22c55e" className="animate-pulse" />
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

/** Animated Plant Visual Metaphor for Recovery Timeline (not objective proof) */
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
        Visual Stage: {stage}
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

/** Consistent Page Transition Wrapper */
export function PageTransition({ children }: { children: ReactNode }) {
  return <div className="animate-fade-up">{children}</div>;
}
