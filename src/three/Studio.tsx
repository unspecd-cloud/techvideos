import React, { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useCurrentFrame } from "remotion";
import { AMBIENT, STUDIO } from "../theme";
import { drift } from "../lib/motion";
import { contactShadowTexture } from "./textures";
import { UNITS_PER_MM as MM } from "./PhoneModel";

/**
 * Procedural studio: environment reflections (no external HDR files),
 * 3-point lighting and a soft shadow-catching floor.
 */
export const Studio: React.FC<{
  floorY?: number;
  /** "brand": cool blue rim/fill (SpecDrop look). "neutral": white product-studio light. */
  tone?: "brand" | "neutral";
  /** Faint lit floor pool so soft shadows stay visible on a black background. */
  floorPool?: boolean;
}> = ({ floorY = STUDIO.floorY, tone = "brand", floorPool = false }) => {
  const { gl, scene } = useThree();
  const neutral = tone === "neutral";

  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = neutral ? 1.0 : STUDIO.exposure;
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
    scene.environment = env;
    scene.environmentIntensity = neutral ? 0.5 : STUDIO.envIntensity;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, neutral]);

  return (
    <>
      {/* Key */}
      <directionalLight
        position={[...STUDIO.key.position]}
        intensity={neutral ? 2.6 : STUDIO.key.intensity}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-camera-near={0.5}
        shadow-camera-far={20}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-radius={6}
      />
      {/* Fill */}
      <directionalLight position={[...STUDIO.fill.position]} intensity={neutral ? 0.55 : STUDIO.fill.intensity} color={neutral ? "#f4f6fa" : STUDIO.fill.color} />
      {/* Rim / back light – separates the silhouette from the dark background */}
      <directionalLight position={[...STUDIO.rim.position]} intensity={neutral ? 2.4 : STUDIO.rim.intensity} color={neutral ? "#ffffff" : STUDIO.rim.color} />
      <ambientLight intensity={0.08} />

      {floorPool ? <FloorPool floorY={floorY} /> : null}
      {/* Shadow catcher */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, floorY, 0]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <shadowMaterial transparent opacity={STUDIO.shadowOpacity} />
      </mesh>
    </>
  );
};

/** Very faint grey light pool on the floor; shadows read against it. */
const FloorPool: React.FC<{ floorY: number }> = ({ floorY }) => {
  const tex = useMemo(() => {
    const S = 512;
    const c = document.createElement("canvas");
    c.width = S;
    c.height = S;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0, "rgba(255,255,255,0.075)");
    g.addColorStop(0.55, "rgba(255,255,255,0.03)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    return new THREE.CanvasTexture(c);
  }, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, floorY - 0.001, 0]} scale={[9, 5, 1]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
};

/** Soft blob shadow directly under a floating device. Fades as it rises. */
export const ContactShadow: React.FC<{ x?: number; z?: number; floorY?: number; height: number; width?: number }> = ({
  x = 0,
  z = 0,
  floorY = STUDIO.floorY,
  height,
  width = 1.5,
}) => {
  const tex = useMemo(() => contactShadowTexture(), []);
  const lift = Math.max(0, height);
  const s = width * (1 + lift * 0.35);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, floorY + 0.002, z]} scale={[s, s * 0.45, 1]} renderOrder={1}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} opacity={0.7 / (1 + lift * 0.9)} toneMapped={false} />
    </mesh>
  );
};

/**
 * Idle motion for any device: gentle sway + bob (sine, never linear) with a
 * matching contact shadow. Wrap PhoneModel / TabletModel / LaptopModel in it.
 */
