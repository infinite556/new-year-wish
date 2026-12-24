"use client";

import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { Canvas, useThree } from "@react-three/fiber";
import {
  Html,
  PerspectiveCamera,
  useGLTF,
  useProgress,
} from "@react-three/drei";
import BotanicalChristmasTree from "./BotanicalChristmasTree";
import GlbChristmasTree from "./GlbChristmasTree";
import WinterRoomEnvironment from "./WinterRoomEnvironment";

const DEFAULT_TREE_MODEL_URL = "/2.5k_followers_christmas_special.glb";
const TREE_CENTER_Y = 1.975;
const TREE_FRAME_HEIGHT = 3.95;
const TREE_FRAME_WIDTH = 2.48;
const CAMERA_FOV_DEG = 34;

/**
 * Keeps the fixed front-facing PerspectiveCamera dead-center in front of the
 * tree and computes exact framing distance for any desktop/mobile aspect ratio
 * without OrbitControls, rotation, pan, or zoom.
 */
function ResponsiveFixedCamera() {
  const size = useThree((state) => state.size);
  const cameraRef = useRef(null);

  const aspect = Math.max(0.45, size.width / Math.max(1, size.height));
  const vFovRad = THREE.MathUtils.degToRad(CAMERA_FOV_DEG);
  const tanHalfV = Math.tan(vFovRad / 2);
  const distForHeight = TREE_FRAME_HEIGHT / 2 / tanHalfV;
  const distForWidth = TREE_FRAME_WIDTH / 2 / (tanHalfV * aspect);
  const distance = Math.max(distForHeight, distForWidth);

  useEffect(() => {
    const cam = cameraRef.current;
    if (!cam) return;
    cam.position.set(0, TREE_CENTER_Y, distance);
    cam.lookAt(0, TREE_CENTER_Y, 0);
    cam.updateProjectionMatrix();
  }, [distance]);

  return (
    <PerspectiveCamera
      ref={cameraRef}
      makeDefault
      fov={CAMERA_FOV_DEG}
      near={0.1}
      far={40}
      position={[0, TREE_CENTER_Y, distance]}
    />
  );
}

class SceneErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

class TreeModelErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error("Christmas tree GLB failed to load; using the built-in tree.", error);
    this.props.onError?.(error);
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

function TreeModelLoading() {
  const { progress } = useProgress();
  return (
    <Html center>
      <div className="tree-model-loading" role="status" aria-live="polite">
        Preparing the tree… {Math.round(progress)}%
      </div>
    </Html>
  );
}

function InstantTreePlaceholder({ count, onEnvelope, disabled, interactive }) {
  return (
    <>
      <BotanicalChristmasTree
        count={count}
        onEnvelope={onEnvelope}
        disabled={disabled}
        interactive={interactive}
      />
      <TreeModelLoading />
    </>
  );
}

