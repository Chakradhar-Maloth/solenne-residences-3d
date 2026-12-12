"use client";

import { useMemo } from "react";
import type { Apartment, Rect, RoomKind } from "@/lib/data";

const FILL: Record<RoomKind, string> = {
  living: "#f4ead9",
  bed: "#efe4d2",
  kitchen: "#eef0ee",
  bath: "#e5eef2",
  circulation: "#f7f3ec",
  study: "#efe6d6",
  storage: "#f1ede6",
};

/**
 * Architectural plan of one apartment, drawn north-up in metres.
 * Placement flips are applied so the drawing matches the unit's real position.
 */
export function PlanSVG({ apt }: { apt: Apartment }) {
  const t = apt.type;
  const { flipX, flipY } = apt.placement;

  const map = useMemo(() => {
    const pt = (x: number, y: number): [number, number] => [flipX ? t.width - x : x, flipY ? t.height - y : y];
    const rect = (r: Rect): Rect => {
      const [ax, ay] = pt(r.x, r.y);
      const [bx, by] = pt(r.x + r.w, r.y + r.h);
      return { x: Math.min(ax, bx), y: Math.min(ay, by), w: Math.abs(bx - ax), h: Math.abs(by - ay) };
    };
    return { pt, rect };
  }, [flipX, flipY, t.width, t.height]);

  const rooms = t.rooms.map((r) => ({ ...r, rect: map.rect(r.rect) }));
  const footprint = t.footprint.map(map.rect);
  const balconies = t.balconyRects.map(map.rect);

  const all = [...footprint, ...balconies];
  const minX = Math.min(...all.map((r) => r.x)) - 1.6;
  const minY = Math.min(...all.map((r) => r.y)) - 1.6;
  const maxX = Math.max(...all.map((r) => r.x + r.w)) + 1.6;
  const maxY = Math.max(...all.map((r) => r.y + r.h)) + 2.6;
  const vbW = maxX - minX;
  const vbH = maxY - minY;

  const cx = t.width / 2;
  const cy = t.height / 2;
  const [ucx, ucy] = map.pt(cx, cy);

  // Merge rooms with the same name (e.g. a two-part gallery) for labels.
  const labelled = new Map<string, Rect>();
  for (const r of rooms) {
    const prev = labelled.get(r.name);
    if (!prev || r.rect.w * r.rect.h > prev.w * prev.h) labelled.set(r.name, r.rect);
  }

  return (
    <svg
      className="plan-svg"
      viewBox={`${minX} ${minY} ${vbW} ${vbH}`}
      role="img"
      aria-label={`Floor plan of residence ${apt.id}, ${t.name}`}
    >
      <defs>
        <pattern id="deck" width="0.35" height="0.35" patternUnits="userSpaceOnUse" patternTransform="rotate(0)">
          <rect width="0.35" height="0.35" fill="#e6d8c0" />
          <line x1="0" y1="0.34" x2="0.35" y2="0.34" stroke="#cdb995" strokeWidth="0.03" />
        </pattern>
        <pattern id="tile" width="0.5" height="0.5" patternUnits="userSpaceOnUse">
          <rect width="0.5" height="0.5" fill={FILL.bath} />
          <path d="M0.5 0H0V0.5" fill="none" stroke="#cfdbe1" strokeWidth="0.02" />
        </pattern>
      </defs>

      {/* Balconies */}
      {balconies.map((b, i) => (
        <g key={`b${i}`}>
          <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="url(#deck)" />
          <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="none" stroke="#9c8a6c" strokeWidth="0.06" strokeDasharray="0.25 0.15" />
        </g>
      ))}
      {balconies.length > 0 && (
        <text
          x={balconies[0]!.x + balconies[0]!.w / 2}
          y={balconies[0]!.y + balconies[0]!.h / 2 + 0.12}
          className="plan-svg__balcony"
          textAnchor="middle"
        >
          {t.id === "ph" ? "TERRACE" : "BALCONY"}
        </text>
      )}

      {/* Room fills */}
      {rooms.map((r, i) => (
        <rect
          key={i}
          x={r.rect.x}
          y={r.rect.y}
          width={r.rect.w}
          height={r.rect.h}
          fill={r.kind === "bath" ? "url(#tile)" : FILL[r.kind]}
        />
      ))}

      {/* Furniture outlines */}
      <g className="plan-svg__furniture">
        {rooms.map((r, i) => (
          <Furniture key={i} kind={r.kind} r={r.rect} />
        ))}
      </g>

      {/* Interior partitions */}
      {rooms.map((r, i) => (
        <rect key={`w${i}`} x={r.rect.x} y={r.rect.y} width={r.rect.w} height={r.rect.h} fill="none" stroke="#3b362f" strokeWidth="0.1" />
      ))}

      {/* External walls */}
      {footprint.map((f, i) => (
        <rect key={`f${i}`} x={f.x} y={f.y} width={f.w} height={f.h} fill="none" stroke="#1f1c18" strokeWidth="0.28" />
      ))}

      {/* Glazing */}
      {t.windows.map((w, i) => {
        const [x1, y1] = map.pt(w.x1, w.y1);
        const [x2, y2] = map.pt(w.x2, w.y2);
        const horizontal = Math.abs(y1 - y2) < 0.01;
        const segs: [number, number, number, number][] = [];
        const len = horizontal ? Math.abs(x2 - x1) : Math.abs(y2 - y1);
        const n = Math.max(1, Math.round(len / 2.2));
        for (let k = 0; k < n; k++) {
          const a = k / n;
          const b = (k + 1) / n;
          const s = 0.25;
          if (horizontal) {
            const xa = Math.min(x1, x2) + len * a + s;
            const xb = Math.min(x1, x2) + len * b - s;
            segs.push([xa, y1, xb, y1]);
          } else {
            const ya = Math.min(y1, y2) + len * a + s;
            const yb = Math.min(y1, y2) + len * b - s;
            segs.push([x1, ya, x1, yb]);
          }
        }
        return (
          <g key={`g${i}`}>
            {segs.map(([a, b, c, d], j) => (
              <g key={j}>
                <line x1={a} y1={b} x2={c} y2={d} stroke="#fdfbf7" strokeWidth="0.3" />
                <line x1={a} y1={b} x2={c} y2={d} stroke="#6fa3bf" strokeWidth="0.06" />
                <line
                  x1={a + (horizontal ? 0 : -0.1)}
                  y1={b + (horizontal ? -0.1 : 0)}
                  x2={c + (horizontal ? 0 : -0.1)}
                  y2={d + (horizontal ? -0.1 : 0)}
                  stroke="#6fa3bf"
                  strokeWidth="0.03"
                />
              </g>
            ))}
          </g>
        );
      })}

      {/* Doors: gap in the wall plus a swing arc towards the unit centre */}
      {t.doors.map((d, i) => {
        const [ax, ay] = map.pt(d.x, d.y);
        const [bx, by] = d.orient === "h" ? map.pt(d.x + d.w, d.y) : map.pt(d.x, d.y + d.w);
        const x1 = Math.min(ax, bx);
        const y1 = Math.min(ay, by);
        const x2 = Math.max(ax, bx);
        const y2 = Math.max(ay, by);
        const horizontal = d.orient === "h";
        const w = d.w;
        // Swing towards the inside of the apartment for the entry, else towards the unit centre.
        const dir = horizontal ? (ucy > y1 ? 1 : -1) * (d.entry ? 1 : -1) : (ucx > x1 ? 1 : -1);
        const gapW = d.entry ? 0.32 : 0.14;
        const path = horizontal
          ? `M${x1} ${y1} L${x1} ${y1 + dir * w} A${w} ${w} 0 0 ${dir > 0 ? 0 : 1} ${x2} ${y1}`
          : `M${x1} ${y1} L${x1 + dir * w} ${y1} A${w} ${w} 0 0 ${dir > 0 ? 1 : 0} ${x1} ${y2}`;
        return (
          <g key={`d${i}`}>
            {horizontal ? (
              <rect x={x1} y={y1 - gapW / 2} width={x2 - x1} height={gapW} fill="#fdfbf7" />
            ) : (
              <rect x={x1 - gapW / 2} y={y1} width={gapW} height={y2 - y1} fill="#fdfbf7" />
            )}
            <path d={path} fill="none" stroke="#8b7f6d" strokeWidth="0.035" />
          </g>
        );
      })}

      {/* Entry marker */}
      {t.doors
        .filter((d) => d.entry)
        .map((d, i) => {
          const [ax, ay] = map.pt(d.x + d.w / 2, d.y);
          const outward = ay > ucy ? 1 : -1;
          return (
            <g key={`e${i}`} className="plan-svg__entry">
              <path
                d={`M${ax} ${ay + outward * 1.3} L${ax} ${ay + outward * 0.45} M${ax - 0.25} ${ay + outward * 0.7} L${ax} ${ay + outward * 0.45} L${ax + 0.25} ${ay + outward * 0.7}`}
                fill="none"
                stroke="#b08d57"
                strokeWidth="0.07"
              />
              <text x={ax} y={ay + outward * 1.75 + 0.12} textAnchor="middle">
                ENTRY
              </text>
            </g>
          );
        })}

      {/* Room labels */}
      {[...labelled.entries()].map(([name, r]) => {
        const small = r.w < 2.6 || r.h < 2.2;
        const tiny = r.w < 1.8 || r.h < 1.6;
        const vertical = r.h > r.w * 1.6 && r.w < 2.6;
        const x = r.x + r.w / 2;
        const y = r.y + r.h / 2;
        return (
          <g
            key={name}
            className={`plan-svg__label${small ? " is-small" : ""}${tiny ? " is-tiny" : ""}`}
            transform={vertical ? `rotate(-90 ${x} ${y})` : undefined}
          >
            <text x={x} y={y - (tiny ? 0 : 0.1)} textAnchor="middle">
              {name.toUpperCase()}
            </text>
            {!tiny && (
              <text x={x} y={y + 0.42} textAnchor="middle" className="plan-svg__dim">
                {r.w.toFixed(1)} × {r.h.toFixed(1)} m
              </text>
            )}
          </g>
        );
      })}

      {/* North arrow and scale bar */}
      <g transform={`translate(${maxX - 1.1} ${maxY - 1.6})`} className="plan-svg__north">
        <circle r="0.55" fill="none" stroke="#8b7f6d" strokeWidth="0.04" />
        <path d="M0 -0.45 L0.2 0.25 L0 0.1 L-0.2 0.25 Z" fill="#3b362f" />
        <text y="-0.7" textAnchor="middle">
          N
        </text>
      </g>
      <g transform={`translate(${minX + 1} ${maxY - 1.2})`} className="plan-svg__scale">
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={i} y={0} width={1} height={0.14} fill={i % 2 ? "#fdfbf7" : "#3b362f"} stroke="#3b362f" strokeWidth="0.02" />
        ))}
        <text x="0" y="0.6">
          0
        </text>
        <text x="5" y="0.6" textAnchor="end">
          5 m
        </text>
      </g>
    </svg>
  );
}

