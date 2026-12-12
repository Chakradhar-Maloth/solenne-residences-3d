"use client";

import { useEffect } from "react";
import { TOWERS, levelSummary } from "@/lib/data";
import { useStore } from "@/lib/store";

/** Toolbar shown while looking at a single floor. */
export function FloorHUD() {
  const view = useStore((s) => s.view);
  const tower = useStore((s) => s.tower);
  const level = useStore((s) => s.level);
  const exitFloor = useStore((s) => s.exitFloor);
  const stepLevel = useStore((s) => s.stepLevel);

  const active = view === "floor" && level !== null;

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      const s = useStore.getState();
      if (s.planUnit || s.tourOpen || s.booking.open || s.panel) return;
      if (e.key === "Escape") {
        if (s.pinnedUnit) s.pinUnit(null);
        else exitFloor();
      }
      if (e.key === "ArrowUp" || e.key === "PageUp") stepLevel(1);
      if (e.key === "ArrowDown" || e.key === "PageDown") stepLevel(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, exitFloor, stepLevel]);

  if (!active) return null;
  const summary = levelSummary(tower, level);
  const t = TOWERS[tower];

  return (
    <div className="floor-hud glass" role="region" aria-label="Floor view">
      <button className="btn btn--ghost btn--sm floor-hud__back" onClick={exitFloor}>
        ← Building
      </button>
      <div className="floor-hud__title">
        <span className="eyebrow">{t.name}</span>
        <strong>Level {level}</strong>
        <span className="floor-hud__meta">
          {summary.available} of {summary.total} available{summary.penthouse ? " · Sky penthouses" : ""}
        </span>
      </div>
      <div className="floor-hud__stepper" role="group" aria-label="Change level">
        <button className="icon-btn" onClick={() => stepLevel(1)} disabled={level >= t.levels} aria-label="Level up">
          ▲
        </button>
        <button className="icon-btn" onClick={() => stepLevel(-1)} disabled={level <= 1} aria-label="Level down">
          ▼
        </button>
      </div>
      <p className="floor-hud__hint">Hover or tap an apartment for details</p>
    </div>
  );
}
