import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from "remotion";
import cast from "../character-cast.json";
import { CameraRig, CharacterBuilder, CharacterDef, frameShot, Framing, SPEC } from "./style";

const ORDER: Framing[] = ["hero", "medium", "wide"];
const { width, height, fps } = SPEC.video;

/** Calibration frames on a flat backdrop: frame 0 hero, 1 medium, 2 wide. Not a scene. */
const ScaleQC = ({ part }: { part?: "skull" }) => {
  const i = useCurrentFrame();
  const shot = { ...frameShot(0, ORDER[i], [0, 0, 0]) };
  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height}>
        <color attach="background" args={["#d9d2c7"]} />
        <CameraRig keys={[shot]} />
        <CharacterBuilder key={i} def={cast.characters[0] as CharacterDef} position={[0, 0, 0]} part={part} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

registerRoot(() => (
  <Composition id="ScaleQC" component={ScaleQC} width={width} height={height} fps={fps} durationInFrames={3} defaultProps={{}} />
));
