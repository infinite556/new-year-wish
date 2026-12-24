"use client";

import { ContactShadows, Environment, Lightformer } from "@react-three/drei";

/**
 * Lightweight, zero-overhead PBR lighting and baked contact shadow catcher
 * that blends transparently with the project's frosted winter UI.
 */
export default function WinterRoomEnvironment() {
  return (
    <>
      {/* Baked once at mount for crisp ornament & star reflections */}
      <Environment resolution={128} frames={1} background={false}>
        <group rotation={[0, 0.25, 0]}>
          <Lightformer
            form="rect"
            intensity={1.6}
            color="#fff2dc"
            position={[0, 5.5, 1]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[10, 10, 1]}
          />
          <Lightformer
            form="circle"
            intensity={2.2}
            color="#ffb56b"
            position={[-4.5, 2.0, 2.5]}
            rotation={[0, Math.PI / 3, 0]}
            scale={[3.2, 3.2, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.4}
            color="#b8d9f8"
            position={[5, 2.8, 1.5]}
            rotation={[0, -Math.PI / 2.6, 0]}
            scale={[3.5, 5, 1]}
          />
          <Lightformer
            form="ring"
            intensity={1.5}
            color="#fff6e3"
            position={[0.8, 2.6, 5.5]}
            scale={[2.4, 2.4, 1]}
          />
        </group>
      </Environment>

      {/* Balanced daylight-winter + warm holiday interior lighting */}
      <ambientLight intensity={0.48} color="#eef5ff" />
      <hemisphereLight args={["#dceeff", "#423022", 0.52]} />

      {/* Primary warm key light */}
      <directionalLight
        position={[3.2, 5.2, 4.5]}
        intensity={1.85}
        color="#fff0d6"
        castShadow
        shadow-mapSize={[512, 512]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
        shadow-camera-near={1}
        shadow-camera-far={14}
        shadow-camera-left={-2.2}
        shadow-camera-right={2.2}
        shadow-camera-top={4.0}
        shadow-camera-bottom={-0.5}
      />

      {/* Cool fill preserves foliage detail in the shadows. */}
      <directionalLight
        position={[-3.4, 3.8, 2.2]}
        intensity={0.48}
        color="#c5ddff"
      />

      {/* Warm golden fill from lower-left */}
      <directionalLight
        position={[-3.0, 2.0, 2.5]}
        intensity={0.62}
        color="#ffc785"
      />

      {/* Transparent floor shadow catcher */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[2.6, 32]} />
        <shadowMaterial transparent opacity={0.18} color="#0c2a42" />
      </mesh>

      {/* Baked once (frames={1}) so there is zero per-frame offscreen render cost */}
      <ContactShadows
        frames={1}
        position={[0, 0.004, 0]}
        opacity={0.38}
        scale={3.6}
        blur={2.2}
        far={2.6}
        resolution={256}
        color="#0c2a42"
      />
    </>
  );
}
