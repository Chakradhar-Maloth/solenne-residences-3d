"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import {
  COMMON_AREAS,
  CORE_RECT,
  PLATE,
  TOWERS,
  apartmentsOn,
  isPenthouseLevel,
  levelBaseY,
  rectToPlate,
  type Apartment,
  type Rect,
  type RoomKind,
  type Status,
  type TowerId,
} from "@/lib/data";
import { useStore } from "@/lib/store";

const ROOM_COLORS: Record<RoomKind, string> = {
  living: "#d9bf98",
  bed: "#cfb08a",
  kitchen: "#e5e0d6",
  bath: "#cfd8dc",
  circulation: "#e2d6c3",
  study: "#cdb18e",
  storage: "#dcd3c4",
};

export const STATUS_COLORS: Record<Status, string> = {
  available: "#5fbf8f",
  reserved: "#e0a84f",
  sold: "#8a8f98",
};

/** Plate (x right, y = z down) to the group's local XZ, centred on the plate. */
const px = (x: number) => x - PLATE.width / 2;
const pz = (z: number) => z - PLATE.depth / 2;

interface WallSeg {
  x: number;
  z: number;
  len: number;
  vertical: boolean;
  thick: number;
  height: number;
}

function rectWalls(r: Rect, thick: number, height: number): WallSeg[] {
  return [
    { x: r.x + r.w / 2, z: r.y, len: r.w + thick, vertical: false, thick, height },
    { x: r.x + r.w / 2, z: r.y + r.h, len: r.w + thick, vertical: false, thick, height },
    { x: r.x, z: r.y + r.h / 2, len: r.h, vertical: true, thick, height },
    { x: r.x + r.w, z: r.y + r.h / 2, len: r.h, vertical: true, thick, height },
  ];
}

interface Furniture {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  color: string;
}

function furnitureFor(kind: RoomKind, r: Rect): Furniture[] {
  const cx = r.x + r.w / 2;
  const cz = r.y + r.h / 2;
  const alongX = r.w >= r.h;
  switch (kind) {
    case "bed":
      return [
        { x: cx, z: cz, w: alongX ? 2.0 : 1.7, d: alongX ? 1.7 : 2.0, h: 0.5, color: "#f4f1ea" },
        { x: cx, z: cz, w: alongX ? 2.6 : 2.2, d: alongX ? 2.2 : 2.6, h: 0.02, color: "#b9a487" },
      ];
    case "living":
      return [
        { x: cx - (alongX ? r.w * 0.18 : 0), z: cz + (alongX ? 0 : r.h * 0.18), w: alongX ? 0.9 : 2.6, d: alongX ? 2.6 : 0.9, h: 0.75, color: "#6f6a64" },
        { x: cx + (alongX ? r.w * 0.12 : 0), z: cz - (alongX ? 0 : r.h * 0.12), w: 1.1, d: 0.6, h: 0.4, color: "#8b6c4f" },
        { x: cx, z: cz, w: Math.min(3.2, r.w * 0.6), d: Math.min(2.4, r.h * 0.6), h: 0.02, color: "#c9b79b" },
      ];
    case "kitchen":
      return [{ x: cx, z: cz, w: alongX ? Math.min(2.4, r.w * 0.6) : 0.9, d: alongX ? 0.9 : Math.min(2.4, r.h * 0.6), h: 0.9, color: "#f2efe9" }];
    case "bath":
      return [{ x: cx, z: cz, w: Math.min(1.6, r.w * 0.6), d: 0.75, h: 0.55, color: "#ffffff" }];
    case "study":
      return [{ x: cx, z: cz, w: 1.4, d: 0.7, h: 0.75, color: "#8b6c4f" }];
    default:
      return [];
  }
}

export function FloorPlate() {
  const view = useStore((s) => s.view);
  const tower = useStore((s) => s.tower);
  const level = useStore((s) => s.level);
  if (view !== "floor" || level === null) return null;
  return <Plate key={`${tower}-${level}`} tower={tower} level={level} />;
}

