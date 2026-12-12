"use client";

import { useStore } from "@/lib/store";

export function Logo() {
  return (
    <span className="logo" aria-label="Solenne Residences">
      <svg width="28" height="28" viewBox="0 0 40 40" aria-hidden>
        <circle cx="20" cy="20" r="18.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <rect x="11.5" y="9" width="6.5" height="22" fill="currentColor" opacity="0.95" />
        <rect x="21.5" y="14" width="6.5" height="17" fill="currentColor" opacity="0.6" />
        <path d="M6 31h28" stroke="currentColor" strokeWidth="1.2" />
      </svg>
      <span className="logo__text">
        <span className="logo__name">Solenne</span>
        <span className="logo__sub">Residences</span>
      </span>
    </span>
  );
}

export function Header() {
  const setPanel = useStore((s) => s.setPanel);
  const openBooking = useStore((s) => s.openBooking);
  const reset = useStore((s) => s.reset);

  return (
    <header className="site-header">
      <button className="logo-btn" onClick={reset} aria-label="Solenne Residences, back to overview">
        <Logo />
      </button>
      <nav className="site-nav" aria-label="Main">
        <button className="nav-link" onClick={() => setPanel("about")}>
          About
        </button>
        <button className="nav-link" onClick={() => openBooking("contact")}>
          Contact
        </button>
        <button className="btn btn--gold btn--book" onClick={() => openBooking("viewing")}>
          <span>Book</span>
          <span className="hide-sm">a viewing</span>
        </button>
      </nav>
    </header>
  );
}
