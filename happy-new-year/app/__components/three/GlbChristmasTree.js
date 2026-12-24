"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
import { clone as cloneSkinnedScene } from "three/addons/utils/SkeletonUtils.js";
import WishEnvelopes from "./WishEnvelopes";
import useTreeSway from "./useTreeSway";

const BRANCH_PATTERN = /(branch|bough|limb|tier|foliage|needle|pine|fir)/i;
const ORNAMENT_PATTERN =
  /(ornament|bauble|christmas.?ball|\bball\b|bell|ribbon|bow|candy.?cane)/i;
const BULB_NODE_PATTERN = /^bulb(?:[._]|$)/i;
const FOLIAGE_PATTERN = /(foliage|needle|pine|fir|leaf|bough|branch)/i;

function prepareMaterial(material, meshName) {
  if (!material.isMeshStandardMaterial && !material.isMeshPhysicalMaterial) {
    return material;
  }

  material.envMapIntensity = 1;
  if (material.map) material.map.colorSpace = THREE.SRGBColorSpace;
  if (material.emissiveMap) {
    material.emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }

  const isFoliage = FOLIAGE_PATTERN.test(`${meshName} ${material.name || ""}`);
  const hasCutout =
    Boolean(material.alphaMap) ||
    material.alphaTest > 0 ||
    (isFoliage && material.map?.format === THREE.RGBAFormat);

  if (isFoliage || hasCutout) {
    material.side = THREE.DoubleSide;
    material.depthWrite = true;
  }
  if (hasCutout) {
    material.alphaTest = Math.max(material.alphaTest, 0.5);
    material.transparent = false;
  }
  material.needsUpdate = true;
  return material;
}

/**
 * Native GLB/glTF Christmas tree loader and scene-graph rig inspector.
 * Detects branch bones and ornaments for envelope attachment and capability reporting.
 */
export default function GlbChristmasTree({
  modelUrl,
  count = 0,
  onEnvelope,
  disabled = false,
  interactive = false,
  onCapabilityDetected,
  height = 3.95,
  anchorRange = [0.18, 0.85],
  minDistance = 0.18,
  rotationLimit,
}) {
  const gltf = useGLTF(modelUrl, true);
  const treeGroupRef = useRef(null);

  const parsed = useMemo(() => {
    const root = cloneSkinnedScene(gltf.scene);

    // Normalize the model to the fixed camera's 3.95-unit frame.
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const targetHeight = height;
    const normScale = size.y > 0.001 ? targetHeight / size.y : 1;
    root.scale.multiplyScalar(normScale);
    root.position.set(
      -center.x * normScale,
      -box.min.y * normScale,
      -center.z * normScale,
    );
    root.updateMatrixWorld(true);
    const normalizedBox = new THREE.Box3().setFromObject(root);
    const normalizedSize = new THREE.Vector3();
    normalizedBox.getSize(normalizedSize);

    const branches = [];
    const ornaments = [];
    const materialClones = new Map();
    let totalMeshes = 0;

    root.traverse((obj) => {
      if (obj.isMesh) {
        totalMeshes += 1;
        obj.castShadow = true;
        const sourceMaterials = Array.isArray(obj.material)
          ? obj.material
          : [obj.material];
        const hasCutoutMaterial = sourceMaterials.some(
          (material) =>
            material.alphaMap || material.alphaTest > 0 || material.transparent,
        );
        obj.receiveShadow = !hasCutoutMaterial;
        const cloneMaterial = (material) => {
          if (!materialClones.has(material)) {
            const clone = material.clone();
            prepareMaterial(clone, obj.name || "");
            materialClones.set(material, clone);
          }
          return materialClones.get(material);
        };
        obj.material = Array.isArray(obj.material)
          ? obj.material.map(cloneMaterial)
          : cloneMaterial(obj.material);
      }

      const name = obj.name || "";
      if ((BULB_NODE_PATTERN.test(name) && !obj.isMesh) || ORNAMENT_PATTERN.test(name)) {
        ornaments.push(obj);
      } else if (obj.isBone || BRANCH_PATTERN.test(name)) {
        branches.push(obj);
      }
    });

    const supportsBranchAnimation = branches.length >= 2;
    return {
      root,
      branches,
      ornaments,
      totalMeshes,
      supportsBranchAnimation,
      branchNodes: branches,
      boneNodes: branches.filter((branch) => branch.isBone),
      materials: [...materialClones.values()],
      bounds: {
        min: normalizedBox.min.clone(),
        max: normalizedBox.max.clone(),
        height: normalizedSize.y,
      },
    };
  }, [gltf.scene, height]);
  useEffect(() => {
    onCapabilityDetected?.({
      supportsBranchAnimation: parsed.supportsBranchAnimation,
      branchCount: parsed.branches.length,
      ornamentCount: parsed.ornaments.length,
      totalMeshes: parsed.totalMeshes,
    });
  }, [parsed, onCapabilityDetected]);
  useEffect(
    () => () => {
      parsed.materials.forEach((material) => material.dispose());
    },
    [parsed],
  );

  const swayStateRef = useTreeSway({
    groupRef: treeGroupRef,
    treeObject: parsed.root,
    bounds: parsed.bounds,
    supportsBranchAnimation: parsed.supportsBranchAnimation,
    interactive,
    rotationLimit,
  });

  return (
    <group ref={treeGroupRef}>
      <primitive object={parsed.root} />
      <WishEnvelopes
        count={count}
        onSelect={onEnvelope}
        disabled={disabled}
        interactive={interactive}
        modelUrl={modelUrl}
        treeObject={parsed.root}
        treeGroupRef={treeGroupRef}
        supportsBranchAnimation={parsed.supportsBranchAnimation}
        branchNodes={parsed.branchNodes}
        boneNodes={parsed.boneNodes}
        swayStateRef={swayStateRef}
        bounds={parsed.bounds}
        anchorRange={anchorRange}
        minDistance={minDistance}
      />
    </group>
  );
}
