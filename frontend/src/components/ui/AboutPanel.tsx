"use client";

import { PROJECT, TOTAL_RESIDENCES, TOWERS } from "@/lib/data";
import { useStore } from "@/lib/store";
import { CloseButton, Modal } from "./Modal";

const AMENITIES = [
  ["30 m rooftop pool", "Heated infinity pool on the Sol podium, facing the bay."],
  ["Residents' clubhouse", "Glass pavilion linking both towers: lounge, library and private dining."],
  ["Wellness floor", "Gym, yoga studio, sauna and treatment rooms."],
  ["Garden promenade", "1.2 hectares of landscaped gardens, fountain court and shaded walks."],
  ["Concierge, 24/7", "Hotel-grade lobby, parcel room and valet parking."],
  ["Sky penthouses", "Two full-wing residences crowning each tower with 360° terraces."],
];

export function AboutPanel() {
  const panel = useStore((s) => s.panel);
  const setPanel = useStore((s) => s.setPanel);
  const openBooking = useStore((s) => s.openBooking);
  const close = () => setPanel(null);

  return (
    <Modal open={panel === "about"} onClose={close} label="About Solenne Residences" variant="drawer" className="about">
      <CloseButton onClick={close} />
      <span className="eyebrow">About the project</span>
      <h2 className="about__title">
        Two towers, <em>one horizon.</em>
      </h2>
      <p className="about__lead">
        {PROJECT.fullName} rises from the waterfront of Halden Bay: two slender glass towers in champagne-bronze
        fins, joined by a garden podium and a glass clubhouse. Every residence has floor-to-ceiling glazing and a
        private balcony; corner homes look out over the water on two sides.
      </p>

      <dl className="about__facts">
        <div>
          <dt>Residences</dt>
          <dd>{TOTAL_RESIDENCES}</dd>
        </div>
        <div>
          <dt>{TOWERS.sol.name}</dt>
          <dd>{TOWERS.sol.levels} levels</dd>
        </div>
        <div>
          <dt>{TOWERS.luna.name}</dt>
          <dd>{TOWERS.luna.levels} levels</dd>
        </div>
        <div>
          <dt>Completion</dt>
          <dd>{PROJECT.completion}</dd>
        </div>
      </dl>

      <h3 className="about__h3">Amenities</h3>
      <ul className="about__amenities">
        {AMENITIES.map(([title, text]) => (
          <li key={title}>
            <strong>{title}</strong>
            <span>{text}</span>
          </li>
        ))}
      </ul>

      <h3 className="about__h3">Sales gallery</h3>
      <p>
        {PROJECT.location}
        <br />
        Open daily 10:00 – 19:00, by appointment
      </p>

      <div className="about__cta">
        <button
          className="btn btn--gold"
          onClick={() => {
            close();
            openBooking("viewing");
          }}
        >
          Book a viewing
        </button>
        <button
          className="btn btn--ghost"
          onClick={() => {
            close();
            openBooking("contact");
          }}
        >
          Contact sales
        </button>
      </div>

      <p className="about__disclaimer">
        Solenne Residences is a fictional development created for this demo. Renderings are illustrative.
      </p>
    </Modal>
  );
}
