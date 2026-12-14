import { useEffect, useLayoutEffect } from 'react';
import { dismissSolarIntroBootOverlay, markIntroBootSkipped } from '../utils/solarIntroBoot';

interface SolarIntroPendingProps {
  isLight: boolean;
  destinationLabel?: string | null;
  onSkip: () => void;
}

/** Shown while the WebGL intro chunk is still loading, so intro=1 is never a blank screen. */
export function SolarIntroPending({ isLight, destinationLabel, onSkip }: SolarIntroPendingProps) {
  const title = destinationLabel ? `Heading to ${destinationLabel}` : 'Our Solar System';

  useLayoutEffect(() => {
    dismissSolarIntroBootOverlay();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        markIntroBootSkipped();
        onSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onSkip]);

  return (
    <div
      data-testid="solar-intro-pending"
      className={`fixed inset-0 z-[14] overflow-hidden ${isLight ? 'bg-[#D4E6F8] text-slate-900' : 'bg-[#07111f] text-white'}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(56,189,248,0.28),transparent_56%),radial-gradient(circle_at_72%_28%,rgba(14,165,233,0.16),transparent_44%)]"
      />
      <div className="absolute bottom-[max(1.35rem,env(safe-area-inset-bottom))] left-[max(1.25rem,env(safe-area-inset-left))] z-[31]">
        <p className={`font-mono text-[10px] font-semibold tracking-[0.22em] uppercase ${isLight ? 'text-sky-800' : 'text-cyan-300'}`}>
          SOLAR SYSTEM
        </p>
        <p className="font-display text-sm font-semibold sm:text-base">{title}</p>
        <p className={`mt-0.5 text-[11px] ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
          Loading the flight…
        </p>
        <div className={`mt-1.5 h-[2px] w-40 overflow-hidden rounded-full ${isLight ? 'bg-slate-900/12' : 'bg-white/15'}`}>
          <div className={`h-full w-2/5 animate-pulse ${isLight ? 'bg-sky-600' : 'bg-cyan-300'}`} />
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          markIntroBootSkipped();
          onSkip();
        }}
        data-testid="skip-solar-intro-pending"
        className={`fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-[max(1.25rem,env(safe-area-inset-right))] z-[32] min-h-[40px] rounded-full border px-4 text-xs font-medium ${
          isLight ? 'border-slate-900/15 bg-white text-slate-800' : 'border-white/20 bg-[#0D1628] text-white'
        }`}
      >
        Skip Intro
      </button>
    </div>
  );
}

