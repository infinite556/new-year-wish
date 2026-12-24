"use client";

import { createPortal, useFrame } from "@react-three/fiber";
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { stepPendulum } from "./pendulumPhysics";
import { swayOffset } from "./useTreeSway";

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const DEFAULT_ANCHOR_RANGE = [0.18, 0.85];
const EXCLUDED_MESH_PATTERN =
  /(ornament|bauble|ball|decor|bell|ribbon|gift|light|bulb|led|fairy|lamp|star|topper|angel)/i;

function seededValue(index, attempt) {
  let value = (index + 1) * 0x9e3779b1 + (attempt + 1) * 0x85ebca6b;
  value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
  value = Math.imul(value ^ (value >>> 15), 0x846ca68b);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}

function makeEnvelopeResources() {
  // Wishes should be instantly recognizable instead of blending into tree
  // decorations. Keep one generous, high-contrast envelope design for every
  // 3D tree model.
  const width = 0.22;
  const height = 0.15;
  const radius = 0.012;
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2 + radius, -height / 2);
  shape.lineTo(width / 2 - radius, -height / 2);
  shape.quadraticCurveTo(width / 2, -height / 2, width / 2, -height / 2 + radius);
  shape.lineTo(width / 2, height / 2 - radius);
  shape.quadraticCurveTo(width / 2, height / 2, width / 2 - radius, height / 2);
  shape.lineTo(-width / 2 + radius, height / 2);
  shape.quadraticCurveTo(-width / 2, height / 2, -width / 2, height / 2 - radius);
  shape.lineTo(-width / 2, -height / 2 + radius);
  shape.quadraticCurveTo(-width / 2, -height / 2, -width / 2 + radius, -height / 2);

  const bodyGeometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.01,
    bevelEnabled: false,
    curveSegments: 4,
  });
  bodyGeometry.translate(0, 0, -0.005);

  const flapShape = new THREE.Shape();
  flapShape.moveTo(-width / 2, 0);
  flapShape.lineTo(width / 2, 0);
  flapShape.lineTo(0, -0.043);
  flapShape.closePath();
  const flapGeometry = new THREE.ExtrudeGeometry(flapShape, {
    depth: 0.003,
    bevelEnabled: false,
  });

  const materials = {
    body: new THREE.MeshStandardMaterial({
      color: "#d3403f",
      roughness: 0.48,
      metalness: 0.12,
      emissive: "#7d171d",
      emissiveIntensity: 0.3,
    }),
    bodyHover: new THREE.MeshStandardMaterial({
      color: "#ff705d",
      roughness: 0.4,
      metalness: 0.12,
      emissive: "#e83d35",
      emissiveIntensity: 0.55,
    }),
    flap: new THREE.MeshStandardMaterial({
      color: "#f0bd55",
      roughness: 0.38,
      metalness: 0.48,
      emissive: "#b8791b",
      emissiveIntensity: 0.18,
    }),
    flapHover: new THREE.MeshStandardMaterial({
      color: "#ffe097",
      roughness: 0.32,
      metalness: 0.5,
      emissive: "#ffbe43",
      emissiveIntensity: 0.35,
    }),
    seal: new THREE.MeshStandardMaterial({
      color: "#fff1b6",
      roughness: 0.24,
      metalness: 0.7,
      emissive: "#f5b936",
      emissiveIntensity: 0.45,
    }),
    string: new THREE.MeshStandardMaterial({
      color: "#d9b25f",
      metalness: 0.82,
      roughness: 0.28,
    }),
    hit: new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      colorWrite: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  };

  return {
    bodyGeometry,
    flapGeometry,
    stringGeometry: new THREE.CylinderGeometry(1, 1, 1, 5),
    hookGeometry: new THREE.TorusGeometry(0.006, 0.0016, 5, 12),
    sealGeometry: new THREE.SphereGeometry(1, 12, 8),
    hitGeometry: new THREE.BoxGeometry(0.31, 0.25, 0.1),
    materials,
  };
}

function releaseResources(resources) {
  resources.bodyGeometry.dispose();
  resources.flapGeometry.dispose();
  resources.stringGeometry.dispose();
  resources.hookGeometry.dispose();
  resources.sealGeometry.dispose();
  resources.hitGeometry.dispose();
  Object.values(resources.materials).forEach((material) => material.dispose());
}