function WebGLFallback({
  count,
  onEnvelope,
  disabled,
  interactive,
  reason,
}) {
  return (
    <div className="tree-fallback" role="region" aria-label="Christmas tree fallback">
      <div className="tree-fallback-card">
        <span className="tree-fallback-star" aria-hidden="true">✦</span>
        <h2>3D View Unavailable</h2>
        <p>
          {reason ||
            "Your browser or device could not initialize WebGL for the 3D tree scene."}
        </p>
        {interactive && count > 0 && (
          <div className="tree-fallback-envelopes">
            {Array.from({ length: count }, (_, index) => (
              <button
                key={index}
                type="button"
                className="tree-fallback-envelope"
                disabled={disabled}
                onClick={() => onEnvelope?.(index)}
                aria-label={`Open sealed wish ${index + 1}`}
              >
                ✉ Wish {index + 1}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function detectWebGLSupport() {
  if (typeof window === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl")),
    );
  } catch {
    return false;
  }
}

/**
 * Full 3D Christmas Tree Canvas experience with fixed front-facing camera,
 * warm winter room lighting, WebGL fallback, and GLB/procedural tree support.
 */
export default function ChristmasTreeCanvas({
  count = 0,
  onEnvelope,
  disabled = false,
  interactive = false,
  modelUrl,
  treeConfig,
}) {
  const [webglReady] = useState(() => detectWebGLSupport());
  const [contextLost, setContextLost] = useState(false);
  const [canvasElement, setCanvasElement] = useState(null);
  const [failedModelUrl, setFailedModelUrl] = useState(null);
  const [modelRetry, setModelRetry] = useState(0);
  const [treeCapabilities, setTreeCapabilities] = useState(null);
  const activeModelUrl =
    modelUrl ||
    treeConfig?.modelUrl ||
    process.env.NEXT_PUBLIC_TREE_MODEL_URL ||
    DEFAULT_TREE_MODEL_URL;
  const activeTreeConfig = treeConfig || {
    modelUrl: activeModelUrl,
    height: TREE_FRAME_HEIGHT,
    anchorRange: [0.18, 0.85],
    minDistance: 0.18,
    rotationLimit: 25,
  };
  const rotationLimit = THREE.MathUtils.degToRad(
    activeTreeConfig.rotationLimit ?? 25,
  );

  useEffect(() => {
    if (!canvasElement) return undefined;
    const onLost = (e) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => {
      setContextLost(false);
    };
    canvasElement.addEventListener("webglcontextlost", onLost, false);
    canvasElement.addEventListener("webglcontextrestored", onRestored, false);
    return () => {
      canvasElement.removeEventListener("webglcontextlost", onLost, false);
      canvasElement.removeEventListener("webglcontextrestored", onRestored, false);
    };
  }, [canvasElement]);

  const handleCreated = useCallback(({ gl }) => {
    setCanvasElement(gl.domElement);
  }, []);

  const handleModelError = useCallback(() => {
    setFailedModelUrl(activeModelUrl);
  }, [activeModelUrl]);
  const retryModel = useCallback(() => {
    useGLTF.clear(activeModelUrl);
    setFailedModelUrl(null);
    setModelRetry((retry) => retry + 1);
  }, [activeModelUrl]);

  const fallbackUi = (
    <WebGLFallback
      count={count}
      onEnvelope={onEnvelope}
      disabled={disabled}
      interactive={interactive}
      reason={
        contextLost
          ? "3D graphics context was interrupted. Reload the page to restore the scene."
          : undefined
      }
    />
  );

  if (!webglReady || contextLost) {
    return fallbackUi;
  }

  return (
    <SceneErrorBoundary fallback={fallbackUi}>
      <div
        className={`tree-canvas-wrap ${interactive ? "" : "tree-canvas-wrap-readonly"}`}
        data-supports-branch-animation={
          treeCapabilities
            ? String(treeCapabilities.supportsBranchAnimation)
            : "detecting"
        }
        aria-label={
          interactive
            ? `Interactive 3D Christmas tree with ${count} sealed ${
                count === 1 ? "wish" : "wishes"
              }`
            : `View-only 3D Christmas tree with ${count} sealed ${
                count === 1 ? "wish" : "wishes"
              }`
        }
      >
        <Canvas
          shadows="percentage"
          style={{ pointerEvents: interactive ? "auto" : "none" }}
          dpr={[1, 1.5]}
          frameloop="always"
          camera={{ fov: CAMERA_FOV_DEG, near: 0.1, far: 40, position: [0, TREE_CENTER_Y, 6.5] }}
          gl={{
            alpha: true,
            antialias: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
          onCreated={handleCreated}
        >
          <ResponsiveFixedCamera />
          <WinterRoomEnvironment />
          <Suspense
            fallback={
              <InstantTreePlaceholder
                count={count}
                onEnvelope={onEnvelope}
                disabled={disabled}
                interactive={interactive}
              />
            }
          >
            <TreeModelErrorBoundary
              key={`${activeModelUrl}:${modelRetry}`}
              onError={handleModelError}
              fallback={
                <BotanicalChristmasTree
                  count={count}
                  onEnvelope={onEnvelope}
                  disabled={disabled}
                  interactive={interactive}
                />
              }
            >
              <GlbChristmasTree
                modelUrl={activeModelUrl}
                count={count}
                onEnvelope={onEnvelope}
                disabled={disabled}
                interactive={interactive}
                onCapabilityDetected={setTreeCapabilities}
                height={activeTreeConfig.height ?? TREE_FRAME_HEIGHT}
                anchorRange={activeTreeConfig.anchorRange ?? [0.18, 0.85]}
                minDistance={activeTreeConfig.minDistance ?? 0.18}
                rotationLimit={rotationLimit}
              />
            </TreeModelErrorBoundary>
          </Suspense>
        </Canvas>

        {interactive && count > 0 && (
          <div className="tree-envelope-sr-list" role="group" aria-label="Wish envelopes">
            {Array.from({ length: count }, (_, index) => (
              <button
                key={index}
                type="button"
                disabled={disabled}
                onClick={() => onEnvelope?.(index)}
                aria-label={`Open sealed wish ${index + 1}`}
              >
                Wish {index + 1}
              </button>
            ))}
          </div>
        )}
        {interactive && (
          <div className="tree-controls-bar">
            <span className="tree-controls-hint">
              Move to sway the tree
              {count > 0 ? " · Select an envelope to open" : ""}
            </span>
          </div>
        )}
        {failedModelUrl === activeModelUrl && (
          <div className="tree-model-fallback-notice" role="status">
            <span>The tree model could not load; showing the built-in tree instead.</span>
            <button type="button" onClick={retryModel}>
              Retry
            </button>
          </div>
        )}
        {activeTreeConfig.credit && activeTreeConfig.source && (
          <div className="tree-model-credit">
            <a
              href={activeTreeConfig.source}
              target="_blank"
              rel="noreferrer"
            >
              {activeTreeConfig.name}
            </a>{" "}
            by{" "}
            {activeTreeConfig.creator}
            {" · "}
            {activeTreeConfig.licenseUrl ? (
              <a href={activeTreeConfig.licenseUrl} target="_blank" rel="noreferrer">
                {activeTreeConfig.license}
              </a>
            ) : (
              activeTreeConfig.license
            )}
          </div>
        )}
      </div>
    </SceneErrorBoundary>
  );
}
