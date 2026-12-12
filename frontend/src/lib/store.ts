"use client";

import { create } from "zustand";
import { apartmentsOn, TOWERS, type Apartment, type LightingMode, type TowerId } from "./data";

export type View = "building" | "floor";
export type Panel = "about" | null;

export interface BookingContext {
  tower?: string;
  level?: string;
  unit?: string;
  type?: string;
}

interface State {
  view: View;
  tower: TowerId;
  level: number | null;
  hoverLevel: { tower: TowerId; level: number } | null;
  hoverUnit: string | null;
  pinnedUnit: string | null;
  planUnit: Apartment | null;
  tourOpen: boolean;
  booking: { open: boolean; mode: "viewing" | "contact"; context?: BookingContext };
  panel: Panel;
  lighting: LightingMode;
  pickerOpen: boolean; // mobile drawer
  ready: boolean;

  selectLevel: (tower: TowerId, level: number | null) => void;
  setHoverLevel: (h: State["hoverLevel"]) => void;
  enterFloor: () => void;
  exitFloor: () => void;
  stepLevel: (delta: number) => void;
  setHoverUnit: (id: string | null) => void;
  pinUnit: (id: string | null) => void;
  openPlan: (apt: Apartment | null) => void;
  setTourOpen: (open: boolean) => void;
  openBooking: (mode?: "viewing" | "contact", context?: BookingContext) => void;
  closeBooking: () => void;
  setPanel: (p: Panel) => void;
  setLighting: (m: LightingMode) => void;
  setPickerOpen: (o: boolean) => void;
  setReady: () => void;
  reset: () => void;
}

export const useStore = create<State>((set, get) => ({
  view: "building",
  tower: "sol",
  level: null,
  hoverLevel: null,
  hoverUnit: null,
  pinnedUnit: null,
  planUnit: null,
  tourOpen: false,
  booking: { open: false, mode: "viewing" },
  panel: null,
  lighting: "day",
  pickerOpen: false,
  ready: false,

  selectLevel: (tower, level) =>
    set({ tower, level, hoverUnit: null, pinnedUnit: null, view: level === null ? "building" : get().view }),
  setHoverLevel: (hoverLevel) => set({ hoverLevel }),
  enterFloor: () => {
    if (get().level !== null) set({ view: "floor", pickerOpen: false, hoverLevel: null });
  },
  exitFloor: () => set({ view: "building", hoverUnit: null, pinnedUnit: null }),
  stepLevel: (delta) => {
    const { tower, level } = get();
    if (level === null) return;
    const next = Math.min(TOWERS[tower].levels, Math.max(1, level + delta));
    if (next !== level) set({ level: next, hoverUnit: null, pinnedUnit: null });
  },
  setHoverUnit: (hoverUnit) => set({ hoverUnit }),
  pinUnit: (pinnedUnit) => set({ pinnedUnit }),
  openPlan: (planUnit) => set({ planUnit, tourOpen: false }),
  setTourOpen: (tourOpen) => set({ tourOpen }),
  openBooking: (mode = "viewing", context) => set({ booking: { open: true, mode, context } }),
  closeBooking: () => set((s) => ({ booking: { ...s.booking, open: false } })),
  setPanel: (panel) => set({ panel }),
  setLighting: (lighting) => set({ lighting }),
  setPickerOpen: (pickerOpen) => set({ pickerOpen }),
  setReady: () => set({ ready: true }),
  reset: () =>
    set({ view: "building", level: null, hoverLevel: null, hoverUnit: null, pinnedUnit: null, planUnit: null }),
}));

/** Apartments on the currently selected level. */
export function useCurrentApartments(): Apartment[] {
  const tower = useStore((s) => s.tower);
  const level = useStore((s) => s.level);
  return level === null ? [] : apartmentsOn(tower, level);
}

export function bookingContextFor(apt: Apartment): BookingContext {
  return {
    tower: TOWERS[apt.tower].name,
    level: String(apt.level),
    unit: apt.id,
    type: apt.type.name,
  };
}

// Development-only handle for automated UI checks; stripped from production builds.
if (process.env.NODE_ENV === "development" && typeof window !== "undefined") {
  (window as unknown as { __solenne: typeof useStore }).__solenne = useStore;
}
