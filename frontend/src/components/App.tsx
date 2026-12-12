"use client";

import dynamic from "next/dynamic";
import { Header } from "./ui/Header";
import { HeroIntro } from "./ui/HeroIntro";
import { FloorPicker } from "./ui/FloorPicker";
import { FloorHUD } from "./ui/FloorHUD";
import { UnitCard } from "./ui/UnitCard";
import { ApartmentPlan } from "./ui/ApartmentPlan";
import { BookingModal } from "./ui/BookingModal";
import { AboutPanel } from "./ui/AboutPanel";
import { LightingSwitch } from "./ui/LightingSwitch";
import { Loader } from "./ui/Loader";

// WebGL only runs in the browser; load both canvases on the client.
const Experience = dynamic(() => import("./three/Experience"), { ssr: false });
const Tour360 = dynamic(() => import("./ui/Tour360").then((m) => m.Tour360), { ssr: false });

export function App() {
  return (
    <main className="app">
      <Experience />
      <div className="vignette" aria-hidden />
      <Header />
      <HeroIntro />
      <FloorPicker />
      <FloorHUD />
      <UnitCard />
      <LightingSwitch />
      <ApartmentPlan />
      <Tour360 />
      <BookingModal />
      <AboutPanel />
      <Loader />
      <noscript>
        <p className="noscript">Solenne Residences needs JavaScript and WebGL to show the 3D experience.</p>
      </noscript>
    </main>
  );
}