function pointOnProfile(
  bounds,
  t,
  angle,
  radiusScale = 1,
  target = new THREE.Vector3(),
) {
  const centerX = (bounds.min.x + bounds.max.x) * 0.5;
  const centerZ = (bounds.min.z + bounds.max.z) * 0.5;
  const width = bounds.max.x - bounds.min.x;
  const depth = bounds.max.z - bounds.min.z;
  const height = bounds.max.y - bounds.min.y;
  const maxRadius = Math.max(width, depth) * 0.5;
  const radius = maxRadius * (1 - t) * radiusScale;
  return target.set(
    centerX + Math.cos(angle) * radius,
    bounds.min.y + t * height,
    centerZ + Math.sin(angle) * radius,
  );
}

function getAttachmentTarget(
  hit,
  supportsBranchAnimation,
  boneNodes,
  branchNodes,
  treeGroup,
) {
  const targets = boneNodes.length
    ? boneNodes
    : supportsBranchAnimation
      ? branchNodes
      : [];
  if (!targets.length) return treeGroup;

  let nearest = null;
  let nearestDistance = Infinity;
  const hitPoint = hit.point;
  const targetPoint = new THREE.Vector3();
  targets.forEach((target) => {
    target.getWorldPosition(targetPoint);
    const distance = targetPoint.distanceToSquared(hitPoint);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearest = target;
    }
  });
  return nearest || treeGroup;
}

