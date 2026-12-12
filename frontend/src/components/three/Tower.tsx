"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Edges, Html } from "@react-three/drei";
import * as THREE from "three";
import {
  FLOOR_HEIGHT,
  PLATE,
  PODIUM_HEIGHT,
  TOWERS,
  levelBaseY,
  levelSummary,
  towerHeight,
  type TowerId,
} from "@/lib/data";
import { useStore } from "@/lib/store";
import { lightingRuntime } from "./Lighting";

const W = PLATE.width;
const D = PLATE.depth;

/** Seeded PRNG so every visitor sees the same lit windows. */
function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Canvas textures for the curtain wall: a daytime glass pattern and a night-time window-glow map. */
function makeFacadeTextures(levels: number, seed: number) {
  const cols = 18;
  const cellW = 32;
  const cellH = 32;
  const rand = mulberry32(seed);

  const glow = document.createElement("canvas");
  glow.width = cols * cellW;
  glow.height = levels * cellH;
  const g = glow.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, glow.width, glow.height);

  const glass = document.createElement("canvas");
  glass.width = glow.width;
  glass.height = glow.height;
  const c = glass.getContext("2d")!;

  for (let row = 0; row < levels; row++) {
    for (let col = 0; col < cols; col++) {
      const x = col * cellW;
      const y = row * cellH;
      // Glass panel with a slight random tint variation.
      const shade = 150 + Math.floor(rand() * 40);
      c.fillStyle = `rgb(${shade - 30},${shade - 8},${shade + 18})`;
      c.fillRect(x, y, cellW, cellH);
      // Spandrel band at the slab line and a thin mullion.
      c.fillStyle = "rgba(40,48,58,0.85)";
      c.fillRect(x, y + cellH - 5, cellW, 5);
      c.fillStyle = "rgba(210,205,190,0.55)";
      c.fillRect(x, y, 1.5, cellH);

      const lit = rand();
      if (lit < 0.42) {
        const warm = rand();
        g.fillStyle = warm < 0.75 ? `rgb(255,${190 + Math.floor(rand() * 40)},${110 + Math.floor(rand() * 50)})` : "rgb(215,230,255)";
        g.globalAlpha = 0.55 + rand() * 0.45;
        g.fillRect(x + 2, y + 2, cellW - 4, cellH - 8);
        g.globalAlpha = 1;
      }
    }
  }

  const map = new THREE.CanvasTexture(glass);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const emissiveMap = new THREE.CanvasTexture(glow);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  // Canvas row 0 is the top of the image; flipY keeps it that way, so invert rows to match levels.
  map.flipY = emissiveMap.flipY = true;
  return { map, emissiveMap };
}

interface TowerProps {
  id: TowerId;
}

