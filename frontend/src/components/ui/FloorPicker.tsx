"use client";

import { useEffect, useRef, useState } from "react";
import { TOWER_IDS, TOWERS, apartmentsOn, type TowerId } from "@/lib/data";
import { useStore } from "@/lib/store";

export function FloorPicker() {
  const ready = useStore((s) => s.ready);
  const tower = useStore((s) => s.tower);
  const level = useStore((s) => s.level);
  const view = useStore((s) => s.view);
  const hover = useStore((s) => s.hoverLevel);
  const pickerOpen = useStore((s) => s.pickerOpen);
  const setPickerOpen = useStore((s) => s.setPickerOpen);
  const selectLevel = useStore((s) => s.selectLevel);
  const setHoverLevel = useStore((s) => s.setHoverLevel);

  const [listTower, setListTower] = useState<TowerId>(tower);
  useEffect(() => setListTower(tower), [tower]);

  // Mirror 3D hover onto the list so the two stay in sync.
  useEffect(() => {
    if (hover) setListTower(hover.tower);
  }, [hover]);

  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const key = hover ? `${hover.tower}-${hover.level}` : level !== null ? `${tower}-${level}` : null;
    if (!key) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-key="${key}"]`);
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [hover, level, tower]);

  const t = TOWERS[listTower];
  const levels = Array.from({ length: t.levels }, (_, i) => t.levels - i);

  return (
    <>
      <button
        className={`picker-toggle btn btn--gold${ready ? "" : " is-hidden"}`}
        onClick={() => setPickerOpen(!pickerOpen)}
        aria-expanded={pickerOpen}
        aria-controls="floor-picker"
      >
        {pickerOpen ? "Hide floors" : level !== null ? `Level ${level} · change floor` : "Choose a floor"}
      </button>

      <aside
        id="floor-picker"
        className={`picker glass${pickerOpen ? " is-open" : ""}${ready ? " is-ready" : ""}${view === "floor" ? " is-floor" : ""}`}
        aria-label="Floor picker"
      >
        <div className="picker__head">
          <p className="eyebrow">Select a residence level</p>
          <div className="picker__tabs" role="tablist" aria-label="Tower">
            {TOWER_IDS.map((id) => (
              <button
                key={id}
                role="tab"
                aria-selected={listTower === id}
                className={`picker__tab${listTower === id ? " is-active" : ""}`}
                onClick={() => setListTower(id)}
              >
                {TOWERS[id].name}
                <small>{TOWERS[id].levels} levels</small>
              </button>
            ))}
          </div>
          <p className="picker__desc">{t.description}</p>
        </div>

        <ol className="picker__list" ref={listRef}>
          {levels.map((lv) => {
            const apts = apartmentsOn(listTower, lv);
            const available = apts.filter((a) => a.status === "available").length;
            const selected = tower === listTower && level === lv;
            const hovered = hover?.tower === listTower && hover.level === lv;
            return (
              <li key={lv}>
                <button
                  data-key={`${listTower}-${lv}`}
                  className={`picker__row${selected ? " is-selected" : ""}${hovered ? " is-hovered" : ""}`}
                  onMouseEnter={() => setHoverLevel({ tower: listTower, level: lv })}
                  onMouseLeave={() => setHoverLevel(null)}
                  onFocus={() => setHoverLevel({ tower: listTower, level: lv })}
                  onBlur={() => setHoverLevel(null)}
                  onClick={() => {
                    selectLevel(listTower, lv);
                    if (window.matchMedia("(max-width: 900px)").matches && view !== "floor") setPickerOpen(false);
                  }}
                  aria-current={selected ? "true" : undefined}
                >
                  <span className="picker__level">
                    Level {lv}
                    {lv >= t.penthouseFrom && <em>Penthouse</em>}
                  </span>
                  <span className="picker__dots" aria-hidden>
                    {apts.map((a) => (
                      <i key={a.id} className={`dot dot--${a.status}`} />
                    ))}
                  </span>
                  <span className="picker__avail">{available === 0 ? "No availability" : `${available} available`}</span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="picker__legend" aria-hidden>
          <span>
            <i className="dot dot--available" /> Available
          </span>
          <span>
            <i className="dot dot--reserved" /> Reserved
          </span>
          <span>
            <i className="dot dot--sold" /> Sold
          </span>
        </div>
      </aside>
    </>
  );
}
