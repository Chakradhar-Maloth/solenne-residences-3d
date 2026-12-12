"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, Sky, Stars } from "@react-three/drei";
import * as THREE from "three";
import { useStore } from "@/lib/store";
import type { LightingMode } from "@/lib/data";

interface Preset {
  sunPosition: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  fog: string;
  background: string;
  env: number;
  windows: number;
  lamps: number;
  exposure: number;
  sky?: { turbidity: number; rayleigh: number; mieCoefficient: number; mieDirectionalG: number; sun: [number, number, number] };
}

export const PRESETS: Record<LightingMode, Preset> = {
  day: {
    sunPosition: [90, 150, 80],
    sunColor: "#fff3e2",
    sunIntensity: 2.8,
    hemiSky: "#d6e6ff",
    hemiGround: "#8d8470",
    hemiIntensity: 1.0,
    fog: "#cfdbe6",
    background: "#b9d2ea",
    env: 1,
    windows: 0,
    lamps: 0,
    exposure: 1,
    sky: { turbidity: 5, rayleigh: 1.1, mieCoefficient: 0.004, mieDirectionalG: 0.8, sun: [0.6, 0.55, 0.5] },
  },
  sunset: {
    sunPosition: [-170, 26, -40],
    sunColor: "#ffa765",
    sunIntensity: 2.4,
    hemiSky: "#ffc6a0",
    hemiGround: "#3e2d2a",
    hemiIntensity: 0.6,
    fog: "#d9a184",
    background: "#e2a37f",
    env: 0.55,
    windows: 0.7,
    lamps: 0.8,
    exposure: 0.95,
    sky: { turbidity: 9, rayleigh: 3, mieCoefficient: 0.012, mieDirectionalG: 0.94, sun: [-1, 0.03, -0.25] },
  },
  night: {
    sunPosition: [-70, 130, 90],
    sunColor: "#9db4ff",
    sunIntensity: 0.45,
    hemiSky: "#2b3c66",
    hemiGround: "#0b0b12",
    hemiIntensity: 0.4,
    fog: "#0b1324",
    background: "#070c18",
    env: 0.16,
    windows: 1.8,
    lamps: 2.4,
    exposure: 1.05,
  },
};

/**
 * Mutable values other components read every frame (window glow, street lamps).
 * Kept outside React state so lighting can animate without re-rendering.
 */
export const lightingRuntime = { windows: 0, lamps: 0 };

const tmpColor = new THREE.Color();

export function Lighting({ shadows = true }: { shadows?: boolean }) {
  const mode = useStore((s) => s.lighting);
  const preset = PRESETS[mode];
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const { scene, gl } = useThree();

  const fog = useMemo(() => new THREE.Fog(PRESETS.day.fog, 220, 820), []);
  const bg = useMemo(() => new THREE.Color(PRESETS.day.background), []);

  useEffect(() => {
    scene.fog = fog;
    scene.background = bg;
    return () => {
      scene.fog = null;
      scene.background = null;
    };
  }, [scene, fog, bg]);

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-dt * 2.2);
    const s = sun.current;
    const h = hemi.current;
    if (s) {
      s.position.lerp(tmpVec.set(...preset.sunPosition), k);
      s.color.lerp(tmpColor.set(preset.sunColor), k);
      s.intensity += (preset.sunIntensity - s.intensity) * k;
    }
    if (h) {
      h.color.lerp(tmpColor.set(preset.hemiSky), k);
      h.groundColor.lerp(tmpColor.set(preset.hemiGround), k);
      h.intensity += (preset.hemiIntensity - h.intensity) * k;
    }
    fog.color.lerp(tmpColor.set(preset.fog), k);
    bg.lerp(tmpColor.set(preset.background), k);
    scene.environmentIntensity += (preset.env - scene.environmentIntensity) * k;
    gl.toneMappingExposure += (preset.exposure - gl.toneMappingExposure) * k;
    lightingRuntime.windows += (preset.windows - lightingRuntime.windows) * k;
    lightingRuntime.lamps += (preset.lamps - lightingRuntime.lamps) * k;
  });

  return (
    <>
      <hemisphereLight ref={hemi} args={[PRESETS.day.hemiSky, PRESETS.day.hemiGround, PRESETS.day.hemiIntensity]} />
      <directionalLight
        ref={sun}
        position={PRESETS.day.sunPosition}
        intensity={PRESETS.day.sunIntensity}
        color={PRESETS.day.sunColor}
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-120}
        shadow-camera-right={120}
        shadow-camera-top={120}
        shadow-camera-bottom={-120}
        shadow-camera-near={10}
        shadow-camera-far={520}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
      />

      {preset.sky && (
        <Sky
          distance={4000}
          sunPosition={preset.sky.sun}
          turbidity={preset.sky.turbidity}
          rayleigh={preset.sky.rayleigh}
          mieCoefficient={preset.sky.mieCoefficient}
          mieDirectionalG={preset.sky.mieDirectionalG}
        />
      )}
      {mode === "night" && <Stars radius={900} depth={200} count={2500} factor={14} saturation={0} fade speed={0.4} />}

      {/* Procedural studio environment: gives the glass believable reflections without downloading an HDRI. */}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={["#8fa9c4"]} />
        <Lightformer form="rect" intensity={2.2} color="#ffffff" position={[0, 60, 0]} rotation-x={Math.PI / 2} scale={[300, 300, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#ffe2bd" position={[-120, 18, 0]} rotation-y={Math.PI / 2} scale={[260, 26, 1]} />
        <Lightformer form="rect" intensity={0.9} color="#cfe0ff" position={[120, 18, 0]} rotation-y={-Math.PI / 2} scale={[260, 26, 1]} />
        <Lightformer form="rect" intensity={0.6} color="#5d6b5a" position={[0, -10, 0]} rotation-x={-Math.PI / 2} scale={[300, 300, 1]} />
      </Environment>
    </>
  );
}

const tmpVec = new THREE.Vector3();
