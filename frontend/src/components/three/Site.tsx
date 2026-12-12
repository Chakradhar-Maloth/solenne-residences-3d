"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PODIUM_HEIGHT } from "@/lib/data";
import { lightingRuntime } from "./Lighting";

function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const WATER_EDGE = -72;

interface TreeSpec {
  x: number;
  y: number;
  z: number;
  s: number;
  hue: number;
}

function useTrees(): TreeSpec[] {
  return useMemo(() => {
    const rand = mulberry32(42);
    const t: TreeSpec[] = [];
    const add = (x: number, z: number, y = 0, s = 1) =>
      t.push({ x, y, z, s: s * (0.8 + rand() * 0.5), hue: rand() });

    // Boulevard along the south road and the promenade.
    for (let x = -150; x <= 150; x += 9) {
      add(x, 66);
      add(x + 4, 80);
    }
    for (let x = -150; x <= 150; x += 12) add(x, WATER_EDGE + 10, 0, 0.9);
    // Side streets.
    for (let z = -60; z <= 60; z += 10) {
      add(-92, z);
      add(92, z);
    }
    // Garden lawns south of the towers.
    for (let i = 0; i < 40; i++) {
      const x = -60 + rand() * 120;
      const z = 36 + rand() * 22;
      if (Math.abs(x + 20) < 9 && Math.abs(z - 46) < 9) continue; // fountain
      add(x, z, 0, 1.1);
    }
    // West and east gardens.
    for (let i = 0; i < 18; i++) add(-56 - rand() * 26, -50 + rand() * 80);
    for (let i = 0; i < 18; i++) add(56 + rand() * 26, -50 + rand() * 80);
    // Podium roof gardens.
    for (let x = -46; x <= -8; x += 6) add(x, -27, PODIUM_HEIGHT + 0.5, 0.6);
    for (let x = 8; x <= 46; x += 6) add(x, -9.5, PODIUM_HEIGHT + 0.5, 0.6);
    return t;
  }, []);
}

function Trees() {
  const trees = useTrees();
  const trunks = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const c = new THREE.Color();
    trees.forEach((t, i) => {
      trunks.current!.setMatrixAt(
        i,
        m.compose(new THREE.Vector3(t.x, t.y + 1.4 * t.s, t.z), q, new THREE.Vector3(t.s, t.s, t.s)),
      );
      q.setFromEuler(new THREE.Euler(0, t.hue * 6, 0));
      crowns.current!.setMatrixAt(
        i,
        m.compose(new THREE.Vector3(t.x, t.y + 4.2 * t.s, t.z), q, new THREE.Vector3(t.s * 1.1, t.s * 1.25, t.s * 1.1)),
      );
      q.identity();
      c.setHSL(0.24 + t.hue * 0.08, 0.32 + t.hue * 0.15, 0.3 + t.hue * 0.1);
      crowns.current!.setColorAt(i, c);
    });
    trunks.current!.instanceMatrix.needsUpdate = true;
    crowns.current!.instanceMatrix.needsUpdate = true;
    if (crowns.current!.instanceColor) crowns.current!.instanceColor.needsUpdate = true;
    trunks.current!.computeBoundingSphere();
    crowns.current!.computeBoundingSphere();
  }, [trees]);

  return (
    <>
      <instancedMesh ref={trunks} args={[undefined, undefined, trees.length]} castShadow>
        <cylinderGeometry args={[0.18, 0.26, 2.8, 6]} />
        <meshStandardMaterial color="#6b5440" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={crowns} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
        <icosahedronGeometry args={[2.4, 1]} />
        <meshStandardMaterial roughness={0.85} flatShading />
      </instancedMesh>
    </>
  );
}

