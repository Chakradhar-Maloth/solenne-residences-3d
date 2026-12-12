/**
 * Solenne Residences: a fictional twin-tower development.
 * All geometry is in metres. A floor plate is 36 m (x) by 20 m (z):
 *   z 0 – 8.5    north row of residences (bay views)
 *   z 8.5 – 11.5 residents' corridor
 *   z 11.5 – 20  south row of residences, lift core in the middle (x 14 – 22)
 */

export const PROJECT = {
  name: "Solenne",
  fullName: "Solenne Residences",
  tagline: "Twin towers on Halden Bay, where every floor meets the horizon.",
  location: "Marina Promenade, Halden Bay",
  completion: "Q4 2028",
};

export const PLATE = { width: 36, depth: 20 };
export const FLOOR_HEIGHT = 3.5;
export const PODIUM_HEIGHT = 8;

export type TowerId = "sol" | "luna";

export interface Tower {
  id: TowerId;
  name: string;
  short: string;
  levels: number;
  penthouseFrom: number;
  /** World position of the plate centre on the ground. */
  position: [number, number, number];
  description: string;
}

export const TOWERS: Record<TowerId, Tower> = {
  sol: {
    id: "sol",
    name: "Sol Tower",
    short: "S",
    levels: 24,
    penthouseFrom: 23,
    position: [-26, 0, -14],
    description: "24 levels facing the open bay, crowned by two sky penthouses.",
  },
  luna: {
    id: "luna",
    name: "Luna Tower",
    short: "L",
    levels: 18,
    penthouseFrom: 17,
    position: [26, 0, 14],
    description: "18 levels over the garden promenade with sunset-facing terraces.",
  },
};

export const TOWER_IDS: TowerId[] = ["sol", "luna"];

export const levelBaseY = (level: number) => PODIUM_HEIGHT + (level - 1) * FLOOR_HEIGHT;
export const towerHeight = (tower: Tower) => PODIUM_HEIGHT + tower.levels * FLOOR_HEIGHT;

// ---------------------------------------------------------------------------
// Unit types and their plans (local coordinates: y = 0 is the outer facade,
// x = 0 the corner side). Balconies sit outside the footprint.
// ---------------------------------------------------------------------------

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type RoomKind = "living" | "kitchen" | "bed" | "bath" | "circulation" | "study" | "storage";

export interface Room {
  name: string;
  kind: RoomKind;
  rect: Rect;
}

export interface Door {
  x: number;
  y: number;
  /** Door leaf width; "h" for a door in a horizontal wall, "v" for a vertical wall. */
  w: number;
  orient: "h" | "v";
  entry?: boolean;
}

export interface UnitType {
  id: string;
  name: string;
  beds: number;
  baths: number;
  balconies: number;
  width: number;
  height: number;
  footprint: Rect[];
  rooms: Room[];
  balconyRects: Rect[];
  doors: Door[];
  /** Glazed facade segments for the plan drawing. */
  windows: { x1: number; y1: number; x2: number; y2: number }[];
  basePrice: number | null;
  summary: string;
}

const r = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h });

