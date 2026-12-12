"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { Logo } from "./Header";

export function Loader() {
  const ready = useStore((s) => s.ready);
  const [progress, setProgress] = useState(0);
  const [gone, setGone] = useState(false);

  // The scene is procedural, so progress reflects shader warm-up rather than downloads.
  useEffect(() => {
    if (ready) {
      setProgress(100);
      const t = setTimeout(() => setGone(true), 900);
      return () => clearTimeout(t);
    }
    const id = setInterval(() => setProgress((p) => Math.min(92, p + Math.max(1, (92 - p) * 0.08))), 60);
    return () => clearInterval(id);
  }, [ready]);

  if (gone) return null;

  return (
    <div className={`loader${ready ? " loader--done" : ""}`} aria-live="polite" aria-busy={!ready}>
      <div className="loader__inner">
        <Logo />
        <p className="loader__tag">Preparing your private preview</p>
        <div className="loader__bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
          <span style={{ transform: `scaleX(${progress / 100})` }} />
        </div>
        <span className="loader__pct">{Math.round(progress)}%</span>
      </div>
    </div>
  );
}