export function Tower({ id }: TowerProps) {
  const tower = TOWERS[id];
  const H = tower.levels * FLOOR_HEIGHT;
  const top = towerHeight(tower);
  const [tx, , tz] = tower.position;

  const view = useStore((s) => s.view);
  const selectedTower = useStore((s) => s.tower);
  const level = useStore((s) => s.level);
  const setHoverLevel = useStore((s) => s.setHoverLevel);
  const selectLevel = useStore((s) => s.selectLevel);

  const isSectioned = view === "floor" && selectedTower === id && level !== null;
  const clipTarget = isSectioned ? levelBaseY(level!) + 1.55 : top + 40;

  // ----- materials (own instances per tower so each has its own section plane)
  const clip = useMemo(() => new THREE.Plane(new THREE.Vector3(0, -1, 0), top + 40), [top]);
  const { glass, slab, fin, rail, crown } = useMemo(() => {
    const { map, emissiveMap } = makeFacadeTextures(tower.levels, id === "sol" ? 7 : 19);
    const clippingPlanes = [clip];
    return {
      glass: new THREE.MeshStandardMaterial({
        map,
        color: "#a9bccc",
        metalness: 0.75,
        roughness: 0.12,
        emissive: "#ffd7a0",
        emissiveMap,
        emissiveIntensity: 0,
        envMapIntensity: 1.4,
        side: THREE.DoubleSide,
        clippingPlanes,
        clipShadows: true,
      }),
      slab: new THREE.MeshStandardMaterial({ color: "#ece6da", roughness: 0.65, clippingPlanes, clipShadows: true }),
      fin: new THREE.MeshStandardMaterial({ color: "#c7b08a", metalness: 0.6, roughness: 0.35, clippingPlanes, clipShadows: true }),
      rail: new THREE.MeshStandardMaterial({
        color: "#cfe3ef",
        transparent: true,
        opacity: 0.35,
        metalness: 0.3,
        roughness: 0.05,
        depthWrite: false,
        clippingPlanes,
      }),
      crown: new THREE.MeshStandardMaterial({
        color: "#c7b08a",
        metalness: 0.6,
        roughness: 0.3,
        emissive: "#ffcf8f",
        emissiveIntensity: 0,
        clippingPlanes,
      }),
    };
  }, [clip, id, tower.levels]);

  useEffect(
    () => () => {
      [glass, slab, fin, rail, crown].forEach((m) => m.dispose());
      glass.map?.dispose();
      glass.emissiveMap?.dispose();
    },
    [glass, slab, fin, rail, crown],
  );

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-dt * 3);
    clip.constant += (clipTarget - clip.constant) * k;
    glass.emissiveIntensity = lightingRuntime.windows;
    crown.emissiveIntensity = lightingRuntime.lamps * 0.6;
  });

  // ----- instanced slabs, balconies, rails and fins
  const slabs = useRef<THREE.InstancedMesh>(null);
  const balconies = useRef<THREE.InstancedMesh>(null);
  const rails = useRef<THREE.InstancedMesh>(null);
  const fins = useRef<THREE.InstancedMesh>(null);

  const balconySpecs = useMemo(() => {
    // [centre x, centre z offset sign, length]
    const specs: { x: number; side: -1 | 1; len: number }[] = [];
    specs.push({ x: -5, side: -1, len: 26 }); // north, wraps 01 + 02
    specs.push({ x: 13, side: -1, len: 10 }); // north, 03
    specs.push({ x: -11, side: 1, len: 14 }); // south, 05
    specs.push({ x: 11, side: 1, len: 14 }); // south, 04
    return specs;
  }, []);

  const finPositions = useMemo(() => {
    const pts: [number, number, number, number][] = []; // x, z, rotY, depth
    for (let x = -W / 2 + 1.2; x <= W / 2 - 1.2; x += 2.4) {
      pts.push([x, -D / 2 + 0.05, 0, 0.55]);
      pts.push([x, D / 2 - 0.05, 0, 0.55]);
    }
    for (let z = -D / 2 + 1.25; z <= D / 2 - 1.25; z += 2.5) {
      pts.push([-W / 2 + 0.05, z, Math.PI / 2, 0.55]);
      pts.push([W / 2 - 0.05, z, Math.PI / 2, 0.55]);
    }
    return pts;
  }, []);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();

    if (slabs.current) {
      for (let i = 0; i <= tower.levels; i++) {
        const y = PODIUM_HEIGHT + i * FLOOR_HEIGHT + 0.175;
        slabs.current.setMatrixAt(i, m.compose(p.set(0, y, 0), q.identity(), s.set(1, 1, 1)));
      }
      slabs.current.instanceMatrix.needsUpdate = true;
      slabs.current.computeBoundingSphere();
    }

    if (balconies.current && rails.current) {
      let i = 0;
      for (let lv = 1; lv <= tower.levels; lv++) {
        const y = levelBaseY(lv);
        for (const b of balconySpecs) {
          const z = b.side * (D / 2 + 0.9);
          balconies.current.setMatrixAt(i, m.compose(p.set(b.x, y + 0.1, z), q.identity(), s.set(b.len, 1, 1)));
          rails.current.setMatrixAt(
            i,
            m.compose(p.set(b.x, y + 0.75, b.side * (D / 2 + 1.75)), q.identity(), s.set(b.len, 1, 1)),
          );
          i++;
        }
      }
      balconies.current.instanceMatrix.needsUpdate = true;
      rails.current.instanceMatrix.needsUpdate = true;
      balconies.current.computeBoundingSphere();
      rails.current.computeBoundingSphere();
    }

    if (fins.current) {
      finPositions.forEach(([x, z, rot], i) => {
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot);
        fins.current!.setMatrixAt(i, m.compose(p.set(x, PODIUM_HEIGHT + H / 2, z), q, s.set(1, 1, 1)));
      });
      fins.current.instanceMatrix.needsUpdate = true;
      fins.current.computeBoundingSphere();
    }
  }, [tower.levels, balconySpecs, finPositions, H]);

  // ----- interaction: work out the level from the hit height
  const levelFromEvent = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    const lv = Math.floor((e.point.y - PODIUM_HEIGHT) / FLOOR_HEIGHT) + 1;
    return Math.min(tower.levels, Math.max(1, lv));
  };

  const interactive = view === "building";
  const handlers = interactive
    ? {
        onPointerMove: (e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          const lv = levelFromEvent(e);
          const h = useStore.getState().hoverLevel;
          if (!h || h.tower !== id || h.level !== lv) setHoverLevel({ tower: id, level: lv });
          document.body.style.cursor = "pointer";
        },
        onPointerOut: () => {
          setHoverLevel(null);
          document.body.style.cursor = "";
        },
        onClick: (e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          if (e.delta > 6) return; // ignore drags
          selectLevel(id, levelFromEvent(e));
        },
      }
    : {};

  const balconyCount = tower.levels * balconySpecs.length;

  return (
    <group position={[tx, 0, tz]}>
      {/* Curtain wall */}
      <mesh
        position={[0, PODIUM_HEIGHT + H / 2, 0]}
        material={glass}
        castShadow
        receiveShadow
        {...handlers}
      >
        <boxGeometry args={[W - 0.6, H, D - 0.6]} />
      </mesh>

      <instancedMesh ref={slabs} args={[undefined, undefined, tower.levels + 1]} material={slab} castShadow receiveShadow>
        <boxGeometry args={[W + 0.4, 0.35, D + 0.4]} />
      </instancedMesh>

      <instancedMesh ref={balconies} args={[undefined, undefined, balconyCount]} material={slab} castShadow receiveShadow>
        <boxGeometry args={[1, 0.2, 1.8]} />
      </instancedMesh>

      <instancedMesh ref={rails} args={[undefined, undefined, balconyCount]} material={rail}>
        <boxGeometry args={[1, 1.1, 0.05]} />
      </instancedMesh>

      <instancedMesh ref={fins} args={[undefined, undefined, finPositions.length]} material={fin} castShadow>
        <boxGeometry args={[0.16, H, 0.55]} />
      </instancedMesh>

      {/* Crown: an open frame that glows at night */}
      <group position={[0, top, 0]}>
        <mesh position={[0, 2.6, -D / 2 + 0.2]} material={crown} castShadow>
          <boxGeometry args={[W + 0.4, 5.2, 0.4]} />
        </mesh>
        <mesh position={[0, 2.6, D / 2 - 0.2]} material={crown} castShadow>
          <boxGeometry args={[W + 0.4, 5.2, 0.4]} />
        </mesh>
        <mesh position={[-W / 2 + 0.2, 2.6, 0]} material={crown} castShadow>
          <boxGeometry args={[0.4, 5.2, D]} />
        </mesh>
        <mesh position={[W / 2 - 0.2, 2.6, 0]} material={crown} castShadow>
          <boxGeometry args={[0.4, 5.2, D]} />
        </mesh>
        <mesh position={[0, 1.6, 2]} material={slab} castShadow>
          <boxGeometry args={[10, 3.2, 7]} />
        </mesh>
      </group>

      <FloorHighlights id={id} />
    </group>
  );
}

