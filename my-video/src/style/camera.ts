import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { SPEC } from "./spec";

export type Shot = { frame: number; pos: [number, number, number]; look: [number, number, number] };

export const cameraAt = (keys: Shot[], frame: number) => {
  let i = 0;
  while (i < keys.length - 2 && frame >= keys[i + 1].frame) i++;
  const a = keys[i];
  const b = keys[i + 1] ?? a;
  const t = b === a ? 0 : interpolate(frame, [a.frame, b.frame], [0, 1], {
    easing: Easing.inOut(Easing.cubic), extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const mix = (x: number[], y: number[]) => x.map((v, k) => v + (y[k] - v) * t) as [number, number, number];
  const pos = mix(a.pos, b.pos);
  pos[0] += Math.sin(frame / 37) * SPEC.camera.driftUnits;
  pos[1] += Math.sin(frame / 53) * SPEC.camera.driftUnits * 0.5;
  return { pos, look: mix(a.look, b.look) };
};

/** Rule 13. Returns a list of failures. Empty means pass. */
export const checkCamera = (keys: Shot[]) => {
  const fails: string[] = [];
  keys.slice(1).forEach((k, i) => {
    if (k.frame - keys[i].frame < SPEC.camera.minMoveFrames) fails.push(`move to frame ${k.frame} is too short`);
  });
  const dir = (f: number) => {
    const c = cameraAt(keys, f);
    return new THREE.Vector3(...c.look).sub(new THREE.Vector3(...c.pos)).normalize();
  };
  for (let f = keys[0].frame + 1; f <= keys[keys.length - 1].frame; f++) {
    const deg = THREE.MathUtils.radToDeg(dir(f).angleTo(dir(f - 1)));
    if (deg > SPEC.camera.maxTurnDegPerFrame) fails.push(`frame ${f} turns ${deg.toFixed(1)} degrees`);
  }
  return fails;
};

export const CameraRig = ({ keys }: { keys: Shot[] }) => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    const c = cameraAt(keys, frame);
    camera.fov = SPEC.camera.fov;
    camera.position.set(...c.pos);
    camera.lookAt(...c.look);
    camera.updateProjectionMatrix();
  }, [camera, frame, keys]);
  return null;
};