function Lamps() {
  const positions = useMemo(() => {
    const p: [number, number][] = [];
    for (let x = -140; x <= 140; x += 16) {
      p.push([x, WATER_EDGE + 4]);
      p.push([x + 8, 61]);
    }
    for (let z = -50; z <= 50; z += 14) {
      p.push([-86, z]);
      p.push([86, z]);
    }
    return p;
  }, []);
  const poles = useRef<THREE.InstancedMesh>(null);
  const heads = useRef<THREE.InstancedMesh>(null);
  const headMat = useRef<THREE.MeshStandardMaterial>(null);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    positions.forEach(([x, z], i) => {
      poles.current!.setMatrixAt(i, m.makeTranslation(x, 2.2, z));
      heads.current!.setMatrixAt(i, m.makeTranslation(x, 4.5, z));
    });
    poles.current!.instanceMatrix.needsUpdate = true;
    heads.current!.instanceMatrix.needsUpdate = true;
    poles.current!.computeBoundingSphere();
    heads.current!.computeBoundingSphere();
  }, [positions]);

  useFrame(() => {
    if (headMat.current) headMat.current.emissiveIntensity = lightingRuntime.lamps * 1.6;
  });

  return (
    <>
      <instancedMesh ref={poles} args={[undefined, undefined, positions.length]}>
        <cylinderGeometry args={[0.07, 0.09, 4.4, 5]} />
        <meshStandardMaterial color="#2d2c2a" metalness={0.6} roughness={0.5} />
      </instancedMesh>
      <instancedMesh ref={heads} args={[undefined, undefined, positions.length]}>
        <sphereGeometry args={[0.28, 8, 6]} />
        <meshStandardMaterial ref={headMat} color="#fff4dc" emissive="#ffd99a" emissiveIntensity={0} toneMapped={false} />
      </instancedMesh>
    </>
  );
}

/** Low-poly surrounding city so the towers have scale. */
function Context() {
  const blocks = useMemo(() => {
    const rand = mulberry32(7);
    const b: { x: number; z: number; w: number; d: number; h: number }[] = [];
    let guard = 0;
    while (b.length < 70 && guard++ < 2000) {
      const angle = rand() * Math.PI * 2;
      const radius = 140 + rand() * 260;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      if (z < WATER_EDGE + 20 && z > -330) continue; // keep the bay open
      const w = 14 + rand() * 26;
      const d = 14 + rand() * 26;
      const h = z < -330 ? 20 + rand() * 70 : 8 + rand() * (radius > 220 ? 55 : 28);
      b.push({ x, z, w, d, h });
    }
    return b;
  }, []);
  const ref = useRef<THREE.InstancedMesh>(null);
  const mat = useRef<THREE.MeshStandardMaterial>(null);

  // Generic window grid so the neighbours read as buildings rather than blocks.
  const { map, emissiveMap } = useMemo(() => {
    const cols = 8;
    const rows = 12;
    const cw = 16;
    const ch = 16;
    const rand = mulberry32(11);
    const day = document.createElement("canvas");
    const night = document.createElement("canvas");
    day.width = night.width = cols * cw;
    day.height = night.height = rows * ch;
    const d = day.getContext("2d")!;
    const n = night.getContext("2d")!;
    d.fillStyle = "#ffffff";
    d.fillRect(0, 0, day.width, day.height);
    n.fillStyle = "#000";
    n.fillRect(0, 0, night.width, night.height);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        d.fillStyle = "#8d96a0";
        d.fillRect(c * cw + 3, r * ch + 4, cw - 6, ch - 7);
        if (rand() < 0.35) {
          n.fillStyle = rand() < 0.8 ? "#ffd59a" : "#dfe8ff";
          n.fillRect(c * cw + 3, r * ch + 4, cw - 6, ch - 7);
        }
      }
    }
    const map = new THREE.CanvasTexture(day);
    map.colorSpace = THREE.SRGBColorSpace;
    const emissiveMap = new THREE.CanvasTexture(night);
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
    return { map, emissiveMap };
  }, []);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    const rand = mulberry32(3);
    blocks.forEach((bl, i) => {
      m.compose(
        new THREE.Vector3(bl.x, bl.h / 2, bl.z),
        new THREE.Quaternion(),
        new THREE.Vector3(bl.w, bl.h, bl.d),
      );
      ref.current!.setMatrixAt(i, m);
      c.setHSL(0.08 + rand() * 0.05, 0.1, 0.5 + rand() * 0.16);
      ref.current!.setColorAt(i, c);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
    ref.current!.computeBoundingSphere();
  }, [blocks]);

  useFrame(() => {
    if (mat.current) mat.current.emissiveIntensity = lightingRuntime.windows * 0.55;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, blocks.length]} receiveShadow castShadow>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial ref={mat} map={map} emissiveMap={emissiveMap} roughness={0.85} emissive="#ffffff" emissiveIntensity={0} />
    </instancedMesh>
  );
}

