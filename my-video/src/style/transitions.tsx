import { ReactNode } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { SPEC } from "./spec";

/** Fades a scene in over the one before it. Overlap the two Sequences by fadeFrames. */
export const FadeIn = ({ children }: { children: ReactNode }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, SPEC.pacing.fadeFrames], [0, 1], { extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>;
};