/** Glowing band for the hovered / selected floor, plus the 3D label with "View floor plan". */
function FloorHighlights({ id }: { id: TowerId }) {
  const view = useStore((s) => s.view);
  const tower = useStore((s) => s.tower);
  const level = useStore((s) => s.level);
  const hover = useStore((s) => s.hoverLevel);
  const enterFloor = useStore((s) => s.enterFloor);
  const selectLevel = useStore((s) => s.selectLevel);

  const selectedHere = view === "building" && tower === id && level !== null ? level : null;
  const hoverHere = view === "building" && hover?.tower === id && hover.level !== selectedHere ? hover.level : null;

  const selMat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    if (selMat.current) selMat.current.opacity = 0.32 + Math.sin(clock.elapsedTime * 3) * 0.1;
  });

  const summary = selectedHere !== null ? levelSummary(id, selectedHere) : null;

  return (
    <>
      {hoverHere !== null && (
        <group position={[0, levelBaseY(hoverHere) + FLOOR_HEIGHT / 2, 0]}>
          <mesh raycast={() => null}>
            <boxGeometry args={[W + 0.9, FLOOR_HEIGHT - 0.2, D + 0.9]} />
            <meshBasicMaterial color="#f3dcae" transparent opacity={0.22} depthWrite={false} toneMapped={false} />
            <Edges color="#fff1d0" />
          </mesh>
          <Html position={[W / 2 + 1, 0, D / 2 + 1]} center={false} zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
            <div className="floor-tip">Level {hoverHere}</div>
          </Html>
        </group>
      )}

      {selectedHere !== null && summary && (
        <group position={[0, levelBaseY(selectedHere) + FLOOR_HEIGHT / 2, 0]}>
          <mesh raycast={() => null}>
            <boxGeometry args={[W + 1.1, FLOOR_HEIGHT - 0.1, D + 1.1]} />
            <meshBasicMaterial ref={selMat} color="#e8b866" transparent opacity={0.35} depthWrite={false} toneMapped={false} />
            <Edges color="#ffe3a8" lineWidth={2} />
          </mesh>
          <Html
            position={id === "sol" ? [-W / 2 - 1, 0, D / 2 + 1] : [W / 2 + 1, 0, D / 2 + 1]}
            zIndexRange={[30, 0]}
            className={`floor-label-anchor ${id === "sol" ? "left" : "right"}`}
          >
            <div className="floor-label">
              <span className="floor-label__tower">{TOWERS[id].name}</span>
              <strong className="floor-label__level">Level {selectedHere}</strong>
              <span className="floor-label__meta">
                {summary.penthouse ? "Sky penthouse level · " : ""}
                {summary.available} of {summary.total} available
              </span>
              <div className="floor-label__actions">
                <button className="btn btn--gold btn--sm" onClick={enterFloor}>
                  View floor plan
                </button>
                <button className="btn btn--ghost btn--sm" aria-label="Clear selection" onClick={() => selectLevel(id, null)}>
                  ✕
                </button>
              </div>
            </div>
          </Html>
        </group>
      )}
    </>
  );
}
