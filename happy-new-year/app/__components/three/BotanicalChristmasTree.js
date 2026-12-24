"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import WishEnvelopes from "./WishEnvelopes";
import useTreeSway from "./useTreeSway";

function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Merges an array of indexed or non-indexed BufferGeometries with vertex colors
 * into a single non-indexed BufferGeometry for 1-draw-call rendering per branch.
 */
function mergeColoredGeometries(parts) {
  let totalVerts = 0;
  const normalized = parts.map((g) => {
    const ng = g.index ? g.toNonIndexed() : g;
    totalVerts += ng.attributes.position.count;
    return ng;
  });

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);

  let offset = 0;
  for (const g of normalized) {
    const pos = g.attributes.position.array;
    const norm = g.attributes.normal.array;
    const col = g.attributes.color.array;
    positions.set(pos, offset);
    normals.set(norm, offset);
    colors.set(col, offset);
    offset += pos.length;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  merged.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  merged.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Assigns a uniform or gradient vertex color to a BufferGeometry.
 */
function colorizeGeometry(geom, baseColor, tipColor = baseColor) {
  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const tmp = new THREE.Color();

  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const span = Math.max(0.0001, maxY - minY);

  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) - minY) / span;
    tmp.copy(baseColor).lerp(tipColor, t);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geom;
}

/**
 * Builds a single lush 3D evergreen bough (woody curved stem + lateral sub-shoots
 * + volumetric 3D needle tufts) merged into one BufferGeometry for fast rendering.
 */
