"use client";

import { LIGHTING_MODES, type LightingMode } from "@/lib/data";
import { useStore } from "@/lib/store";

const ICONS: Record<LightingMode, React.ReactNode> = {
  day: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  ),
  sunset: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="M17 18a5 5 0 0 0-10 0M2 18h20M5 22h14M12 9V3M4.2 10.2l1.4 1.4M18.4 11.6l1.4-1.4M9 6l3-3 3 3" />
    </svg>
  ),
  night: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  ),
};

const LABELS: Record<LightingMode, string> = { day: "Day", sunset: "Sunset", night: "Night" };

export function LightingSwitch() {
  const mode = useStore((s) => s.lighting);
  const setLighting = useStore((s) => s.setLighting);
  return (
    <div className="lighting-switch glass" role="radiogroup" aria-label="Lighting">
      {LIGHTING_MODES.map((m) => (
        <button
          key={m}
          role="radio"
          aria-checked={mode === m}
          className={`lighting-switch__btn${mode === m ? " is-active" : ""}`}
          onClick={() => setLighting(m)}
        >
          {ICONS[m]}
          <span>{LABELS[m]}</span>
        </button>
      ))}
    </div>
  );
}