function generateSurfaceAnchors({
  treeObject,
  treeGroup,
  count,
  supportsBranchAnimation,
  boneNodes,
  branchNodes,
  minDistance,
  anchorRange,
}) {
  if (!treeObject || count <= 0) return [];

  treeObject.updateMatrixWorld(true);
  treeGroup?.updateMatrixWorld(true);
  const groupMatrix = treeGroup?.matrixWorld || new THREE.Matrix4();
  const inverseGroupMatrix = groupMatrix.clone().invert();
  const bounds = new THREE.Box3().setFromObject(treeObject);
  bounds.applyMatrix4(inverseGroupMatrix);
  const size = new THREE.Vector3();
  bounds.getSize(size);
  if (size.y <= 0 || size.x <= 0 || size.z <= 0) return [];

  const meshes = [];
  treeObject.traverse((object) => {
    if (
      object.isMesh &&
      object.geometry &&
      !EXCLUDED_MESH_PATTERN.test(object.name || "")
    ) {
      meshes.push(object);
    }
  });
  if (!meshes.length) return [];

  const raycaster = new THREE.Raycaster();
  const candidate = new THREE.Vector3();
  const rayOrigin = new THREE.Vector3();
  const rayDirection = new THREE.Vector3();
  const worldDirection = new THREE.Vector3();
  const worldCandidate = new THREE.Vector3();
  const radial = new THREE.Vector3();
  const worldNormal = new THREE.Vector3();
  const hitLocal = new THREE.Vector3();
  const radialFromCenter = new THREE.Vector3();
  const normalLocal = new THREE.Vector3();
  const normalMatrix = new THREE.Matrix3();
  const selected = [];
  // Reduce spacing slightly for dense trees while preserving a practical floor.
  const actualMinDistance = Math.max(
    0.12,
    Math.min(minDistance, 0.22 - count * 0.0007),
  );
  const attempts = 12;
  const [minHeight, maxHeight] = anchorRange;
  const heightSpan = Math.max(0.01, maxHeight - minHeight);

  for (let index = 0; index < count; index++) {
    const t = minHeight + ((index + 0.5) / count) * heightSpan;
    let bestAnchor = null;
    let bestSpacing = -Infinity;

    for (let attempt = 0; attempt < attempts; attempt++) {
      const angle =
        index * GOLDEN_ANGLE +
        (seededValue(index, attempt) - 0.5) * 0.32 +
        attempt * 0.045;
      const heightT = THREE.MathUtils.clamp(
        t + (seededValue(index + 11, attempt) - 0.5) * heightSpan * 0.08,
        minHeight,
        maxHeight,
      );
      pointOnProfile(bounds, heightT, angle, 1, candidate);
      const centerX = (bounds.min.x + bounds.max.x) * 0.5;
      const centerZ = (bounds.min.z + bounds.max.z) * 0.5;
      radial.set(candidate.x - centerX, 0, candidate.z - centerZ);
      if (radial.lengthSq() < 0.0001) radial.set(Math.cos(angle), 0, Math.sin(angle));
      radial.normalize();

      const outerRadius = Math.max(size.x, size.z) * 0.5 + 0.35;
      rayOrigin.set(
        centerX + radial.x * outerRadius,
        candidate.y,
        centerZ + radial.z * outerRadius,
      );
      rayDirection.set(-radial.x, 0, -radial.z).normalize();
      worldCandidate.copy(rayOrigin).applyMatrix4(groupMatrix);
      worldDirection.copy(rayDirection).transformDirection(groupMatrix);
      raycaster.set(worldCandidate, worldDirection);
      raycaster.far = outerRadius * 2.2;
      const hit = raycaster.intersectObjects(meshes, false)[0];
      if (!hit || !hit.face) continue;

      worldNormal
        .copy(hit.face.normal)
        .applyMatrix3(normalMatrix.getNormalMatrix(hit.object.matrixWorld))
        .normalize();
      hitLocal.copy(hit.point).applyMatrix4(inverseGroupMatrix);
      radialFromCenter.set(hitLocal.x - centerX, 0, hitLocal.z - centerZ).normalize();
      normalLocal.copy(worldNormal).transformDirection(inverseGroupMatrix);
      if (normalLocal.dot(radialFromCenter) < 0) normalLocal.negate();
      hitLocal.addScaledVector(normalLocal, 0.018);

      let nearestSpacing = Infinity;
      for (let selectedIndex = 0; selectedIndex < selected.length; selectedIndex++) {
        nearestSpacing = Math.min(
          nearestSpacing,
          selected[selectedIndex].treePosition.distanceToSquared(hitLocal),
        );
      }
      const attachment = getAttachmentTarget(
        hit,
        supportsBranchAnimation,
        boneNodes,
        branchNodes,
        treeGroup,
      );
      if (nearestSpacing > bestSpacing) {
        bestSpacing = nearestSpacing;
        bestAnchor = {
          hitLocal: hitLocal.clone(),
          normalLocal: normalLocal.clone(),
          attachment,
        };
      }
      if (nearestSpacing >= actualMinDistance * actualMinDistance) break;
    }

    if (!bestAnchor) {
      const angle = index * GOLDEN_ANGLE;
      const fallbackPoint = pointOnProfile(
        bounds,
        t,
        angle,
        0.86,
        new THREE.Vector3(),
      );
      const center = bounds.getCenter(new THREE.Vector3());
      const normalLocal = new THREE.Vector3(
        fallbackPoint.x - center.x,
        0,
        fallbackPoint.z - center.z,
      ).normalize();
      bestAnchor = {
        hitLocal: fallbackPoint.addScaledVector(normalLocal, 0.02),
        normalLocal,
        attachment: treeGroup,
      };
    }

    const parent = bestAnchor.attachment || treeGroup;
    let localPosition = bestAnchor.hitLocal.clone();
    let localNormal = bestAnchor.normalLocal.clone();
    if (parent && parent !== treeGroup) {
      const worldPosition = bestAnchor.hitLocal
        .clone()
        .applyMatrix4(groupMatrix);
      localPosition = parent.worldToLocal(worldPosition);
      const worldNormal = bestAnchor.normalLocal
        .clone()
        .transformDirection(groupMatrix);
      const inverseNormalMatrix = new THREE.Matrix3()
        .getNormalMatrix(parent.matrixWorld)
        .invert();
      localNormal = worldNormal.applyMatrix3(inverseNormalMatrix).normalize();
    }

    selected.push({
      index,
      position: localPosition,
      treePosition: bestAnchor.hitLocal.clone(),
      normal: localNormal,
      rotationY: Math.atan2(localNormal.x, localNormal.z),
      parent,
      applySway: !supportsBranchAnimation,
      phase: seededValue(index, 43) * Math.PI * 2,
    });
  }

  return selected;
}

function seededPendulum(index) {
  const phase = seededValue(index, 71) * Math.PI * 2;
  return {
    rx: 0,
    rz: 0,
    vx: 0,
    vz: 0,
    phase,
    stiffness: 21 + seededValue(index, 73) * 9,
    damping: 2.4 + seededValue(index, 79) * 0.9,
  };
}

function springPop(age) {
  if (age <= 0) return 0;
  if (age >= 0.55) return 1;
  return Math.max(0, Math.min(1.12, 1 - Math.exp(-8 * age) * Math.cos(13 * age)));
}