function buildSingleBranchGeometry(length, droop, needleScale, rng) {
  const parts = [];
  const barkDark = new THREE.Color("#3b281c");
  const barkTip = new THREE.Color("#523928");
  const innerGreen = new THREE.Color("#0d2a1b");
  const midGreen = new THREE.Color("#18482d");
  const tipGreen = new THREE.Color("#27653f");
  const frostTip = new THREE.Color("#35784d");

  const boughY = (t) => -Math.sin(t * Math.PI * 0.82) * droop + t * 0.045;

  // Main curved woody limb (3 segments)
  for (let s = 0; s < 3; s++) {
    const t0 = s / 3;
    const t1 = (s + 1) / 3;
    const z0 = t0 * length;
    const z1 = t1 * length;
    const y0 = boughY(t0);
    const y1 = boughY(t1);

    const segLen = Math.hypot(z1 - z0, y1 - y0);
    const rBot = 0.022 * (1 - t0 * 0.68);
    const rTop = 0.022 * (1 - t1 * 0.68);
    const seg = new THREE.CylinderGeometry(rTop, rBot, segLen, 5, 1);
    seg.rotateX(Math.PI / 2 - Math.atan2(y1 - y0, z1 - z0));
    seg.translate(0, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
    colorizeGeometry(seg, barkDark, barkTip);
    parts.push(seg);
  }

  // Helper to add a 3D volumetric pine-needle tuft along a shoot
  const addNeedleTuft = (px, py, pz, dirX, dirY, dirZ, radius, tuftLen, depthRatio) => {
    const tuft = new THREE.ConeGeometry(radius, tuftLen, 5, 1);
    // Point cone along direction vector
    const up = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3(dirX, dirY, dirZ).normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(up, dir);
    tuft.applyQuaternion(quat);
    tuft.translate(px + dir.x * tuftLen * 0.35, py + dir.y * tuftLen * 0.35, pz + dir.z * tuftLen * 0.35);

    const baseC = innerGreen.clone().lerp(midGreen, depthRatio);
    const tipC = midGreen.clone().lerp(rng() > 0.68 ? frostTip : tipGreen, 0.45 + depthRatio * 0.55);
    colorizeGeometry(tuft, baseC, tipC);
    parts.push(tuft);
  };

  // Lateral herringbone sub-shoots along the main bough
  const shootPairs = Math.max(4, Math.round(5 + length * 3.2));
  for (let i = 0; i < shootPairs; i++) {
    const t = 0.16 + (i / Math.max(1, shootPairs - 1)) * 0.8;
    const zBase = t * length;
    const yBase = boughY(t);
    const lateralLen = length * (0.42 - t * 0.24) * (0.85 + rng() * 0.3);

    for (const side of [-1, 1]) {
      const splayYaw = side * (0.58 + (rng() - 0.5) * 0.2);
      const splayPitch = 0.08 + (rng() - 0.5) * 0.22;
      const sx = Math.sin(splayYaw);
      const sy = splayPitch;
      const sz = Math.cos(splayYaw);

      const subTufts = 3;
      for (let k = 0; k < subTufts; k++) {
        const kt = (k + 0.4) / subTufts;
        const px = sx * lateralLen * kt;
        const py = yBase + sy * lateralLen * kt;
        const pz = zBase + sz * lateralLen * kt;
        const r = (0.078 - kt * 0.025) * needleScale;
        const l = (0.21 - kt * 0.05) * needleScale;

        // Angled needle fan pair + top fullness
        addNeedleTuft(px, py, pz, sx + side * 0.25, sy + 0.25, sz, r, l, t * 0.7 + kt * 0.3);
        addNeedleTuft(px, py, pz, sx - side * 0.12, sy - 0.14, sz + 0.2, r * 0.9, l * 0.92, t * 0.65 + kt * 0.3);
      }
    }

    // Center-top tuft for dense canopy coverage (no bare spine gaps)
    addNeedleTuft(
      (rng() - 0.5) * 0.03,
      yBase + 0.01,
      zBase,
      (rng() - 0.5) * 0.25,
      0.34,
      0.92,
      0.085 * needleScale,
      0.22 * needleScale,
      t,
    );
  }

  // Terminal tip tuft
  const tipY = boughY(1);
  addNeedleTuft(0, tipY, length, 0, 0.2, 0.98, 0.075 * needleScale, 0.22 * needleScale, 1.0);

  return mergeColoredGeometries(parts);
}

/**
 * Builds a faceted 5-pointed 3D star geometry centered at origin.
 */
function createChampagneStarGeometry(outerR = 0.2, innerR = 0.084, depth = 0.042) {
  const shape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points + Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  geom.center();
  return geom;
}

const ORNAMENT_STYLES = [
  { color: "#d9b366", metalness: 0.88, roughness: 0.22, radius: 0.056 }, // Champagne gold
  { color: "#9e1c26", metalness: 0.28, roughness: 0.14, radius: 0.058 }, // Ruby glass
  { color: "#e8e3d9", metalness: 0.72, roughness: 0.26, radius: 0.05 },  // Frosted pearl
  { color: "#1a5670", metalness: 0.35, roughness: 0.16, radius: 0.052 }, // Winter sapphire glass
  { color: "#c48d54", metalness: 0.85, roughness: 0.26, radius: 0.048 }, // Warm bronze
];

/**
 * Lightweight, lush 3D Christmas tree with merged per-branch volumetric pine
 * boughs (~28 draw calls for the canopy), subtle idle movement, swinging
 * ornaments, warm-white fairy lights, champagne star, and branch-attached
 * wish envelopes.
 */
export default function BotanicalChristmasTree({
  count = 0,
  onEnvelope,
  disabled = false,
  interactive = false,
}) {
  const branchGroupsRef = useRef([]);
  const ornamentPivotsRef = useRef([]);
  const lightBulbRefs = useRef([]);
  const treeGroupRef = useRef(null);
  const [branchTargets, setBranchTargets] = useState([]);
  const swayStateRef = useTreeSway({
    groupRef: treeGroupRef,
    supportsBranchAnimation: true,
    interactive,
  });

  // Build shared materials and per-branch merged geometries once
  const { branches, ornaments, lights, envelopeSlots, shared } = useMemo(() => {
    const rng = createRng(20261224);

    const tiers = [
      { y: 0.56, count: 6, length: 1.04, droop: 0.22, needleScale: 1.1 },
      { y: 0.90, count: 6, length: 0.93, droop: 0.19, needleScale: 1.02 },
      { y: 1.24, count: 5, length: 0.82, droop: 0.16, needleScale: 0.95 },
      { y: 1.58, count: 5, length: 0.70, droop: 0.14, needleScale: 0.88 },
      { y: 1.92, count: 4, length: 0.58, droop: 0.11, needleScale: 0.80 },
      { y: 2.26, count: 4, length: 0.45, droop: 0.08, needleScale: 0.72 },
      { y: 2.60, count: 3, length: 0.33, droop: 0.05, needleScale: 0.62 },
      { y: 2.90, count: 3, length: 0.22, droop: 0.02, needleScale: 0.52 },
    ];

    const branchList = [];
    const ornamentList = [];
    const lightList = [];
    const slotList = [];

    let branchIdx = 0;
    let ornamentIdx = 0;
    let lightIdx = 0;

    tiers.forEach((tier, tierIdx) => {
      const heightRatio = tierIdx / (tiers.length - 1);
      const phaseOffset = tierIdx * 0.52;

      for (let b = 0; b < tier.count; b++) {
        const azimuth =
          (b / tier.count) * Math.PI * 2 + phaseOffset + (rng() - 0.5) * 0.18;
        const boughLen = tier.length * (0.92 + rng() * 0.14);
        const yJitter = tier.y + (rng() - 0.5) * 0.04;
        const frontFacing = Math.cos(azimuth);

        const geometry = buildSingleBranchGeometry(
          boughLen,
          tier.droop,
          tier.needleScale,
          rng,
        );

        const yAt = (t) => -Math.sin(t * Math.PI * 0.82) * tier.droop + t * 0.045;

        // 2 warm white fairy lights per branch
        const bulbCount = tierIdx < 6 ? 2 : 1;
        for (let l = 0; l < bulbCount; l++) {
          const tl = 0.42 + l * 0.35 + (rng() - 0.5) * 0.08;
          lightList.push({
            id: lightIdx++,
            branchIdx,
            position: [(rng() - 0.5) * 0.08, yAt(tl) + 0.045, tl * boughLen],
            phase: rng() * Math.PI * 2,
            speed: 1.4 + rng() * 1.3,
          });
        }

        // Glass & metallic baubles on visible front/side branches
        if (frontFacing > -0.22 && tierIdx <= 6 && (b + tierIdx) % 2 === 0) {
          const to = 0.68 + rng() * 0.2;
          const styleIdx = (ornamentIdx + tierIdx) % ORNAMENT_STYLES.length;
          ornamentList.push({
            id: ornamentIdx++,
            branchIdx,
            position: [(rng() - 0.5) * 0.05, yAt(to) - 0.01, to * boughLen],
            styleIdx,
            radius: ORNAMENT_STYLES[styleIdx].radius * (1 - heightRatio * 0.22),
          });
        }

        // One deterministic local attachment point on every branch spreads
        // envelopes across all tiers and around the full canopy.
        const te = 0.78 + (rng() - 0.5) * 0.1;
        slotList.push({
          branchIdx,
          tierIdx,
          position: [(rng() - 0.5) * 0.025, yAt(te) - 0.015, te * boughLen],
          rotationY: 0,
        });

        branchList.push({
          id: branchIdx,
          y: yJitter,
          azimuth,
          heightRatio,
          phase: rng() * Math.PI * 2,
          freqScale: 0.88 + rng() * 0.24,
          geometry,
        });

        branchIdx++;
      }
    });

    slotList.sort((a, b) => a.tierIdx - b.tierIdx);

    // Build shared materials and static geometries
    const foliageMaterial = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.78,
      metalness: 0.04,
      envMapIntensity: 0.75,
    });

    const baubleGeo = new THREE.SphereGeometry(1, 16, 12);
    const bulbGeo = new THREE.SphereGeometry(0.015, 7, 7);
    const starGeo = createChampagneStarGeometry();
    const crownGeo = new THREE.ConeGeometry(0.16, 0.42, 7, 1);
    colorizeGeometry(crownGeo, new THREE.Color("#143c26"), new THREE.Color("#296640"));

    const ornamentMaterials = ORNAMENT_STYLES.map(
      (style) =>
        new THREE.MeshStandardMaterial({
          color: style.color,
          metalness: style.metalness,
          roughness: style.roughness,
          envMapIntensity: 1.35,
        }),
    );

    const brassMaterial = new THREE.MeshStandardMaterial({
      color: "#d9b466",
      metalness: 0.86,
      roughness: 0.26,
    });

    return {
      branches: branchList,
      ornaments: ornamentList,
      lights: lightList,
      envelopeSlots: slotList,
      shared: {
        foliageMaterial,
        baubleGeo,
        bulbGeo,
        starGeo,
        crownGeo,
        ornamentMaterials,
        brassMaterial,
      },
    };
  }, []);

  useEffect(() => {
    return () => {
      branches.forEach((b) => b.geometry.dispose());
      shared.foliageMaterial.dispose();
      shared.baubleGeo.dispose();
      shared.bulbGeo.dispose();
      shared.starGeo.dispose();
      shared.crownGeo.dispose();
      shared.ornamentMaterials.forEach((m) => m.dispose());
      shared.brassMaterial.dispose();
    };
  }, [branches, shared]);

  const envelopeAnchors = useMemo(() => {
    if (!branchTargets.length || !envelopeSlots.length || count <= 0) return [];
    return Array.from({ length: count }, (_, index) => {
      const slotIndex = (index * 13) % envelopeSlots.length;
      const slot = envelopeSlots[slotIndex];
      const duplicates = Math.floor(index / envelopeSlots.length);
      const side = index % 2 === 0 ? 1 : -1;
      const position = new THREE.Vector3(
        slot.position[0] + side * duplicates * 0.085,
        slot.position[1] - duplicates * 0.075,
        slot.position[2] - duplicates * 0.055,
      );
      return {
        index,
        position,
        treePosition: position.clone(),
        normal: new THREE.Vector3(0, 0, 1),
        rotationY: slot.rotationY,
        parent: branchTargets[slot.branchIdx],
        applySway: false,
      };
    });
  }, [branchTargets, count, envelopeSlots]);

  const ornamentsByBranch = useMemo(() => {
    const map = new Map();
    ornaments.forEach((o) => {
      const list = map.get(o.branchIdx) || [];
      list.push(o);
      map.set(o.branchIdx, list);
    });
    return map;
  }, [ornaments]);

  const lightsByBranch = useMemo(() => {
    const map = new Map();
    lights.forEach((l) => {
      const list = map.get(l.branchIdx) || [];
      list.push(l);
      map.set(l.branchIdx, list);
    });
    return map;
  }, [lights]);

  const branchCount = branches.length;
  const branchRefCallbacks = useMemo(
    () =>
      Array.from({ length: branchCount }, (_, index) => (node) => {
        branchGroupsRef.current[index] = node;
        if (index === branchCount - 1) {
          setBranchTargets(node ? branchGroupsRef.current.slice() : []);
        }
      }),
    [branchCount],
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime * (interactive ? 1 : 0.22);

    for (let i = 0; i < branches.length; i++) {
      const branchGroup = branchGroupsRef.current[i];
      const meta = branches[i];
      if (!branchGroup) continue;

      const idleRx = Math.sin(t * 0.85 + meta.phase) * 0.002;
      const idleRz = Math.cos(t * 0.72 + meta.phase * 1.3) * 0.002;
      branchGroup.rotation.x = idleRx;
      branchGroup.rotation.y = meta.azimuth;
      branchGroup.rotation.z = idleRz;
    }

    for (let i = 0; i < ornaments.length; i++) {
      const pivot = ornamentPivotsRef.current[i];
      if (!pivot) continue;
      pivot.rotation.x = Math.sin(t * 0.55 + i * 1.7) * 0.003;
      pivot.rotation.z = Math.cos(t * 0.48 + i * 1.3) * 0.003;
    }

    for (let i = 0; i < lights.length; i++) {
      const bulb = lightBulbRefs.current[i];
      const lMeta = lights[i];
      if (!bulb || !bulb.material) continue;
      const pulse = 0.72 + 0.28 * Math.sin(t * lMeta.speed + lMeta.phase);
      bulb.material.emissiveIntensity = 1.85 * pulse;
    }
  });

  return (
    <group ref={treeGroupRef} position={[0, 0, 0]}>
      {/* Turned Walnut & Brushed-Brass Tree Stand */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.17, 0.22, 0.24, 18]} />
          <meshStandardMaterial color="#362115" roughness={0.55} metalness={0.1} />
        </mesh>
        <mesh position={[0, 0.245, 0]}>
          <torusGeometry args={[0.168, 0.013, 8, 22]} />
          <meshStandardMaterial color="#d2ab5d" roughness={0.28} metalness={0.85} />
        </mesh>
        {[0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].map((ang, i) => (
          <mesh
            key={`leg-${i}`}
            position={[Math.sin(ang) * 0.27, 0.055, Math.cos(ang) * 0.27]}
            rotation={[Math.cos(ang) * 0.55, 0, -Math.sin(ang) * 0.55]}
            castShadow
          >
            <cylinderGeometry args={[0.022, 0.016, 0.27, 8]} />
            <meshStandardMaterial color="#442b1c" roughness={0.58} metalness={0.2} />
          </mesh>
        ))}
      </group>

      {/* Natural Tapered Bark Trunk */}
      <mesh
        position={[0, 1.66, 0]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[0.02, 0.115, 3.0, 12]} />
        <meshStandardMaterial color="#4a3222" roughness={0.92} metalness={0.04} />
      </mesh>

      {/* Independent Animated Branch Groups */}
      {branches.map((branch, idx) => {
        const branchOrnaments = ornamentsByBranch.get(branch.id) || [];
        const branchLights = lightsByBranch.get(branch.id) || [];

        return (
          <group
            key={`branch-${branch.id}`}
            position={[0, branch.y, 0]}
            rotation={[0, branch.azimuth, 0]}
            ref={branchRefCallbacks[idx]}
          >
            {/* Merged volumetric 3D pine bough (1 draw call per branch) */}
            <mesh
              geometry={branch.geometry}
              material={shared.foliageMaterial}
              castShadow
              receiveShadow
            />

            {/* Warm White Fairy Light Bulbs */}
            {branchLights.map((bulb) => (
              <mesh
                key={`light-${bulb.id}`}
                ref={(node) => {
                  lightBulbRefs.current[bulb.id] = node;
                }}
                geometry={shared.bulbGeo}
                position={bulb.position}
              >
                <meshStandardMaterial
                  color="#fff8e0"
                  emissive="#ffcf6b"
                  emissiveIntensity={1.85}
                  roughness={0.2}
                />
              </mesh>
            ))}

            {/* Independently Swinging Glass & Metallic Ornaments */}
            {branchOrnaments.map((orn) => (
              <group key={`orn-${orn.id}`} position={orn.position}>
                <group
                  ref={(node) => {
                    ornamentPivotsRef.current[orn.id] = node;
                  }}
                >
                  <mesh position={[0, -0.014, 0]} material={shared.brassMaterial}>
                    <cylinderGeometry args={[0.002, 0.002, 0.028, 5]} />
                  </mesh>
                  <mesh position={[0, -0.032, 0]} material={shared.brassMaterial}>
                    <cylinderGeometry
                      args={[orn.radius * 0.24, orn.radius * 0.3, 0.018, 8]}
                    />
                  </mesh>
                  <mesh
                    position={[0, -0.038 - orn.radius, 0]}
                    scale={[orn.radius, orn.radius, orn.radius]}
                    geometry={shared.baubleGeo}
                    material={shared.ornamentMaterials[orn.styleIdx]}
                  />
                </group>
              </group>
            ))}

          </group>
        );
      })}
      <WishEnvelopes
        count={count}
        onSelect={onEnvelope}
        disabled={disabled}
        interactive={interactive}
        anchors={envelopeAnchors}
        treeGroupRef={treeGroupRef}
        swayStateRef={swayStateRef}
        forceInstanced={count > 60}
      />

      {/* Dense Crown Spire */}
      <mesh
        position={[0, 3.05, 0]}
        geometry={shared.crownGeo}
        material={shared.foliageMaterial}
        castShadow
      />

      {/* Champagne-Gold Faceted Star Topper */}
      <group position={[0, 3.35, 0]}>
        <mesh position={[0, -0.14, 0]} material={shared.brassMaterial}>
          <cylinderGeometry args={[0.014, 0.024, 0.14, 10]} />
        </mesh>
        <mesh geometry={shared.starGeo}>
          <meshStandardMaterial
            color="#f0cb78"
            metalness={0.9}
            roughness={0.2}
            emissive="#ffcf6b"
            emissiveIntensity={0.42}
            envMapIntensity={1.4}
          />
        </mesh>
      </group>
    </group>
  );
}
