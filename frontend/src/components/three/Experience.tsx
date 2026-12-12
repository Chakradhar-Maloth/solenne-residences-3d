"use client";

import { Suspense, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { AdaptiveDpr, PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { useStore } from "@/lib/store";
import { Lighting } from "./Lighting";
import { Site } from "./Site";
import { Tower } from "./Tower";
import { FloorPlate } from "./FloorPlate";
import { CameraRig } from "./CameraRig";

function ReadySignal() {
  // Rendered inside Suspense: mounting means the scene is ready to show.
  const setReady = useStore((s) => s.setReady);
  useEffect(() => {
    // Give the first frames a moment to compile shaders before lifting the loader.
    const t = setTimeout(setReady, 900);
    return () => clearTimeout(t);
  }, [setReady]);
  return null;
}

export default function Experience() {
  const [dpr, setDpr] = useState(1.5);
  const [shadows, setShadows] = useState(true);
  // Full-screen overlays hide the scene: stop rendering it to save battery and GPU.
  const paused = useStore((s) => s.planUnit !== null || s.tourOpen);

  return (
    <Canvas
      className="scene-canvas"
      shadows={shadows ? "percentage" : false}
      frameloop={paused ? "never" : "always"}
      dpr={dpr}
      camera={{ fov: 38, near: 1, far: 5000, position: [140, 160, 320] }}
      gl={{ antialias: true, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping }}
      onCreated={({ gl }) => {
        gl.localClippingEnabled = true;
      }}
      onPointerMissed={() => {
        const s = useStore.getState();
        if (s.view === "floor") s.pinUnit(null);
      }}
    >
      <PerformanceMonitor
        onIncline={() => setDpr(Math.min(2, window.devicePixelRatio))}
        onDecline={() => {
          setDpr(1);
          setShadows(false);
        }}
        flipflops={3}
        onFallback={() => setDpr(1)}
      />
      <AdaptiveDpr pixelated={false} />
      <Suspense fallback={null}>
        <Lighting shadows={shadows} />
        <Site />
        <Tower id="sol" />
        <Tower id="luna" />
        <FloorPlate />
        <ReadySignal />
      </Suspense>
      <CameraRig />
    </Canvas>
  );
}
