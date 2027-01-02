import { ThreeCanvas } from "@remotion/three";
import { ReactNode, useMemo } from "react";
import { random, useVideoConfig } from "remotion";
import * as THREE from "three";

export type WorldColors = { skyTop: string; horizon: string; ground: string };

const Sky = ({ top, horizon }: { top: string; horizon: string }) => {
  const map = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 512;
    const g = c.getContext("2d")!;
    const s = g.createLinearGradient(0, 0, 0, 262);
    s.addColorStop(0, top); s.addColorStop(1, horizon);
    g.fillStyle = s; g.fillRect(0, 0, 1024, 512);
    g.filter = "blur(9px)"; g.fillStyle = "rgba(255,255,255,0.5)";
    for (let i = 0; i < 90; i++) {
      g.beginPath();
      g.ellipse(random(`cx${i}`) * 1024, 130 + random(`cy${i}`) * 95, 12 + random(`cr${i}`) * 34, 6 + random(`ch${i}`) * 9, 0, 0, 7);
      g.fill();
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, [top, horizon]);
  return (
    <mesh>
      <sphereGeometry args={[150, 48, 24]} />
      <meshBasicMaterial map={map} side={THREE.BackSide} fog={false} toneMapped={false} />
    </mesh>
  );
};

const Ground = ({ color }: { color: string }) => {
  const map = useMemo(() => {
    const c = document.createElement("canvas"); c.width = c.height = 512;
    const g = c.getContext("2d")!;
    g.fillStyle = color; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5000; i++) {
      g.fillStyle = random(`s${i}`) > 0.5 ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.12)";
      g.fillRect(random(`x${i}`) * 512, random(`y${i}`) * 512, 2 + random(`w${i}`) * 6, 2 + random(`h${i}`) * 4);
    }
    g.strokeStyle = "rgba(0,0,0,0.22)"; g.lineWidth = 4; g.strokeRect(0, 0, 512, 512);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 60); t.anisotropy = 8;
    return t;
  }, [color]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[240, 240]} />
      <meshStandardMaterial map={map} roughness={0.9} />
    </mesh>
  );
};

/** Sun, sky light, haze, textured ground. Each subject adds its own set as children. */
export const World = ({ colors, children }: { colors: WorldColors; children: ReactNode }) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true }}>
      <fog attach="fog" args={[colors.horizon, 18, 85]} />
      <ambientLight intensity={0.6} />
      <hemisphereLight args={[colors.skyTop, colors.ground, 2.2]} />
      <directionalLight position={[8, 12, 7]} intensity={2.4} color="#fff0d0" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-18} shadow-camera-right={18}
        shadow-camera-top={18} shadow-camera-bottom={-18} shadow-bias={-0.0005} />
      <Sky top={colors.skyTop} horizon={colors.horizon} />
      <Ground color={colors.ground} />
      {children}
    </ThreeCanvas>
  );
};
