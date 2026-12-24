"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

// Pointer rotation is capped at 25 degrees; tilt stays subtle at 3 degrees.
export const TREE_ROTATION_LIMIT = THREE.MathUtils.degToRad(25);
export const TREE_TILT_LIMIT = THREE.MathUtils.degToRad(3);

const SWAY_SHADER = `
uniform mat4 uTreeWorldToLocal;
uniform mat4 uTreeLocalToWorld;
uniform float uTreeTime;
uniform float uTreePointerX;
uniform float uTreeMinY;
uniform float uTreeHeight;

vec3 treeSwayOffset(
  vec3 localPos,
  float elapsed,
  float pointerX,
  float minY,
  float height
) {
  float heightRatio = clamp((localPos.y - minY) / max(height, 0.001), 0.0, 1.0);
  float weight = heightRatio * heightRatio;
  float phase = elapsed * 1.35 + localPos.y * 2.7 + localPos.x * 1.8 + localPos.z * 2.2;
  float offsetX = (
    pointerX * 0.075 +
    sin(phase) * 0.012
  ) * weight;
  float offsetZ = (
    pointerX * 0.018 +
    cos(phase * 0.83) * 0.009
  ) * weight;
  return vec3(offsetX, 0.0, offsetZ);
}
`;

/**
 * Returns a tree-local branch displacement. Its formula mirrors the shader
 * function so unrigged foliage and attached envelopes remain aligned.
 */
export function swayOffset(
  localPos,
  elapsed,
  pointerX,
  minY = 0,
  height = 3.45,
  target = new THREE.Vector3(),
) {
  const heightRatio = THREE.MathUtils.clamp(
    (localPos.y - minY) / Math.max(height, 0.001),
    0,
    1,
  );
  const weight = heightRatio * heightRatio;
  const phase =
    elapsed * 1.35 +
    localPos.y * 2.7 +
    localPos.x * 1.8 +
    localPos.z * 2.2;

  return target.set(
    (pointerX * 0.075 + Math.sin(phase) * 0.012) * weight,
    0,
    (pointerX * 0.018 + Math.cos(phase * 0.83) * 0.009) * weight,
  );
}

function patchTreeMaterials(treeObject, uniforms) {
  const restorations = [];
  const materialClones = new Map();

  treeObject.traverse((object) => {
    if (!object.isMesh || !object.material) return;

    const originalMaterials = Array.isArray(object.material)
      ? object.material
      : [object.material];
    const patchedMaterials = originalMaterials.map((original) => {
      if (!original.isMeshStandardMaterial && !original.isMeshPhysicalMaterial) {
        return original;
      }

      if (!materialClones.has(original)) {
        const material = original.clone();
        const previousCompile = material.onBeforeCompile;
        const previousCacheKey = material.customProgramCacheKey.bind(material);

        material.onBeforeCompile = (shader, renderer) => {
          previousCompile.call(material, shader, renderer);
          Object.assign(shader.uniforms, uniforms);

          if (!shader.vertexShader.includes("#include <project_vertex>")) {
            throw new Error("Unable to add branch sway to this tree material.");
          }

          shader.vertexShader = shader.vertexShader.replace(
            "#include <common>",
            `#include <common>\n${SWAY_SHADER}`,
          );
          shader.vertexShader = shader.vertexShader.replace(
            "#include <project_vertex>",
            `#include <project_vertex>
              vec3 treeLocalPosition = (
                uTreeWorldToLocal * modelMatrix * vec4(transformed, 1.0)
              ).xyz;
              vec3 treeDisplacement = treeSwayOffset(
                treeLocalPosition,
                uTreeTime,
                uTreePointerX,
                uTreeMinY,
                uTreeHeight
              );
              vec3 worldDisplacement = mat3(uTreeLocalToWorld) * treeDisplacement;
              mvPosition.xyz += mat3(viewMatrix) * worldDisplacement;
              gl_Position = projectionMatrix * mvPosition;`,
          );
        };
        material.customProgramCacheKey = () =>
          `${previousCacheKey()}-tree-sway-v1`;
        material.needsUpdate = true;
        materialClones.set(original, material);
      }
      return materialClones.get(original);
    });

    restorations.push({
      object,
      originalMaterial: object.material,
      patchedMaterial: Array.isArray(object.material)
        ? patchedMaterials
        : patchedMaterials[0],
    });
    object.material = Array.isArray(object.material)
      ? patchedMaterials
      : patchedMaterials[0];
  });

  return () => {
    restorations.forEach(({ object, originalMaterial }) => {
      object.material = originalMaterial;
    });
    materialClones.forEach((material) => material.dispose());
  };
}

export default function useTreeSway({
  groupRef,
  treeObject,
  bounds,
  supportsBranchAnimation = false,
  interactive = false,
  rotationLimit = TREE_ROTATION_LIMIT,
}) {
  const swayStateRef = useRef({
    elapsed: 0,
    pointerX: 0,
    pointerY: 0,
    angularVelocity: 0,
  });
  const uniformsRef = useRef({
      uTreeWorldToLocal: { value: new THREE.Matrix4() },
      uTreeLocalToWorld: { value: new THREE.Matrix4() },
      uTreeTime: { value: 0 },
      uTreePointerX: { value: 0 },
      uTreeMinY: { value: 0 },
      uTreeHeight: { value: 3.45 },
  });
  const inverseMatrixRef = useRef(new THREE.Matrix4());

  useEffect(() => {
    if (!treeObject || supportsBranchAnimation) return undefined;
    uniformsRef.current.uTreeMinY.value = bounds?.min?.y ?? 0;
    uniformsRef.current.uTreeHeight.value = Math.max(
      bounds?.height ?? 3.45,
      0.001,
    );
    return patchTreeMaterials(treeObject, uniformsRef.current);
  }, [treeObject, supportsBranchAnimation, bounds]);

  useFrame((state, delta) => {
    const group = groupRef.current;
    const dt = Math.max(0.001, Math.min(delta, 0.05));
    const pointerX = interactive
      ? THREE.MathUtils.clamp(state.pointer.x || 0, -1, 1)
      : 0;
    const pointerY = interactive
      ? THREE.MathUtils.clamp(state.pointer.y || 0, -1, 1)
      : 0;
    const swayTime = state.clock.elapsedTime * (interactive ? 1 : 0.22);

    if (group) {
      const previousY = group.rotation.y;
      // Damping keeps the pointer-driven rotation responsive without snapping.
      group.rotation.y = THREE.MathUtils.damp(
        group.rotation.y,
        pointerX * rotationLimit,
        4,
        dt,
      );
      group.rotation.x = THREE.MathUtils.damp(
        group.rotation.x,
        -pointerY * TREE_TILT_LIMIT,
        4,
        dt,
      );
      group.updateMatrixWorld(true);
      uniformsRef.current.uTreeLocalToWorld.value.copy(group.matrixWorld);
      inverseMatrixRef.current.copy(group.matrixWorld).invert();
      uniformsRef.current.uTreeWorldToLocal.value.copy(inverseMatrixRef.current);
      swayStateRef.current.angularVelocity = interactive
        ? (group.rotation.y - previousY) / dt
        : 0;
    }

    swayStateRef.current.elapsed = swayTime;
    swayStateRef.current.pointerX = pointerX;
    swayStateRef.current.pointerY = pointerY;

    uniformsRef.current.uTreeTime.value = swayTime;
    uniformsRef.current.uTreePointerX.value = pointerX;
  });

  return swayStateRef;
}
