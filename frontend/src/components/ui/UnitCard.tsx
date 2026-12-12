"use client";

import { useEffect, useRef } from "react";
import { STATUS_LABEL, TOWERS, findApartment, formatPrice, type Apartment } from "@/lib/data";
import { bookingContextFor, useStore } from "@/lib/store";

function Stats({ apt }: { apt: Apartment }) {
  return (
    <dl className="stats">
      <div>
        <dt>Area</dt>
        <dd>
          {apt.internalArea} m²<small> + {apt.externalArea} m² outdoor</small>
        </dd>
      </div>
      <div>
        <dt>Bedrooms</dt>
        <dd>{apt.type.beds}</dd>
      </div>
      <div>
        <dt>Bathrooms</dt>
        <dd>{apt.type.baths}</dd>
      </div>
      <div>
        <dt>Balconies</dt>
        <dd>{apt.type.balconies}</dd>
      </div>
    </dl>
  );
}

export function StatusBadge({ status }: { status: Apartment["status"] }) {
  return <span className={`badge badge--${status}`}>{STATUS_LABEL[status]}</span>;
}

/**
 * Hover shows a card that follows the pointer; a click or tap pins it so its
 * buttons can be used (a bottom sheet on small screens).
 */
export function UnitCard() {
  const view = useStore((s) => s.view);
  const hoverUnit = useStore((s) => s.hoverUnit);
  const pinnedUnit = useStore((s) => s.pinnedUnit);
  const pinUnit = useStore((s) => s.pinUnit);
  const openPlan = useStore((s) => s.openPlan);
  const openBooking = useStore((s) => s.openBooking);
  const planOpen = useStore((s) => s.planUnit !== null);

  const pointer = useRef({ x: 0, y: 0 });
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current = { x: e.clientX, y: e.clientY };
      const el = cardRef.current;
      if (!el || el.dataset.mode !== "follow") return;
      place(el, e.clientX, e.clientY);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  const id = pinnedUnit ?? hoverUnit;
  const apt = id ? findApartment(id) : undefined;
  const mode = pinnedUnit ? "pinned" : "follow";

  useEffect(() => {
    const el = cardRef.current;
    if (el && mode === "follow") place(el, pointer.current.x, pointer.current.y);
    else if (el) el.style.transform = "";
  }, [id, mode]);

  if (view !== "floor" || !apt || planOpen) return null;

  return (
    <div
      ref={cardRef}
      data-mode={mode}
      className={`unit-card glass unit-card--${mode}`}
      role={mode === "pinned" ? "dialog" : "tooltip"}
      aria-label={`Residence ${apt.id}`}
    >
      <div className="unit-card__head">
        <div>
          <span className="eyebrow">
            Residence {apt.id} · {TOWERS[apt.tower].name}
          </span>
          <h3>{apt.type.name}</h3>
        </div>
        <StatusBadge status={apt.status} />
      </div>
      <p className="unit-card__aspect">{apt.placement.aspect}</p>
      <Stats apt={apt} />
      <p className="unit-card__price">{apt.status === "sold" ? "Sold" : formatPrice(apt.price)}</p>
      {mode === "pinned" ? (
        <div className="unit-card__actions">
          <button className="btn btn--gold btn--sm" onClick={() => openPlan(apt)} data-autofocus>
            View apartment plan
          </button>
          {apt.status !== "sold" && (
            <button className="btn btn--ghost btn--sm" onClick={() => openBooking("viewing", bookingContextFor(apt))}>
              Book a viewing
            </button>
          )}
          <button className="icon-btn unit-card__close" onClick={() => pinUnit(null)} aria-label="Close card">
            ✕
          </button>
        </div>
      ) : (
        <p className="unit-card__hint">Click to open plan &amp; booking</p>
      )}
    </div>
  );
}

function place(el: HTMLElement, x: number, y: number) {
  const pad = 18;
  const w = el.offsetWidth || 300;
  const h = el.offsetHeight || 260;
  let left = x + pad;
  let top = y + pad;
  if (left + w > window.innerWidth - 12) left = x - w - pad;
  if (top + h > window.innerHeight - 12) top = y - h - pad;
  el.style.transform = `translate3d(${Math.max(12, left)}px, ${Math.max(12, top)}px, 0)`;
}
