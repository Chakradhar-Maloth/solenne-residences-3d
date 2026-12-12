"use client";

import { TOWERS, formatPrice } from "@/lib/data";
import { bookingContextFor, useStore } from "@/lib/store";
import { CloseButton, Modal } from "./Modal";
import { PlanSVG } from "./PlanSVG";
import { StatusBadge } from "./UnitCard";

export function ApartmentPlan() {
  const apt = useStore((s) => s.planUnit);
  const openPlan = useStore((s) => s.openPlan);
  const setTourOpen = useStore((s) => s.setTourOpen);
  const openBooking = useStore((s) => s.openBooking);
  const tourOpen = useStore((s) => s.tourOpen);
  const bookingOpen = useStore((s) => s.booking.open);

  if (!apt) return null;
  const t = apt.type;

  // Room schedule: merge split rooms with the same name.
  const schedule = new Map<string, number>();
  for (const r of t.rooms) schedule.set(r.name, (schedule.get(r.name) ?? 0) + r.rect.w * r.rect.h);

  return (
    <Modal
      open={!tourOpen && !bookingOpen}
      onClose={() => openPlan(null)}
      label={`Apartment plan ${apt.id}`}
      variant="full"
      className="plan-modal"
    >
      <div className="plan-modal__drawing">
        <div className="plan-modal__paper">
          <PlanSVG apt={apt} />
        </div>
        <p className="plan-modal__note">
          Indicative plan. Dimensions are approximate and furniture is illustrative.
        </p>
      </div>

      <div className="plan-modal__info">
        <CloseButton onClick={() => openPlan(null)} label="Close apartment plan" />
        <span className="eyebrow">
          {TOWERS[apt.tower].name} · Level {apt.level} · Residence {apt.id}
        </span>
        <h2 className="plan-modal__title">{t.name}</h2>
        <div className="plan-modal__status">
          <StatusBadge status={apt.status} />
          <span>{apt.placement.aspect}</span>
        </div>
        <p className="plan-modal__summary">{t.summary}</p>

        <dl className="key-figures">
          <div>
            <dt>Internal</dt>
            <dd>
              {apt.internalArea}
              <small>m²</small>
            </dd>
          </div>
          <div>
            <dt>Outdoor</dt>
            <dd>
              {apt.externalArea}
              <small>m²</small>
            </dd>
          </div>
          <div>
            <dt>Bedrooms</dt>
            <dd>{t.beds}</dd>
          </div>
          <div>
            <dt>Bathrooms</dt>
            <dd>{t.baths}</dd>
          </div>
          <div>
            <dt>Balconies</dt>
            <dd>{t.balconies}</dd>
          </div>
          <div>
            <dt>Ceiling</dt>
            <dd>
              3.1<small>m</small>
            </dd>
          </div>
        </dl>

        <div className="plan-modal__price">
          <span className="eyebrow">{apt.status === "sold" ? "Status" : "Price"}</span>
          <strong>{apt.status === "sold" ? "Sold" : formatPrice(apt.price)}</strong>
        </div>

        <div className="plan-modal__actions">
          <button
            className="btn btn--gold"
            data-autofocus
            disabled={apt.status === "sold"}
            onClick={() => openBooking("viewing", bookingContextFor(apt))}
          >
            {apt.status === "sold" ? "Sold out" : "Book a viewing"}
          </button>
          <button className="btn btn--ghost" onClick={() => setTourOpen(true)}>
            <span aria-hidden>◎</span> 360° room tour
          </button>
        </div>

        <details className="schedule" open>
          <summary>Room schedule</summary>
          <ul>
            {[...schedule.entries()].map(([name, a]) => (
              <li key={name}>
                <span>{name}</span>
                <span>{a.toFixed(1)} m²</span>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </Modal>
  );
}