export const UNIT_TYPES: Record<string, UnitType> = {
  "3bc": {
    id: "3bc",
    name: "3 Bed Corner",
    beds: 3,
    baths: 2,
    balconies: 2,
    width: 14,
    height: 8.5,
    footprint: [r(0, 0, 14, 8.5)],
    rooms: [
      { name: "Living & Dining", kind: "living", rect: r(0, 0, 6.4, 4.6) },
      { name: "Bedroom 3", kind: "bed", rect: r(0, 4.6, 3.6, 3.9) },
      { name: "Kitchen", kind: "kitchen", rect: r(3.6, 4.6, 2.8, 3.9) },
      { name: "Principal Suite", kind: "bed", rect: r(6.4, 0, 4.2, 4.6) },
      { name: "Bedroom 2", kind: "bed", rect: r(10.6, 0, 3.4, 4.6) },
      { name: "Hall", kind: "circulation", rect: r(6.4, 4.6, 7.6, 1.2) },
      { name: "Ensuite", kind: "bath", rect: r(6.4, 5.8, 2.4, 2.7) },
      { name: "Bath", kind: "bath", rect: r(8.8, 5.8, 2.2, 2.7) },
      { name: "Foyer", kind: "circulation", rect: r(11, 5.8, 3, 2.7) },
    ],
    balconyRects: [r(0, -1.8, 10.6, 1.8), r(-1.8, -1.8, 1.8, 6.4)],
    doors: [
      { x: 12, y: 8.5, w: 1, orient: "h", entry: true },
      { x: 3.6, y: 5.6, w: 0.9, orient: "v" },
      { x: 7.6, y: 4.6, w: 0.9, orient: "h" },
      { x: 11.6, y: 4.6, w: 0.9, orient: "h" },
      { x: 7.0, y: 5.8, w: 0.8, orient: "h" },
      { x: 9.4, y: 5.8, w: 0.8, orient: "h" },
      { x: 12.1, y: 5.8, w: 0.9, orient: "h" },
    ],
    windows: [
      { x1: 0, y1: 0, x2: 14, y2: 0 },
      { x1: 0, y1: 0, x2: 0, y2: 8.5 },
    ],
    basePrice: 1_280_000,
    summary: "Dual-aspect corner residence with a wraparound balcony and a principal suite facing the bay.",
  },
  "1br": {
    id: "1br",
    name: "1 Bed Residence",
    beds: 1,
    baths: 1,
    balconies: 1,
    width: 8,
    height: 8.5,
    footprint: [r(0, 0, 8, 8.5)],
    rooms: [
      { name: "Living", kind: "living", rect: r(0, 0, 4.6, 5) },
      { name: "Bedroom", kind: "bed", rect: r(4.6, 0, 3.4, 5) },
      { name: "Kitchen", kind: "kitchen", rect: r(0, 5, 3, 3.5) },
      { name: "Entry", kind: "circulation", rect: r(3, 5, 2.2, 3.5) },
      { name: "Bath", kind: "bath", rect: r(5.2, 5, 2.8, 3.5) },
    ],
    balconyRects: [r(0, -1.6, 8, 1.6)],
    doors: [
      { x: 3.6, y: 8.5, w: 1, orient: "h", entry: true },
      { x: 5.2, y: 6.2, w: 0.8, orient: "v" },
      { x: 5.2, y: 5, w: 0.9, orient: "h" },
    ],
    windows: [{ x1: 0, y1: 0, x2: 8, y2: 0 }],
    basePrice: 640_000,
    summary: "A refined one-bedroom home with a full-width balcony and an open kitchen.",
  },
  "2bc": {
    id: "2bc",
    name: "2 Bed Corner",
    beds: 2,
    baths: 2,
    balconies: 1,
    width: 14,
    height: 8.5,
    footprint: [r(0, 0, 14, 8.5)],
    rooms: [
      { name: "Living & Dining", kind: "living", rect: r(0, 0, 6.4, 4.8) },
      { name: "Kitchen", kind: "kitchen", rect: r(0, 4.8, 3.4, 3.7) },
      { name: "Foyer", kind: "circulation", rect: r(3.4, 4.8, 3, 3.7) },
      { name: "Principal Suite", kind: "bed", rect: r(6.4, 0, 4.2, 4.8) },
      { name: "Bedroom 2", kind: "bed", rect: r(10.6, 0, 3.4, 4.8) },
      { name: "Hall", kind: "circulation", rect: r(6.4, 4.8, 7.6, 1) },
      { name: "Ensuite", kind: "bath", rect: r(6.4, 5.8, 2.6, 2.7) },
      { name: "Bath", kind: "bath", rect: r(9, 5.8, 2.4, 2.7) },
      { name: "Study", kind: "study", rect: r(11.4, 5.8, 2.6, 2.7) },
    ],
    balconyRects: [r(0, -1.8, 14, 1.8)],
    doors: [
      { x: 4.4, y: 8.5, w: 1, orient: "h", entry: true },
      { x: 6.4, y: 5.0, w: 0.8, orient: "v" },
      { x: 7.6, y: 4.8, w: 0.9, orient: "h" },
      { x: 11.6, y: 4.8, w: 0.9, orient: "h" },
      { x: 7.3, y: 5.8, w: 0.8, orient: "h" },
      { x: 9.8, y: 5.8, w: 0.8, orient: "h" },
      { x: 12.2, y: 5.8, w: 0.9, orient: "h" },
    ],
    windows: [
      { x1: 0, y1: 0, x2: 14, y2: 0 },
      { x1: 0, y1: 0, x2: 0, y2: 8.5 },
    ],
    basePrice: 940_000,
    summary: "Light-filled corner home with a long garden-view balcony and a separate study.",
  },
  ph: {
    id: "ph",
    name: "Sky Penthouse",
    beds: 3,
    baths: 3,
    balconies: 3,
    width: 18,
    height: 20,
    footprint: [r(0, 0, 14, 20), r(14, 0, 4, 8.5)],
    rooms: [
      { name: "Grand Living", kind: "living", rect: r(0, 0, 9, 8) },
      { name: "Dining", kind: "living", rect: r(9, 0, 9, 4.5) },
      { name: "Kitchen", kind: "kitchen", rect: r(9, 4.5, 5, 4) },
      { name: "Foyer", kind: "circulation", rect: r(14, 4.5, 4, 4) },
      { name: "Gallery", kind: "circulation", rect: r(0, 8, 9, 2) },
      { name: "Gallery", kind: "circulation", rect: r(9, 8.5, 5, 1.5) },
      { name: "Walk-in", kind: "storage", rect: r(0, 10, 3, 3.5) },
      { name: "Ensuite", kind: "bath", rect: r(3, 10, 3, 3.5) },
      { name: "Bath 2", kind: "bath", rect: r(6, 10, 4, 4) },
      { name: "Study", kind: "study", rect: r(10, 10, 4, 4) },
      { name: "Principal Suite", kind: "bed", rect: r(0, 13.5, 6, 6.5) },
      { name: "Bedroom 2", kind: "bed", rect: r(6, 14, 4, 6) },
      { name: "Bedroom 3", kind: "bed", rect: r(10, 14, 4, 6) },
    ],
    balconyRects: [r(-2.4, -2.4, 20.4, 2.4), r(-2.4, 0, 2.4, 20), r(0, 20, 14, 2.4)],
    doors: [
      { x: 15.5, y: 8.5, w: 1.2, orient: "h", entry: true },
      { x: 4, y: 8, w: 1.2, orient: "h" },
      { x: 1, y: 13.5, w: 0.9, orient: "h" },
      { x: 3.8, y: 10, w: 0.8, orient: "h" },
      { x: 7.2, y: 10, w: 0.8, orient: "h" },
      { x: 11.2, y: 10, w: 0.9, orient: "h" },
      { x: 7.2, y: 14, w: 0.9, orient: "h" },
      { x: 11.6, y: 14, w: 0.9, orient: "h" },
    ],
    windows: [
      { x1: 0, y1: 0, x2: 18, y2: 0 },
      { x1: 0, y1: 0, x2: 0, y2: 20 },
      { x1: 0, y1: 20, x2: 14, y2: 20 },
    ],
    basePrice: null,
    summary: "A full-wing residence with 360° terraces, a grand living room and a private gallery.",
  },
};