function Furniture({ kind, r }: { kind: RoomKind; r: Rect }) {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const alongX = r.w >= r.h;
  switch (kind) {
    case "bed": {
      const bw = Math.min(r.w * 0.55, alongX ? 2.0 : 1.6);
      const bh = Math.min(r.h * 0.55, alongX ? 1.6 : 2.0);
      return (
        <g>
          <rect x={cx - bw / 2} y={cy - bh / 2} width={bw} height={bh} rx="0.08" />
          {alongX ? (
            <>
              <rect x={cx - bw / 2 + 0.08} y={cy - bh / 2 + 0.12} width={0.45} height={bh / 2 - 0.18} rx="0.06" />
              <rect x={cx - bw / 2 + 0.08} y={cy + 0.06} width={0.45} height={bh / 2 - 0.18} rx="0.06" />
            </>
          ) : (
            <>
              <rect x={cx - bw / 2 + 0.12} y={cy - bh / 2 + 0.08} width={bw / 2 - 0.18} height={0.45} rx="0.06" />
              <rect x={cx + 0.06} y={cy - bh / 2 + 0.08} width={bw / 2 - 0.18} height={0.45} rx="0.06" />
            </>
          )}
        </g>
      );
    }
    case "living": {
      const sw = Math.min(r.w * 0.55, 3);
      return (
        <g>
          <rect x={cx - sw / 2} y={r.y + r.h - 1.5} width={sw} height={0.85} rx="0.15" />
          <rect x={cx - 0.6} y={cy - 0.5} width={1.2} height={0.6} rx="0.05" />
          {r.w > 5 && <circle cx={r.x + 1.3} cy={r.y + 1.3} r={0.6} />}
        </g>
      );
    }
    case "kitchen":
      return alongX ? (
        <rect x={r.x + 0.3} y={r.y + 0.15} width={r.w - 0.6} height={0.6} />
      ) : (
        <g>
          <rect x={r.x + 0.15} y={r.y + 0.3} width={0.6} height={r.h - 0.6} />
          <rect x={cx + 0.1} y={cy - 0.7} width={0.8} height={1.4} rx="0.05" />
        </g>
      );
    case "bath":
      return (
        <g>
          <rect x={r.x + 0.15} y={r.y + 0.15} width={Math.min(1.7, r.w - 0.3)} height={0.75} rx="0.3" />
          <circle cx={r.x + r.w - 0.5} cy={r.y + r.h - 0.5} r={0.25} />
        </g>
      );
    case "study":
      return <rect x={cx - 0.7} y={r.y + 0.2} width={1.4} height={0.65} />;
    default:
      return null;
  }
}