export const FloatingDevice: React.FC<{
  children: React.ReactNode;
  position?: [number, number, number];
  /** Extra Y rotation (radians) added to the idle sway. */
  rotationY?: number;
  rotationX?: number;
  scale?: number;
  phase?: number;
  floorY?: number;
  shadowWidth?: number;
}> = ({ children, position = [0, 0, 0], rotationY = 0, rotationX = 0, scale = 1, phase = 0, floorY = STUDIO.floorY, shadowWidth = 1.4 }) => {
  const frame = useCurrentFrame();
  const bob = drift(frame, AMBIENT.deviceBobPeriod, AMBIENT.deviceBob, phase);
  const sway = drift(frame, AMBIENT.deviceSwayPeriod, AMBIENT.deviceSway, phase * 1.7);
  const tilt = drift(frame, AMBIENT.deviceSwayPeriod * 1.3, 0.06, phase + 1);
  const [x, y, z] = position;
  const bottom = y + bob - scale; // phone is ~2 units tall → half height = scale
  return (
    <>
      <group position={[x, y + bob, z]} rotation={[tilt + rotationX, sway + rotationY, tilt * 0.4]} scale={scale}>
        {children}
      </group>
      <ContactShadow x={x} z={z} floorY={floorY} height={bottom - floorY} width={shadowWidth * scale} />
    </>
  );
};

/**
 * A neutral product studio, identical for every device in the frame:
 * - environment map built from large soft boxes (gives the long, soft
 *   highlights on metal and glass that read as "real", not plastic)
 * - one soft key light from the front-top, two symmetric rim lights
 * Pair it with ContactShadow under each device.
 * Light positions are in millimetres and converted with UNITS_PER_MM.
 * The setup is mirror-symmetric, so both brands are lit exactly the same.
 */
export const ProductStudio: React.FC<{ exposure?: number; keyIntensity?: number }> = ({ exposure = 1, keyIntensity = 1 }) => {
  const { gl, scene } = useThree();
  // Built synchronously on first render so the very first frame is lit.
  const envTex = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = new THREE.Scene();
    env.background = new THREE.Color("#050505");
    // Soft boxes with feathered edges: reflections fall off gently instead
    // of ending in a hard line.
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(128, 128, 20, 128, 128, 128);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.55, "#bfbfbf");
    grad.addColorStop(1, "#000000");
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    const feather = new THREE.CanvasTexture(c);
    const box = (w: number, h: number, pos: [number, number, number], rot: [number, number, number], intensity: number) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(intensity, intensity, intensity),
          map: feather,
          side: THREE.DoubleSide,
        })
      );
      m.position.set(...pos);
      m.rotation.set(...rot);
      env.add(m);
    };
    // Large overhead soft box.
    box(16, 10, [0, 9, 0], [Math.PI / 2, 0, 0], 4.5);
    // Two tall strip lights, mirror-symmetric (front-left and front-right).
    box(4, 14, [-8, 1, 4], [0, Math.PI / 2.6, 0], 2.2);
    box(4, 14, [8, 1, 4], [0, -Math.PI / 2.6, 0], 2.2);
    // Same pair behind, so backs get the same treatment as fronts.
    box(4, 14, [-8, 1, -4], [0, -Math.PI / 2.6, 0], 2.2);
    box(4, 14, [8, 1, -4], [0, Math.PI / 2.6, 0], 2.2);
    // Faint fills front and back so dark finishes keep their shape.
    box(16, 8, [0, 2, 10], [0, Math.PI, 0], 1.1);
    box(16, 8, [0, 2, -10], [0, 0, 0], 1.1);
    const rt = pmrem.fromScene(env, 0.035);
    pmrem.dispose();
    return rt.texture;
  }, [gl]);
  scene.environment = envTex;
  scene.environmentIntensity = 1.0;
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.outputColorSpace = THREE.SRGBColorSpace;

  gl.toneMappingExposure = exposure;

  return (
    <>
      <ambientLight intensity={0.12} />
      <spotLight
        position={[0, 520 * MM, 620 * MM]}
        angle={0.32}
        penumbra={1}
        decay={0}
        intensity={2.6 * keyIntensity}
        color="#fffaf3"
      />
      <directionalLight position={[-400 * MM, 150 * MM, -380 * MM]} intensity={1.6} color="#e9f0ff" />
      <directionalLight position={[400 * MM, 150 * MM, -380 * MM]} intensity={1.6} color="#e9f0ff" />
      <directionalLight position={[-420 * MM, 160 * MM, 380 * MM]} intensity={1.0} color="#fff8f0" />
      <directionalLight position={[420 * MM, 160 * MM, 380 * MM]} intensity={1.0} color="#fff8f0" />
    </>
  );
};