// ---------------------------------------------------------------------------
// Floor layouts: how unit types are placed on a plate.
// ---------------------------------------------------------------------------

export interface Placement {
  code: string;
  typeId: keyof typeof UNIT_TYPES;
  /** Plate position of the type's bounding box. */
  x: number;
  z: number;
  flipX: boolean;
  flipY: boolean;
  aspect: string;
}

const TYPICAL: Placement[] = [
  { code: "01", typeId: "3bc", x: 0, z: 0, flipX: false, flipY: false, aspect: "North-west · Bay views" },
  { code: "02", typeId: "1br", x: 14, z: 0, flipX: false, flipY: false, aspect: "North · Bay views" },
  { code: "03", typeId: "3bc", x: 22, z: 0, flipX: true, flipY: false, aspect: "North-east · Bay & city" },
  { code: "04", typeId: "2bc", x: 22, z: 11.5, flipX: true, flipY: true, aspect: "South-east · Gardens" },
  { code: "05", typeId: "2bc", x: 0, z: 11.5, flipX: false, flipY: true, aspect: "South-west · Sunsets" },
];

const PENTHOUSE: Placement[] = [
  { code: "PH-W", typeId: "ph", x: 0, z: 0, flipX: false, flipY: false, aspect: "West wing · 270° views" },
  { code: "PH-E", typeId: "ph", x: 18, z: 0, flipX: true, flipY: false, aspect: "East wing · 270° views" },
];

/** Corridor, lobby and lift core rectangles in plate coordinates. */
export const COMMON_AREAS = {
  typical: [r(0, 8.5, 36, 3), r(14, 11.5, 8, 8.5)],
  penthouse: [r(14, 8.5, 8, 3), r(14, 11.5, 8, 8.5)],
};

export const CORE_RECT = r(14, 11.5, 8, 8.5);

/** Map a point from a type's local coordinates to plate coordinates. */
export function toPlate(p: Placement, x: number, y: number): [number, number] {
  const t = UNIT_TYPES[p.typeId]!;
  const lx = p.flipX ? t.width - x : x;
  const ly = p.flipY ? t.height - y : y;
  return [p.x + lx, p.z + ly];
}

export function rectToPlate(p: Placement, rect: Rect): Rect {
  const [ax, ay] = toPlate(p, rect.x, rect.y);
  const [bx, by] = toPlate(p, rect.x + rect.w, rect.y + rect.h);
  return { x: Math.min(ax, bx), y: Math.min(ay, by), w: Math.abs(bx - ax), h: Math.abs(by - ay) };
}

// ---------------------------------------------------------------------------
// Apartments (deterministic availability so every visitor sees the same data)
// ---------------------------------------------------------------------------

export type Status = "available" | "reserved" | "sold";

