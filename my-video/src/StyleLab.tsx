import { AbsoluteFill } from "remotion";
import { CameraRig, Captions, CharacterBuilder, World } from "./style";
import cast from "../character-cast.json";
import type { CharacterDef } from "./style";
import { LAB_CAMERA } from "./labCamera";

const Box = ({ p, s, c }: { p: [number, number, number]; s: [number, number, number]; c: string }) => (
  <mesh position={p} castShadow receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={0.8} />
  </mesh>
);
const words = ["This", "is", "a", "style", "test."].map((text, i) => ({ text, from: i * 18, to: (i + 1) * 18 }));

/** Test scene only. Checks the locked modules. Not a story video. */
export const StyleLab = () => (
  <AbsoluteFill>
    <World colors={{ skyTop: "#1f6fd1", horizon: "#b9dcf2", ground: "#b98a5a" }}>
      <CameraRig keys={LAB_CAMERA} />
      {Array.from({ length: 12 }, (_, i) => {
        const side = i % 2 ? 1 : -1, z = -2 - Math.floor(i / 2) * 5, h = 3 + (i % 5);
        return (
          <group key={i}>
            <Box p={[side * 5.5, h / 2, z]} s={[3, h, 3.5]} c={["#c95a3c", "#2f8f83", "#d9a441"][i % 3]} />
            <Box p={[side * 5.5, h + 0.15, z]} s={[3.4, 0.3, 3.9]} c="#5b3a2e" />
            {[1.2, 2.4].map((y) => [-1, 0, 1].map((k) => (
              <Box key={`${y}${k}`} p={[side * 3.97, y, z + k]} s={[0.08, 0.7, 0.55]} c="#24405c" />
            )))}
          </group>
        );
      })}
      <Box p={[2.4, 0.5, -1.5]} s={[1, 1, 1]} c="#8a5a32" />
      <Box p={[2.6, 1.3, -1.5]} s={[0.6, 0.6, 0.6]} c="#9c6a3e" />
      {(cast.characters as CharacterDef[]).slice(0, 2).map((def, i) => (
        <CharacterBuilder key={def.id} def={def} position={[i * 2 - 1, 0, -i * 0.4]} />
      ))}
    </World>
    <Captions words={words} />
  </AbsoluteFill>
);