function Plate({ tower, level }: { tower: TowerId; level: number }) {
  const apartments = useMemo(() => apartmentsOn(tower, level), [tower, level]);
  const [tx, , tz] = TOWERS[tower].position;
  const y = levelBaseY(level) + 0.36;
  const penthouse = isPenthouseLevel(tower, level);
  const group = useRef<THREE.Group>(null);

  // Rise-in animation when the plate appears.
  useFrame((_, dt) => {
    if (!group.current) return;
    const g = group.current;
    g.position.y += (y - g.position.y) * (1 - Math.exp(-dt * 6));
    const s = g.scale.x + (1 - g.scale.x) * (1 - Math.exp(-dt * 6));
    g.scale.set(s, 1, s);
  });

  // Rooms, walls and furniture in plate coordinates.
  const { rooms, walls, furniture, balconies } = useMemo(() => {
    const rooms: { rect: Rect; color: string }[] = [];
    const walls: WallSeg[] = [];
    const furniture: Furniture[] = [];
    const balconies: Rect[] = [];
    for (const apt of apartments) {
      for (const room of apt.type.rooms) {
        const pr = rectToPlate(apt.placement, room.rect);
        rooms.push({ rect: pr, color: ROOM_COLORS[room.kind] });
        walls.push(...rectWalls(pr, 0.1, 1.05));
        furniture.push(...furnitureFor(room.kind, pr));
      }
      for (const f of apt.type.footprint) walls.push(...rectWalls(rectToPlate(apt.placement, f), 0.26, 1.35));
      for (const b of apt.type.balconyRects) balconies.push(rectToPlate(apt.placement, b));
    }
    walls.push(...rectWalls(CORE_RECT, 0.3, 2.6));
    return { rooms, walls, furniture, balconies };
  }, [apartments]);

  const wallMesh = useRef<THREE.InstancedMesh>(null);
  const furnMesh = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    walls.forEach((w, i) => {
      v.set(px(w.x), w.height / 2, pz(w.z));
      s.set(w.vertical ? w.thick : w.len, w.height, w.vertical ? w.len : w.thick);
      wallMesh.current!.setMatrixAt(i, m.compose(v, q, s));
    });
    wallMesh.current!.instanceMatrix.needsUpdate = true;
    wallMesh.current!.computeBoundingSphere();

    const c = new THREE.Color();
    furniture.forEach((f, i) => {
      v.set(px(f.x), f.h / 2 + 0.02, pz(f.z));
      s.set(f.w, f.h, f.d);
      furnMesh.current!.setMatrixAt(i, m.compose(v, q, s));
      furnMesh.current!.setColorAt(i, c.set(f.color));
    });
    furnMesh.current!.instanceMatrix.needsUpdate = true;
    if (furnMesh.current!.instanceColor) furnMesh.current!.instanceColor.needsUpdate = true;
    furnMesh.current!.computeBoundingSphere();
  }, [walls, furniture]);

  const common = penthouse ? COMMON_AREAS.penthouse : COMMON_AREAS.typical;

  return (
    <group ref={group} position={[tx, y - 3, tz]} scale={[0.96, 1, 0.96]}>
      {rooms.map(({ rect, color }, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[px(rect.x + rect.w / 2), 0.01, pz(rect.y + rect.h / 2)]} receiveShadow>
          <planeGeometry args={[rect.w, rect.h]} />
          <meshStandardMaterial color={color} roughness={0.8} />
        </mesh>
      ))}
      {balconies.map((b, i) => (
        <mesh key={`b${i}`} rotation-x={-Math.PI / 2} position={[px(b.x + b.w / 2), -0.05, pz(b.y + b.h / 2)]} receiveShadow>
          <planeGeometry args={[b.w, b.h]} />
          <meshStandardMaterial color="#9c7f5f" roughness={0.85} />
        </mesh>
      ))}
      {common.map((c, i) => (
        <mesh key={`c${i}`} rotation-x={-Math.PI / 2} position={[px(c.x + c.w / 2), 0.005, pz(c.y + c.h / 2)]} receiveShadow>
          <planeGeometry args={[c.w, c.h]} />
          <meshStandardMaterial color="#bfb6a6" roughness={0.9} />
        </mesh>
      ))}
      {/* Lift core */}
      <mesh position={[px(CORE_RECT.x + CORE_RECT.w / 2), 1.3, pz(CORE_RECT.y + CORE_RECT.h / 2)]} castShadow>
        <boxGeometry args={[CORE_RECT.w - 0.4, 2.6, CORE_RECT.h - 0.4]} />
        <meshStandardMaterial color="#59564f" roughness={0.8} />
      </mesh>
      <Html
        position={[px(CORE_RECT.x + CORE_RECT.w / 2), 2.8, pz(CORE_RECT.y + CORE_RECT.h / 2)]}
        center
        zIndexRange={[10, 0]}
        style={{ pointerEvents: "none" }}
      >
        <div className="plate-core-label">Lifts &amp; stairs</div>
      </Html>

      <instancedMesh ref={wallMesh} args={[undefined, undefined, walls.length]} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#f6f3ec" roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={furnMesh} args={[undefined, undefined, furniture.length]} castShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>

      {apartments.map((apt) => (
        <UnitHitArea key={apt.id} apt={apt} />
      ))}
    </group>
  );
}

