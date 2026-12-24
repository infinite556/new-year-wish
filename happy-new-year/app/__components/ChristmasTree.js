"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { useGLTF } from "@react-three/drei";

const DEFAULT_TREE_MODEL_URL = "/2.5k_followers_christmas_special.glb";

function TreeLoadingStage() {
  return (
    <div className="tree-canvas-loading" role="status" aria-live="polite">
      <div className="tree-loading-emblem" aria-hidden="true">
        ✦
      </div>
      <p>Preparing the winter tree…</p>
    </div>
  );
}

const ChristmasTreeCanvas = dynamic(
  () => import("./three/ChristmasTreeCanvas"),
  {
    ssr: false,
    loading: () => <TreeLoadingStage />,
  },
);

export default function ChristmasTree({
  count = 0,
  onEnvelope,
  disabled = false,
  interactive = false,
  modelUrl,
  treeConfig,
}) {
  const configuredModelUrl =
    modelUrl ||
    treeConfig?.modelUrl ||
    process.env.NEXT_PUBLIC_TREE_MODEL_URL ||
    DEFAULT_TREE_MODEL_URL;

  useEffect(() => {
    useGLTF.preload(configuredModelUrl, true);
  }, [configuredModelUrl]);

  return (
    <ChristmasTreeCanvas
      count={count}
      onEnvelope={onEnvelope}
      disabled={disabled}
      interactive={interactive}
      modelUrl={configuredModelUrl}
      treeConfig={treeConfig}
    />
  );
}

