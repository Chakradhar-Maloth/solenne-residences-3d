"use client";

import { PROJECT, TOTAL_RESIDENCES, TOWERS } from "@/lib/data";
import { useStore } from "@/lib/store";

export function HeroIntro() {
  const view = useStore((s) => s.view);
  const level = useStore((s) => s.level);
  const ready = useStore((s) => s.ready);
  const selectLevel = useStore((s) => s.selectLevel);
  const setPickerOpen = useStore((s) => s.setPickerOpen);
  const setTourOpen = useStore((s) => s.setTourOpen);
  const pickerOpen = useStore((s) => s.pickerOpen);

  const visible = ready && view === "building" && level === null && !pickerOpen;

  return (
    <section className={`hero${visible ? " is-visible" : ""}`} aria-hidden={!visible}>
      <p className="hero__eyebrow">
        {PROJECT.location} · Completion {PROJECT.completion}
      </p>
      <h1 className="hero__title">
        {PROJECT.name}
        <span>Residences</span>
      </h1>
      <p className="hero__tagline">{PROJECT.tagline}</p>
      <div className="hero__actions">
        <button
          className="btn btn--gold"
          tabIndex={visible ? 0 : -1}
          onClick={() => {
            selectLevel("sol", 12);
            setPickerOpen(true);
          }}
        >
          Explore residences
        </button>
        <button className="btn btn--ghost" tabIndex={visible ? 0 : -1} onClick={() => setTourOpen(true)}>
          360° show apartment
        </button>
      </div>
      <p className="hero__hint">
        <span className="hero__hint-icon" aria-hidden>
          ⟲
        </span>
        Drag to orbit · scroll to zoom · hover a tower and click a floor
      </p>
      <dl className="hero__facts">
        <div>
          <dt>Towers</dt>
          <dd>{Object.keys(TOWERS).length}</dd>
        </div>
        <div>
          <dt>Residences</dt>
          <dd>{TOTAL_RESIDENCES}</dd>
        </div>
        <div>
          <dt>Top level</dt>
          <dd>{TOWERS.sol.levels}</dd>
        </div>
      </dl>
    </section>
  );
}
