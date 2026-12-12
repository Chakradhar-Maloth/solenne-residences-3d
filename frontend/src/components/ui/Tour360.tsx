"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { TOUR_ROOMS, TOWERS, type TourRoomId } from "@/lib/data";
import { bookingContextFor, useStore } from "@/lib/store";
import { CloseButton, Modal } from "./Modal";

function useIsSmall() {
  const [small, setSmall] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 900px)");
    const update = () => setSmall(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return small;
}

function Panorama({ src, yaw }: { src: string; yaw: number }) {
  const texture = useTexture(src);
  useMemo(() => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.minFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
  }, [texture]);

  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((_, dt) => {
    if (mat.current && mat.current.opacity < 1) mat.current.opacity = Math.min(1, mat.current.opacity + dt * 2.5);
  });

  return (
    <mesh scale={[-1, 1, 1]} rotation-y={yaw}>
      <sphereGeometry args={[100, 64, 40]} />
      <meshBasicMaterial ref={mat} map={texture} side={THREE.DoubleSide} transparent opacity={0} toneMapped={false} />
    </mesh>
  );
}

/** Mouse wheel and pinch change the field of view (zooming the view, not moving the camera). */
function FovZoom() {
  const { camera, gl } = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const el = gl.domElement;
    const clamp = (v: number) => Math.min(90, Math.max(35, v));
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      cam.fov = clamp(cam.fov + e.deltaY * 0.03);
      cam.updateProjectionMatrix();
    };
    let pinch = 0;
    const dist = (t: TouchList) => Math.hypot(t[0]!.clientX - t[1]!.clientX, t[0]!.clientY - t[1]!.clientY);
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) pinch = dist(e.touches);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinch) {
        const d = dist(e.touches);
        cam.fov = clamp(cam.fov * (pinch / d));
        cam.updateProjectionMatrix();
        pinch = d;
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: true });
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
    };
  }, [camera, gl]);
  return null;
}

function Spinner() {
  return (
    <div className="tour__loading" role="status">
      <span className="spinner" aria-hidden />
      Loading room…
    </div>
  );
}

export function Tour360() {
  const open = useStore((s) => s.tourOpen);
  const setTourOpen = useStore((s) => s.setTourOpen);
  const apt = useStore((s) => s.planUnit);
  const openBooking = useStore((s) => s.openBooking);
  const small = useIsSmall();
  const [roomId, setRoomId] = useState<TourRoomId>("living");
  const [loaded, setLoaded] = useState<Record<string, boolean>>({});
  const [interacted, setInteracted] = useState(false);

  const room = TOUR_ROOMS.find((r) => r.id === roomId)!;
  const src = small ? room.srcMobile : room.src;

  // Preload the other rooms once the first is visible.
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => TOUR_ROOMS.forEach((r) => useTexture.preload(small ? r.srcMobile : r.src)), 1200);
    return () => clearTimeout(t);
  }, [open, small]);

  useEffect(() => {
    if (open) setInteracted(false);
  }, [open]);

  return (
    <Modal open={open} onClose={() => setTourOpen(false)} label="360° room tour" variant="full" className="tour">
      <div className="tour__canvas" onPointerDown={() => setInteracted(true)}>
        <Canvas
          camera={{ fov: 75, near: 0.1, far: 500, position: [0, 0, 0.1] }}
          dpr={[1, 1.75]}
          gl={{ antialias: false }}
          onCreated={() => setLoaded((l) => ({ ...l, canvas: true }))}
        >
          <Suspense fallback={null}>
            <Panorama key={src} src={src} yaw={room.yaw} />
            <LoadedFlag key={`f-${src}`} onLoad={() => setLoaded((l) => ({ ...l, [src]: true }))} />
          </Suspense>
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            enableDamping
            dampingFactor={0.08}
            rotateSpeed={-0.35}
            autoRotate={!interacted}
            autoRotateSpeed={-0.35}
            target={[0, 0, 0]}
          />
          <FovZoom />
        </Canvas>
        {!loaded[src] && <Spinner />}
      </div>

      <div className="tour__top">
        <div>
          <span className="eyebrow">
            360° tour{apt ? ` · ${TOWERS[apt.tower].name} · Residence ${apt.id}` : " · Show apartment"}
          </span>
          <h2 className="tour__title">{room.name}</h2>
          <p className="tour__blurb">{room.blurb}</p>
        </div>
        <CloseButton onClick={() => setTourOpen(false)} label="Close tour" />
      </div>

      <div className={`tour__hint${interacted ? " is-hidden" : ""}`} aria-hidden>
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3">
          <path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11.5v-2a1.5 1.5 0 0 1 3 0V12M14 10.5a1.5 1.5 0 0 1 3 0V12M17 11.5a1.5 1.5 0 0 1 3 0V16a6 6 0 0 1-6 6h-2a6 6 0 0 1-5.2-3L4.5 15a1.5 1.5 0 0 1 2.6-1.5L8 15" />
        </svg>
        Drag to look around
      </div>

      <div className="tour__bottom">
        <div className="tour__tabs" role="tablist" aria-label="Rooms">
          {TOUR_ROOMS.map((r) => (
            <button
              key={r.id}
              role="tab"
              aria-selected={r.id === roomId}
              className={`tour__tab${r.id === roomId ? " is-active" : ""}`}
              onClick={() => setRoomId(r.id)}
            >
              {r.name}
            </button>
          ))}
        </div>
        <div className="tour__footer">
          <span className="tour__credit">
            Representative interior · Photo: {room.credit}
          </span>
          <button
            className="btn btn--gold btn--sm"
            onClick={() => openBooking("viewing", apt ? bookingContextFor(apt) : undefined)}
          >
            Book a viewing
          </button>
        </div>
      </div>
    </Modal>
  );
}

function LoadedFlag({ onLoad }: { onLoad: () => void }) {
  const ref = useRef(onLoad);
  ref.current = onLoad;
  useEffect(() => {
    ref.current();
  }, []);
  return null;
}