export interface Apartment {
  id: string;
  tower: TowerId;
  level: number;
  placement: Placement;
  type: UnitType;
  status: Status;
  internalArea: number;
  externalArea: number;
  price: number | null;
}

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // Final avalanche (murmur3 fmix) so similar keys give unrelated values.
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

const area = (rects: Rect[]) => Math.round(rects.reduce((s, q) => s + q.w * q.h, 0));

export const isPenthouseLevel = (tower: TowerId, level: number) => level >= TOWERS[tower].penthouseFrom;

export function apartmentsOn(tower: TowerId, level: number): Apartment[] {
  const placements = isPenthouseLevel(tower, level) ? PENTHOUSE : TYPICAL;
  return placements.map((placement) => {
    const type = UNIT_TYPES[placement.typeId]!;
    const roll = hash(`${tower}-${level}-${placement.code}`);
    // Higher floors sell faster.
    const soldBias = 0.1 + (level / TOWERS[tower].levels) * 0.2;
    const status: Status = roll < soldBias ? "sold" : roll < soldBias + 0.12 ? "reserved" : "available";
    const price = type.basePrice ? Math.round((type.basePrice * (1 + level * 0.014)) / 5000) * 5000 : null;
    return {
      id: `${TOWERS[tower].short}${String(level).padStart(2, "0")}-${placement.code}`,
      tower,
      level,
      placement,
      type,
      status,
      internalArea: area(type.footprint),
      externalArea: area(type.balconyRects),
      price,
    };
  });
}

export function findApartment(id: string): Apartment | undefined {
  const m = /^([SL])(\d{2})-(.+)$/.exec(id);
  if (!m) return undefined;
  const tower: TowerId = m[1] === "S" ? "sol" : "luna";
  return apartmentsOn(tower, Number(m[2])).find((a) => a.placement.code === m[3]);
}

export function levelSummary(tower: TowerId, level: number) {
  const apts = apartmentsOn(tower, level);
  return {
    total: apts.length,
    available: apts.filter((a) => a.status === "available").length,
    penthouse: isPenthouseLevel(tower, level),
  };
}

export const STATUS_LABEL: Record<Status, string> = {
  available: "Available",
  reserved: "Reserved",
  sold: "Sold",
};

export function formatPrice(price: number | null): string {
  if (price === null) return "Price on request";
  return `€${(price / 1_000_000).toFixed(2)}M`;
}

// ---------------------------------------------------------------------------
// 360° tour (CC0 panoramas from Poly Haven, see README)
// ---------------------------------------------------------------------------

export const TOUR_ROOMS = [
  {
    id: "living",
    name: "Living + Kitchen",
    src: "/panoramas/living-kitchen.jpg",
    srcMobile: "/panoramas/living-kitchen-2k.jpg",
    blurb: "Open-plan living with a breakfast bar and full-height sliding doors to the balcony.",
    credit: "“Kiara Interior” by Poly Haven (CC0)",
    /** Starting view direction in radians, so each room opens on its best angle. */
    yaw: -2.83,
  },
  {
    id: "bedroom",
    name: "Bedroom",
    src: "/panoramas/bedroom.jpg",
    srcMobile: "/panoramas/bedroom-2k.jpg",
    blurb: "Principal suite with a dressing area, study corner and floor-to-ceiling glazing.",
    credit: "“Hotel Room” by Poly Haven (CC0)",
    yaw: 0.1,
  },
  {
    id: "bathroom",
    name: "Bathroom",
    src: "/panoramas/bathroom.jpg",
    srcMobile: "/panoramas/bathroom-2k.jpg",
    blurb: "Stone-clad ensuite with a walk-in rain shower, freestanding tub and skylight.",
    credit: "“Modern Bathroom” by Poly Haven (CC0)",
    yaw: -1.57,
  },
  {
    id: "lounge",
    name: "Clubhouse Lounge",
    src: "/panoramas/lounge.jpg",
    srcMobile: "/panoramas/lounge-2k.jpg",
    blurb: "Residents' lounge in the glass clubhouse, with a bar, games room and timber ceilings.",
    credit: "“Wooden Lounge” by Poly Haven (CC0)",
    yaw: -1.88,
  },
] as const;

export type TourRoomId = (typeof TOUR_ROOMS)[number]["id"];

export const LIGHTING_MODES = ["day", "sunset", "night"] as const;
export type LightingMode = (typeof LIGHTING_MODES)[number];

export const TOTAL_RESIDENCES = TOWER_IDS.reduce((sum, id) => {
  let n = 0;
  for (let lv = 1; lv <= TOWERS[id].levels; lv++) n += isPenthouseLevel(id, lv) ? PENTHOUSE.length : TYPICAL.length;
  return sum + n;
}, 0);