function Water() {
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => {
    if (mat.current?.normalMap) {
      mat.current.normalMap.offset.set(clock.elapsedTime * 0.004, clock.elapsedTime * 0.006);
    }
  });
  const normalMap = useMemo(() => {
    // Small procedural ripple normal map.
    const size = 128;
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const nx = Math.sin((x / size) * Math.PI * 8 + Math.sin((y / size) * Math.PI * 4) * 1.5) * 0.5;
        const ny = Math.cos((y / size) * Math.PI * 6 + Math.cos((x / size) * Math.PI * 6) * 1.2) * 0.5;
        const i = (y * size + x) * 4;
        data[i] = 128 + nx * 60;
        data[i + 1] = 128 + ny * 60;
        data[i + 2] = 255;
        data[i + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(data, size, size);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(140, 70);
    tex.needsUpdate = true;
    return tex;
  }, []);

  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, -0.6, WATER_EDGE - 600]} receiveShadow>
      <planeGeometry args={[2400, 1200]} />
      <meshStandardMaterial
        ref={mat}
        color="#2d5873"
        metalness={0.55}
        roughness={0.12}
        normalMap={normalMap}
        normalScale={new THREE.Vector2(0.12, 0.12)}
        envMapIntensity={1.4}
      />
    </mesh>
  );
}

function Pool({ position, size }: { position: [number, number, number]; size: [number, number] }) {
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(() => {
    if (mat.current) mat.current.emissiveIntensity = 0.05 + lightingRuntime.lamps * 0.35;
  });
  return (
    <group position={position}>
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[size[0] + 1.2, 0.16, size[1] + 1.2]} />
        <meshStandardMaterial color="#efe9dd" roughness={0.6} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.17, 0]}>
        <planeGeometry args={size} />
        <meshStandardMaterial ref={mat} color="#4fb3c8" emissive="#3fd0e8" emissiveIntensity={0.05} metalness={0.2} roughness={0.08} />
      </mesh>
    </group>
  );
}

function Podium({
  x1,
  x2,
  z1,
  z2,
}: {
  x1: number;
  x2: number;
  z1: number;
  z2: number;
}) {
  const w = x2 - x1;
  const d = z2 - z1;
  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;
  return (
    <group position={[cx, 0, cz]}>
      {/* Glazed ground floor: lobby and residents' lounge */}
      <mesh position={[0, 2.6, 0]} receiveShadow>
        <boxGeometry args={[w - 1.4, 5.2, d - 1.4]} />
        <meshStandardMaterial color="#6f8597" metalness={0.7} roughness={0.15} envMapIntensity={1.2} />
      </mesh>
      {/* Stone upper band */}
      <mesh position={[0, 5.2 + (PODIUM_HEIGHT - 5.2) / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, PODIUM_HEIGHT - 5.2, d]} />
        <meshStandardMaterial color="#d8ccb6" roughness={0.75} />
      </mesh>
      {/* Columns */}
      {Array.from({ length: Math.floor(w / 6) + 1 }).map((_, i) => {
        const px = -w / 2 + 0.4 + (i * (w - 0.8)) / Math.floor(w / 6);
        return (
          <group key={i}>
            <mesh position={[px, 2.6, d / 2 - 0.4]} castShadow>
              <boxGeometry args={[0.5, 5.2, 0.5]} />
              <meshStandardMaterial color="#d8ccb6" roughness={0.75} />
            </mesh>
            <mesh position={[px, 2.6, -d / 2 + 0.4]} castShadow>
              <boxGeometry args={[0.5, 5.2, 0.5]} />
              <meshStandardMaterial color="#d8ccb6" roughness={0.75} />
            </mesh>
          </group>
        );
      })}
      {/* Roof garden */}
      <mesh rotation-x={-Math.PI / 2} position={[0, PODIUM_HEIGHT + 0.02, 0]} receiveShadow>
        <planeGeometry args={[w - 1, d - 1]} />
        <meshStandardMaterial color="#b9b19c" roughness={0.9} />
      </mesh>
    </group>
  );
}

