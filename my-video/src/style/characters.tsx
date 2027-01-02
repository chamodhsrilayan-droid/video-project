import { useEffect, useMemo } from "react";
import { Easing, interpolate, random, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Acting, CARD, CharacterDef, drawCharacter, Expression, mixPose, PoseName, POSES, W as HEAD_PX } from "./characterCard";
import { SPEC } from "./spec";

export * from "./characterCard";

/** 0 to 1 with three beats: anticipate (dips below 0), action (overshoots), settle. */
export const threeBeat = (frame: number, start: number) => {
  const { anticipate: a, action: b, settle: s } = SPEC.character.gesture;
  return interpolate(frame - start, [0, a, a + b, a + b + s], [0, -0.18, 1.12, 1], {
    easing: Easing.inOut(Easing.quad), extrapolateLeft: "clamp", extrapolateRight: "clamp" });
};

export type Gesture = { at: number; pose: PoseName; expression?: Expression };

/** Pose and face at a frame. Each gesture starts from the one before it. */
export const actAt = (frame: number, gestures: Gesture[] = []): Pick<Acting, "pose" | "expression"> => {
  let from: PoseName = "stand", expression: Expression = "calm", pose = POSES[from] as ReturnType<typeof mixPose>;
  for (const g of gestures) {
    if (frame < g.at) break;
    pose = mixPose(POSES[from], POSES[g.pose], threeBeat(frame, g.at));
    from = g.pose;
    if (g.expression && frame >= g.at + SPEC.character.gesture.anticipate) expression = g.expression;
  }
  return { pose, expression };
};

/** World reaction hook: an event at a frame lifts hats and startles the face. */
export const worldReaction = (frame: number, at?: number) => {
  if (at === undefined || frame < at || frame > at + 24) return { hatLift: 0, startled: false };
  const t = (frame - at) / 24;
  return { hatLift: Math.sin(t * Math.PI) * 90, startled: true };
};

export type CharacterProps = {
  position: [number, number, number]; /** QC only: draw one part */ part?: Acting["part"]; yaw?: number; turn?: number; light?: number;
  gestures?: Gesture[]; reactAt?: number;
};

/** Builds one cast member as a flat card standing in the world. */
export const createCharacter = (def: CharacterDef) => {
  const Member = ({ position, part, yaw = 0, turn = 0, light = 1, gestures, reactAt }: CharacterProps) => {
    const now = useCurrentFrame();
    const frame = now + Math.floor(random(def.id) * 100);
    const map = useMemo(() => {
      const c = document.createElement("canvas");
      c.width = CARD.width; c.height = CARD.height;
      const act = actAt(now, gestures), r = worldReaction(now, reactAt);
      drawCharacter(c.getContext("2d")!, def, { ...act, expression: r.startled ? "shock" : act.expression, turn, light, frame, hatLift: r.hatLift, part });
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    }, [now, frame, turn, light, gestures, reactAt, part]);
    // Fixed world scale: 1 unit = 1 head width. The feet stand on position.y.
    const w = CARD.width / HEAD_PX, h = CARD.height / HEAD_PX, below = (CARD.height - CARD.footY) / HEAD_PX;
    useEffect(() => () => map.dispose(), [map]);
    return (
      <group position={position} rotation={[0, yaw, 0]}>
        <mesh position={[0, h / 2 - below, 0]} castShadow>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial map={map} transparent alphaTest={0.5} toneMapped={false} />
        </mesh>
      </group>
    );
  };
  Member.displayName = def.id;
  return Member;
};

export const CharacterBuilder = ({ def, ...props }: CharacterProps & { def: CharacterDef }) => {
  const Member = useMemo(() => createCharacter(def), [def]);
  return <Member {...props} />;
};
