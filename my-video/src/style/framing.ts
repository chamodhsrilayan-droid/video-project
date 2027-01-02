import type { Shot } from "./camera";
import { SPEC } from "./spec";

const S = SPEC.SCALE_LOCK;
export type Framing = keyof typeof S.presets;
/** One head width equals one world unit, so standing height is 3.14 units. */
export const BODY_UNITS = S.bodyHeightW;

/** Camera depth which makes a head of 1 unit appear targetW pixels wide at 1080x1920. */
export const depthFor = (targetW: number) =>
  (S.frame[1] / 2) / (targetW * Math.tan((SPEC.camera.fov * Math.PI) / 360));

/** Level camera on a character standing at `at`. */
export const frameShot = (frame: number, framing: Framing, at: [number, number, number], targetW = S.presets[framing].targetW): Shot => {
  const [x, y, z] = at, mid = y + BODY_UNITS / 2;
  return { frame, pos: [x, mid, z + depthFor(targetW)], look: [x, mid, z] };
};
