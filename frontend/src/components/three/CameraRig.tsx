"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CameraControls } from "@react-three/drei";
import * as THREE from "three";
import { FLOOR_HEIGHT, TOWERS, levelBaseY, type TowerId } from "@/lib/data";
import { useStore } from "@/lib/store";

type Shot = [number, number, number, number, number, number];

/** Pull the camera back on narrow (portrait) screens so the subject still fits. */
function fit(shot: Shot, aspect: number): Shot {
  const factor = aspect < 1.2 ? Math.min(2.1, 1.35 / aspect + 0.25) : 1;
  const [px, py, pz, tx, ty, tz] = shot;
  return [tx + (px - tx) * factor, ty + (py - ty) * factor, tz + (pz - tz) * factor, tx, ty, tz];
}

export function overviewShot(): Shot {
  return [70, 62, 165, 0, 34, 0];
}

function levelShot(tower: TowerId, level: number): Shot {
  const [x, , z] = TOWERS[tower].position;
  const y = levelBaseY(level) + FLOOR_HEIGHT / 2;
  const side = tower === "sol" ? -1 : 1;
  return [x + side * 58, y + 16, z + 92, x, y, z];
}

function floorShot(tower: TowerId, level: number): Shot {
  const [x, , z] = TOWERS[tower].position;
  const y = levelBaseY(level);
  const side = tower === "sol" ? -1 : 1;
  return [x + side * 6, y + 46, z + 31, x, y, z + 1.5];
}

export function CameraRig() {
  const controls = useRef<CameraControls>(null);
  const view = useStore((s) => s.view);
  const tower = useStore((s) => s.tower);
  const level = useStore((s) => s.level);
  const ready = useStore((s) => s.ready);
  const size = useThree((s) => s.size);
  const camera = useThree((s) => s.camera);
  const aspect = size.width / Math.max(1, size.height);
  // Read through a ref so resizes (e.g. mobile address bars) don't restart camera moves.
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const lastInteraction = useRef(0);
  const introDone = useRef(false);

  // Intro: start high and far, glide in once the loading screen lifts.
  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    if (!introDone.current) {
      const [px, py, pz, tx, ty, tz] = fit(overviewShot(), aspect);
      c.setLookAt(px * 1.9, py * 2.6, pz * 1.9, tx, ty, tz, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const c = controls.current;
    if (!c || !ready) return;
    let shot: Shot;
    if (view === "floor" && level !== null) shot = floorShot(tower, level);
    else if (level !== null) shot = levelShot(tower, level);
    else shot = overviewShot();
    const { width, height } = sizeRef.current;
    const [px, py, pz, tx, ty, tz] = fit(shot, width / Math.max(1, height));
    c.smoothTime = introDone.current ? 0.75 : 1.6;
    c.setLookAt(px, py, pz, tx, ty, tz, true);
    // On desktop the floor picker covers the right edge: shift the framing so the
    // subject sits in the middle of the visible area instead of behind the panel.
    const desktop = width > 900;
    if (desktop && level !== null) {
      const dist = Math.hypot(px - tx, py - ty, pz - tz);
      const fov = ((camera as THREE.PerspectiveCamera).fov * Math.PI) / 180;
      const worldPerPx = (2 * dist * Math.tan(fov / 2)) / height;
      c.setFocalOffset(172 * worldPerPx, 0, 0, true);
    } else {
      c.setFocalOffset(0, 0, 0, true);
    }
    introDone.current = true;
    lastInteraction.current = performance.now();
  }, [view, tower, level, ready, camera]);

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const mark = () => {
      lastInteraction.current = performance.now();
      c.smoothTime = 0.25;
    };
    c.addEventListener("controlstart", mark);
    return () => c.removeEventListener("controlstart", mark);
  }, []);

  // Gentle idle orbit on the overview after a few seconds without input.
  useFrame((_, dt) => {
    const c = controls.current;
    if (!c || !ready) return;
    const s = useStore.getState();
    const idle = performance.now() - lastInteraction.current > 6000;
    if (idle && s.view === "building" && s.level === null && !s.hoverLevel && !s.planUnit && !s.booking.open) {
      c.azimuthAngle += dt * 0.035;
    }
  });

  return (
    <CameraControls
      ref={controls}
      makeDefault
      minDistance={10}
      maxDistance={340}
      maxPolarAngle={Math.PI / 2 - 0.06}
      dollySpeed={0.6}
      truckSpeed={1.2}
      draggingSmoothTime={0.12}
    />
  );
}