function EnvelopeVisual({
  anchor,
  resources,
  disabled,
  interactive,
  onSelect,
  registerNode,
  hoveredRef,
  openAtRef,
  lastFrameTimeRef,
}) {
  const [hovered, setHovered] = useState(false);

  const registerAnchor = useCallback(
    (node) => registerNode(anchor.index, "anchor", node),
    [anchor.index, registerNode],
  );
  const registerPivot = useCallback(
    (node) => registerNode(anchor.index, "pivot", node),
    [anchor.index, registerNode],
  );
  const registerVisual = useCallback(
    (node) => registerNode(anchor.index, "visual", node),
    [anchor.index, registerNode],
  );
  const registerFlap = useCallback(
    (node) => registerNode(anchor.index, "flap", node),
    [anchor.index, registerNode],
  );

  useEffect(() => {
    if (!hovered || disabled || !interactive) return undefined;
    document.body.style.cursor = "pointer";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hovered, disabled, interactive]);

  const handleClick = (event) => {
    event.stopPropagation();
    if (disabled) return;
    openAtRef.current[anchor.index] = lastFrameTimeRef.current;
    onSelect?.(anchor.index);
  };

  const handlePointerOver = (event) => {
    event.stopPropagation();
    if (disabled) return;
    hoveredRef.current[anchor.index] = true;
    setHovered(true);
  };

  const handlePointerOut = (event) => {
    event.stopPropagation();
    hoveredRef.current[anchor.index] = false;
    setHovered(false);
    document.body.style.cursor = "auto";
  };

  return (
    <group
      ref={registerAnchor}
      position={anchor.position}
      rotation={[0, anchor.rotationY || 0, 0]}
    >
      <group
        ref={registerPivot}
      >
        <group
          ref={registerVisual}
        >
          <mesh
            position={[0, -0.045, 0]}
            geometry={resources.stringGeometry}
            material={resources.materials.string}
            scale={[0.003, hovered ? 0.075 : 0.088, 0.003]}
          />
          <mesh
            position={[0, -0.09, 0]}
            geometry={resources.hookGeometry}
            material={resources.materials.string}
          />
          <mesh
            position={[0, -0.16, 0]}
            geometry={resources.bodyGeometry}
            material={hovered ? resources.materials.bodyHover : resources.materials.body}
            castShadow={false}
            receiveShadow={false}
          />
          <group
            ref={registerFlap}
            position={[0, -0.086, 0.01]}
          >
            <mesh
              geometry={resources.flapGeometry}
              material={hovered ? resources.materials.flapHover : resources.materials.flap}
              castShadow={false}
              receiveShadow={false}
            />
          </group>
          <mesh
            position={[0, -0.16, 0.012]}
            scale={[0.019, 0.011, 0.0045]}
            geometry={resources.sealGeometry}
            material={resources.materials.seal}
          />
          {interactive && (
            <mesh
              position={[0, -0.16, 0.002]}
              geometry={resources.hitGeometry}
              material={resources.materials.hit}
              onClick={handleClick}
              onPointerOver={handlePointerOver}
              onPointerOut={handlePointerOut}
            />
          )}
        </group>
      </group>
    </group>
  );
}