function Lawn({ x, z, w, d, color = "#7d9161" }: { x: number; z: number; w: number; d: number; color?: string }) {
  return (
    <mesh rotation-x={-Math.PI / 2} position={[x, 0.04, z]} receiveShadow>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  );
}

function Road({ x, z, w, d }: { x: number; z: number; w: number; d: number }) {
  return (
    <mesh rotation-x={-Math.PI / 2} position={[x, 0.03, z]} receiveShadow>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial color="#45474a" roughness={0.95} />
    </mesh>
  );
}

export function Site() {
  return (
    <group>
      {/* Base ground */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 300]} receiveShadow>
        <planeGeometry args={[2400, 750]} />
        <meshStandardMaterial color="#a7a08f" roughness={1} />
      </mesh>
      <Water />
      {/* Promenade edge */}
      <mesh position={[0, -0.2, WATER_EDGE + 0.5]} receiveShadow>
        <boxGeometry args={[2400, 1.2, 1]} />
        <meshStandardMaterial color="#d9d1c1" roughness={0.8} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, WATER_EDGE + 8]} receiveShadow>
        <planeGeometry args={[2400, 15]} />
        <meshStandardMaterial color="#cdbfa6" roughness={0.9} />
      </mesh>

      {/* Site paving */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.025, -4]} receiveShadow>
        <planeGeometry args={[176, 120]} />
        <meshStandardMaterial color="#d8d1c3" roughness={0.85} />
      </mesh>

      <Lawn x={0} z={47} w={150} d={22} />
      <Lawn x={-70} z={-10} w={30} d={90} />
      <Lawn x={70} z={-10} w={30} d={90} />
      <Lawn x={-22} z={-48} w={40} d={20} color="#86996a" />
      <Lawn x={26} z={-44} w={36} d={26} color="#86996a" />

      {/* Fountain */}
      <group position={[-20, 0, 46]}>
        <mesh position={[0, 0.3, 0]} receiveShadow>
          <cylinderGeometry args={[7, 7.2, 0.6, 40]} />
          <meshStandardMaterial color="#e6dfd1" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.62, 0]} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[6.4, 40]} />
          <meshStandardMaterial color="#5aa7bd" metalness={0.3} roughness={0.08} />
        </mesh>
        <mesh position={[0, 1.4, 0]} castShadow>
          <cylinderGeometry args={[0.6, 0.9, 1.6, 16]} />
          <meshStandardMaterial color="#e6dfd1" roughness={0.6} />
        </mesh>
      </group>

      {/* Roads */}
      <Road x={0} z={70} w={2400} d={14} />
      <Road x={-100} z={-6} w={12} d={140} />
      <Road x={100} z={-6} w={12} d={140} />

      {/* Podiums with roof gardens */}
      <Podium x1={-50} x2={-2} z1={-30} z2={12} />
      <Podium x1={2} x2={50} z1={-12} z2={30} />
      <Pool position={[-26, PODIUM_HEIGHT, 7.6]} size={[30, 5.4]} />
      <mesh rotation-x={-Math.PI / 2} position={[26, PODIUM_HEIGHT + 0.06, -7]}>
        <planeGeometry args={[40, 7]} />
        <meshStandardMaterial color="#7f9563" roughness={1} />
      </mesh>

      {/* Clubhouse pavilion linking the two towers */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 2.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[11, 4.8, 18]} />
          <meshStandardMaterial color="#7d93a5" metalness={0.75} roughness={0.12} />
        </mesh>
        <mesh position={[0, 5.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[15, 0.5, 22]} />
          <meshStandardMaterial color="#ece6da" roughness={0.6} />
        </mesh>
      </group>

      <Trees />
      <Lamps />
      <Context />
    </group>
  );
}