/** Transparent availability overlay that receives hover / tap for one apartment. */
function UnitHitArea({ apt }: { apt: Apartment }) {
  const hoverUnit = useStore((s) => s.hoverUnit);
  const pinnedUnit = useStore((s) => s.pinnedUnit);
  const setHoverUnit = useStore((s) => s.setHoverUnit);
  const pinUnit = useStore((s) => s.pinUnit);
  const active = hoverUnit === apt.id || pinnedUnit === apt.id;

  const rects = useMemo(() => apt.type.footprint.map((f) => rectToPlate(apt.placement, f)), [apt]);
  const labelRect = rects[0]!;
  const mats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);

  useFrame(({ clock }) => {
    const base = apt.status === "sold" ? 0.34 : apt.status === "reserved" ? 0.16 : 0.1;
    const target = active ? 0.34 + Math.sin(clock.elapsedTime * 4) * 0.06 : base;
    mats.current.forEach((m) => {
      if (!m) return;
      m.opacity += (target - m.opacity) * 0.2;
      m.color.set(active ? "#f0c46e" : STATUS_COLORS[apt.status]);
    });
  });

  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHoverUnit(apt.id);
    document.body.style.cursor = "pointer";
  };
  const onOut = () => {
    if (useStore.getState().hoverUnit === apt.id) setHoverUnit(null);
    document.body.style.cursor = "";
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return;
    pinUnit(apt.id);
  };

  return (
    <group>
      {rects.map((r, i) => (
        <mesh
          key={i}
          rotation-x={-Math.PI / 2}
          position={[px(r.x + r.w / 2), 1.45, pz(r.y + r.h / 2)]}
          onPointerOver={onOver}
          onPointerOut={onOut}
          onClick={onClick}
        >
          <planeGeometry args={[r.w - 0.1, r.h - 0.1]} />
          <meshBasicMaterial
            ref={(m) => {
              mats.current[i] = m;
            }}
            color={STATUS_COLORS[apt.status]}
            transparent
            opacity={0.1}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
      <Html
        position={[px(labelRect.x + labelRect.w / 2), 2.2, pz(labelRect.y + labelRect.h / 2)]}
        center
        zIndexRange={[12, 0]}
        style={{ pointerEvents: "none" }}
      >
        <div className={`unit-pill unit-pill--${apt.status}${active ? " is-active" : ""}`}>
          <b>{apt.placement.code}</b>
          <span>{apt.type.name}</span>
        </div>
      </Html>
    </group>
  );
}