function InstancedEnvelopes({
  anchors,
  resources,
  disabled,
  interactive,
  onSelect,
  treeGroupRef,
  swayStateRef,
  bounds,
  hoveredRef,
  openAtRef,
  lastFrameTimeRef,
  startTimeRef,
}) {
  const bodyRef = useRef(null);
  const flapRef = useRef(null);
  const sealRef = useRef(null);
  const stringRef = useRef(null);
  const hookRef = useRef(null);
  const hitRef = useRef(null);
  const pendulumsRef = useRef(anchors.map((anchor) => seededPendulum(anchor.index)));
  const tempPosition = useMemo(() => new THREE.Vector3(), []);
  const tempNormal = useMemo(() => new THREE.Vector3(), []);
  const tempScale = useMemo(() => new THREE.Vector3(), []);
  const tempQuaternion = useMemo(() => new THREE.Quaternion(), []);
  const tempEuler = useMemo(() => new THREE.Euler(), []);
  const worldPosition = useMemo(() => new THREE.Vector3(), []);
  const worldNormal = useMemo(() => new THREE.Vector3(), []);
  const cameraDirection = useMemo(() => new THREE.Vector3(), []);
  const partPosition = useMemo(() => new THREE.Vector3(), []);
  const partScale = useMemo(() => new THREE.Vector3(), []);
  const partEuler = useMemo(() => new THREE.Euler(), []);
  const partQuaternion = useMemo(() => new THREE.Quaternion(), []);
  const anchorMatrix = useMemo(() => new THREE.Matrix4(), []);
  const partMatrix = useMemo(() => new THREE.Matrix4(), []);
  const localMatrix = useMemo(() => new THREE.Matrix4(), []);
  const inverseTreeMatrix = useMemo(() => new THREE.Matrix4(), []);
  const treeLinearMatrix = useMemo(() => new THREE.Matrix3(), []);
  const inverseParentLinearMatrix = useMemo(() => new THREE.Matrix3(), []);
  const tempParentOffset = useMemo(() => new THREE.Vector3(), []);
  const neutralColor = useMemo(() => new THREE.Color("#d3403f"), []);
  const hoverColor = useMemo(() => new THREE.Color("#ff705d"), []);
  const instanceRefs = useMemo(
    () =>
      interactive
        ? [bodyRef, flapRef, sealRef, stringRef, hookRef, hitRef]
        : [bodyRef, flapRef, sealRef, stringRef, hookRef],
    [interactive],
  );

  const writePart = (
    meshRef,
    instanceIndex,
    x,
    y,
    z,
    scaleX,
    scaleY,
    scaleZ,
    rotationX,
    rotationY,
    rotationZ,
  ) => {
    partPosition.set(x, y, z);
    partScale.set(scaleX, scaleY, scaleZ);
    partEuler.set(rotationX, rotationY, rotationZ);
    partQuaternion.setFromEuler(partEuler);
    localMatrix.compose(partPosition, partQuaternion, partScale);
    partMatrix.copy(anchorMatrix).multiply(localMatrix);
    meshRef.current.setMatrixAt(instanceIndex, partMatrix);
  };

  useEffect(() => {
    pendulumsRef.current = anchors.map((anchor) => seededPendulum(anchor.index));
  }, [anchors]);

  const setInstanceMatrices = (time, delta, camera, idleTime = time) => {
    const treeGroup = treeGroupRef.current;
    if (!treeGroup) return;
    treeGroup.updateMatrixWorld(true);
    inverseTreeMatrix.copy(treeGroup.matrixWorld).invert();
    treeLinearMatrix.setFromMatrix4(treeGroup.matrixWorld);
    const sway = swayStateRef.current;
    const dt = Math.max(0.001, Math.min(delta, 0.05));
    if (instanceRefs.some((mesh) => !mesh.current)) return;

    anchors.forEach((anchor, instanceIndex) => {
      const parent = anchor.parent || treeGroup;
      const parentPosition = tempParentOffset.copy(anchor.position);
      if (anchor.applySway) {
        swayOffset(
          anchor.treePosition,
          sway.elapsed,
          sway.pointerX,
          bounds?.min?.y ?? 0,
          bounds?.height ?? 3.45,
          tempNormal,
        );
        inverseParentLinearMatrix
          .setFromMatrix4(parent.matrixWorld)
          .invert();
        tempNormal
          .applyMatrix3(treeLinearMatrix)
          .applyMatrix3(inverseParentLinearMatrix);
        parentPosition.add(tempNormal);
      }
      tempPosition.copy(parentPosition).applyMatrix4(parent.matrixWorld).applyMatrix4(inverseTreeMatrix);
      tempNormal
        .copy(anchor.normal || new THREE.Vector3(0, 0, 1))
        .transformDirection(parent.matrixWorld)
        .transformDirection(inverseTreeMatrix);

      const pendulum =
        pendulumsRef.current[instanceIndex] ||
        (pendulumsRef.current[instanceIndex] = seededPendulum(anchor.index));
      const hovered = Boolean(hoveredRef.current[anchor.index]);
      const drive = hovered ? 0 : sway.angularVelocity;
      stepPendulum(
        pendulum,
        dt,
        -drive * 0.13,
        drive * 0.18,
        pendulum.stiffness,
        pendulum.damping,
      );
      const idle = hovered
        ? 0
        : Math.sin(idleTime * 1.15 + pendulum.phase) * 0.012;

      const start = openAtRef.current[anchor.index];
      const openAge = start === undefined ? -1 : time - start;
      const openProgress =
        openAge < 0
          ? 0
          : openAge < 0.22
            ? openAge / 0.22
            : Math.max(0, 1 - (openAge - 0.22) / 0.42);
      const pop = springPop(
        time - startTimeRef.current - instanceIndex * 0.008,
      );
      const pull = openProgress * 0.4;
      tempPosition.addScaledVector(tempNormal, pull);

      worldPosition.copy(anchor.position).applyMatrix4(parent.matrixWorld);
      cameraDirection
        .copy(camera.position)
        .sub(worldPosition)
        .normalize();
      worldNormal
        .copy(anchor.normal)
        .transformDirection(parent.matrixWorld);
      const facing = worldNormal.dot(cameraDirection);
      const facingScale = THREE.MathUtils.smoothstep(facing, -0.24, 0.22);
      const scale = pop * (hovered ? 1.15 : 1) * facingScale;
      tempEuler.set(pendulum.rx + idle, Math.atan2(tempNormal.x, tempNormal.z), pendulum.rz);
      tempQuaternion.setFromEuler(tempEuler);
      tempScale.setScalar(scale);
      anchorMatrix.compose(tempPosition, tempQuaternion, tempScale);

      writePart(bodyRef, instanceIndex, 0, -0.16, 0, 1, 1, 1, 0, 0, 0);
      writePart(
        flapRef,
        instanceIndex,
        0,
        -0.086,
        0.01,
        1,
        1,
        1,
        -1.45 * openProgress,
        0,
        0,
      );
      writePart(
        sealRef,
        instanceIndex,
        0,
        -0.16,
        0.012,
        0.019,
        0.011,
        0.0045,
        0,
        0,
        0,
      );
      writePart(
        stringRef,
        instanceIndex,
        0,
        -0.045,
        0,
        0.003,
        hovered ? 0.075 : 0.088,
        0.003,
        0,
        0,
        0,
      );
      writePart(hookRef, instanceIndex, 0, -0.09, 0, 1, 1, 1, 0, 0, 0);
      if (interactive) {
        writePart(hitRef, instanceIndex, 0, -0.16, 0.002, 1, 1, 1, 0, 0, 0);
      }
      bodyRef.current.setColorAt(instanceIndex, hovered ? hoverColor : neutralColor);
    });

    instanceRefs.forEach((ref) => {
      ref.current.instanceMatrix.needsUpdate = true;
    });
    if (bodyRef.current?.instanceColor) bodyRef.current.instanceColor.needsUpdate = true;
  };

  useFrame((state, delta) => {
    lastFrameTimeRef.current = state.clock.elapsedTime;
    const sway = swayStateRef?.current || {
      elapsed: state.clock.elapsedTime,
    };
    const motionTime = interactive
      ? state.clock.elapsedTime
      : sway.elapsed;
    if (startTimeRef.current === null) {
      startTimeRef.current = state.clock.elapsedTime;
    }
    setInstanceMatrices(
      state.clock.elapsedTime,
      delta,
      state.camera,
      motionTime,
    );
  });

  const handleClick = (event) => {
    event.stopPropagation();
    if (disabled || event.instanceId === undefined) return;
    const anchor = anchors[event.instanceId];
    if (!anchor) return;
    openAtRef.current[anchor.index] = lastFrameTimeRef.current;
    onSelect?.(anchor.index);
  };
  const handlePointerOver = (event) => {
    event.stopPropagation();
    if (disabled || event.instanceId === undefined) return;
    const anchor = anchors[event.instanceId];
    if (!anchor) return;
    hoveredRef.current[anchor.index] = true;
    document.body.style.cursor = "pointer";
  };
  const handlePointerOut = (event) => {
    event.stopPropagation();
    if (event.instanceId !== undefined) {
      const anchor = anchors[event.instanceId];
      if (anchor) hoveredRef.current[anchor.index] = false;
    }
    document.body.style.cursor = "auto";
  };

  return (
    <>
      <instancedMesh
        ref={bodyRef}
        args={[resources.bodyGeometry, resources.materials.body, anchors.length]}
        castShadow={false}
        receiveShadow={false}
        frustumCulled={false}
      />
      <instancedMesh
        ref={flapRef}
        args={[resources.flapGeometry, resources.materials.flap, anchors.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={sealRef}
        args={[resources.sealGeometry, resources.materials.seal, anchors.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={stringRef}
        args={[resources.stringGeometry, resources.materials.string, anchors.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={hookRef}
        args={[resources.hookGeometry, resources.materials.string, anchors.length]}
        frustumCulled={false}
      />
      {interactive && (
        <instancedMesh
          ref={hitRef}
          args={[resources.hitGeometry, resources.materials.hit, anchors.length]}
          frustumCulled={false}
          onClick={handleClick}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        />
      )}
    </>
  );
}

export default function WishEnvelopes({
  count = 0,
  onSelect,
  disabled = false,
  interactive = false,
  modelUrl = "",
  treeObject = null,
  treeGroupRef,
  supportsBranchAnimation = false,
  boneNodes = [],
  branchNodes = [],
  anchors: suppliedAnchors,
  swayStateRef,
  bounds,
  minDistance = 0.18,
  anchorRange = DEFAULT_ANCHOR_RANGE,
  forceInstanced = false,
}) {
  const resources = useMemo(() => makeEnvelopeResources(), []);
  const resourceLifecycleRef = useRef(0);
  const nodesRef = useRef([]);
  const hoveredRef = useRef([]);
  const openAtRef = useRef([]);
  const lastFrameTimeRef = useRef(0);
  const startTimeRef = useRef(null);
  const pendulumsRef = useRef([]);
  const tempOffset = useMemo(() => new THREE.Vector3(), []);
  const tempNormal = useMemo(() => new THREE.Vector3(), []);
  const tempCameraDirection = useMemo(() => new THREE.Vector3(), []);
  const treeLinearMatrix = useMemo(() => new THREE.Matrix3(), []);
  const inverseParentLinearMatrix = useMemo(() => new THREE.Matrix3(), []);
  const registerNode = useCallback((index, key, node) => {
    nodesRef.current[index] = {
      ...nodesRef.current[index],
      [key]: node,
    };
  }, []);
  useEffect(() => {
    const opacity = interactive ? 1 : 0.66;
    for (const material of [
      resources.materials.body,
      resources.materials.bodyHover,
      resources.materials.flap,
      resources.materials.flapHover,
      resources.materials.seal,
      resources.materials.string,
    ]) {
      material.transparent = !interactive;
      material.opacity = opacity;
      material.depthWrite = interactive;
      material.needsUpdate = true;
    }
  }, [interactive, resources]);

  useEffect(() => {
    if (interactive) return;
    hoveredRef.current = [];
    document.body.style.cursor = "auto";
  }, [interactive]);

  const anchorOptions = useMemo(
    () => ({ count, modelUrl, minDistance, anchorRange }),
    [count, modelUrl, minDistance, anchorRange],
  );
  const generatedAnchors = useMemo(
    () =>
      generateSurfaceAnchors({
        treeObject,
        treeGroup: treeObject?.parent || null,
        count: anchorOptions.count,
        supportsBranchAnimation,
        boneNodes,
        branchNodes,
        minDistance: anchorOptions.minDistance,
        anchorRange: anchorOptions.anchorRange,
      }),
    [
      anchorOptions,
      treeObject,
      supportsBranchAnimation,
      boneNodes,
      branchNodes,
      anchorOptions.anchorRange,
    ],
  );
  const anchors = suppliedAnchors || generatedAnchors;
  const useInstancing = forceInstanced || count > 60;

  useEffect(() => {
    const lifecycle = ++resourceLifecycleRef.current;
    return () => {
      Promise.resolve().then(() => {
        // Defer disposal so StrictMode's effect replay can invalidate this cleanup.
        // eslint-disable-next-line react-hooks/exhaustive-deps
        if (resourceLifecycleRef.current === lifecycle) {
          releaseResources(resources);
          document.body.style.cursor = "auto";
        }
      });
    };
  }, [resources]);

  useEffect(() => {
    pendulumsRef.current = anchors.map((anchor) => seededPendulum(anchor.index));
  }, [anchors]);

  useFrame((state, delta) => {
    if (useInstancing) return;
    lastFrameTimeRef.current = state.clock.elapsedTime;
    if (startTimeRef.current === null) {
      startTimeRef.current = state.clock.elapsedTime;
    }
    const dt = Math.max(0.001, Math.min(delta, 0.05));
    const sway = swayStateRef?.current || {
      elapsed: state.clock.elapsedTime,
      pointerX: 0,
      angularVelocity: 0,
    };
    const motionTime = interactive
      ? state.clock.elapsedTime
      : sway.elapsed;

    anchors.forEach((anchor, anchorPosition) => {
      const nodes = nodesRef.current[anchor.index];
      if (!nodes?.anchor || !nodes.pivot || !nodes.visual) return;
      const pendulum =
        pendulumsRef.current[anchorPosition] ||
        (pendulumsRef.current[anchorPosition] = seededPendulum(anchor.index));
      const hovered = Boolean(hoveredRef.current[anchor.index]);
      const drive = hovered ? 0 : sway.angularVelocity || 0;
      stepPendulum(
        pendulum,
        dt,
        -drive * 0.13,
        drive * 0.18,
        pendulum.stiffness,
        pendulum.damping,
      );
      const idle = hovered
        ? 0
        : Math.sin(motionTime * 1.15 + pendulum.phase) * 0.012;
      nodes.pivot.rotation.set(pendulum.rx + idle, 0, pendulum.rz);

      if (anchor.applySway) {
        const treeGroup = treeGroupRef?.current;
        const parent = anchor.parent || treeGroup;
        swayOffset(
          anchor.treePosition || anchor.position,
          sway.elapsed,
          sway.pointerX,
          bounds?.min?.y ?? 0,
          bounds?.height ?? 3.45,
          tempOffset,
        );
        nodes.anchor.position.copy(anchor.position);
        if (treeGroup && parent) {
          treeLinearMatrix.setFromMatrix4(treeGroup.matrixWorld);
          inverseParentLinearMatrix
            .setFromMatrix4(parent.matrixWorld)
            .invert();
          tempOffset
            .applyMatrix3(treeLinearMatrix)
            .applyMatrix3(inverseParentLinearMatrix);
        }
        nodes.anchor.position.add(tempOffset);
      }

      const openStart = openAtRef.current[anchor.index];
      const openAge =
        openStart === undefined ? -1 : state.clock.elapsedTime - openStart;
      const openProgress =
        openAge < 0
          ? 0
          : openAge < 0.22
            ? openAge / 0.22
            : Math.max(0, 1 - (openAge - 0.22) / 0.42);
      const entrance = springPop(
        state.clock.elapsedTime -
          startTimeRef.current -
          anchorPosition * 0.008,
      );
      const facingParent = anchor.parent || treeGroupRef?.current;
      let facingScale = 1;
      if (facingParent && treeGroupRef?.current && nodes.anchor) {
        nodes.anchor.updateWorldMatrix(true, false);
        nodes.anchor.getWorldPosition(tempOffset);
        tempNormal.copy(anchor.normal).transformDirection(facingParent.matrixWorld);
        tempCameraDirection
          .copy(state.camera.position)
          .sub(tempOffset)
          .normalize();
        facingScale = THREE.MathUtils.smoothstep(
          tempNormal.dot(tempCameraDirection),
          -0.24,
          0.22,
        );
      }
      const scale = entrance * (hovered ? 1.15 : 1) * facingScale;
      nodes.visual.scale.setScalar(scale);
      nodes.visual.position.z = openProgress * 0.4;
      if (nodes.flap) nodes.flap.rotation.x = -1.45 * openProgress;
    });
  });

  if (!anchors.length || count <= 0) return null;

  if (useInstancing) {
    return (
      <InstancedEnvelopes
        anchors={anchors}
        resources={resources}
        disabled={disabled}
        interactive={interactive}
        onSelect={onSelect}
        treeGroupRef={treeGroupRef}
        swayStateRef={swayStateRef}
        bounds={bounds}
        hoveredRef={hoveredRef}
        openAtRef={openAtRef}
        lastFrameTimeRef={lastFrameTimeRef}
        startTimeRef={startTimeRef}
      />
    );
  }

  return anchors.map((anchor) => {
    const visual = (
      <EnvelopeVisual
        key={`wish-envelope-${anchor.index}`}
        anchor={anchor}
        resources={resources}
        disabled={disabled}
        interactive={interactive}
        onSelect={onSelect}
        registerNode={registerNode}
        hoveredRef={hoveredRef}
        openAtRef={openAtRef}
        lastFrameTimeRef={lastFrameTimeRef}
      />
    );
    const target = anchor.parent;
    if (target && target !== treeObject?.parent) {
      return (
        <Fragment key={`wish-portal-${anchor.index}`}>
          {createPortal(visual, target)}
        </Fragment>
      );
    }
    return visual;
  });
}
