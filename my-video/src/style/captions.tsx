import { useEffect, useState } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, useCurrentFrame } from "remotion";
import { SPEC } from "./spec";
import { CAPTION_FONT, PALETTE } from "./theme";

export type Word = { text: string; from: number; to: number };

/** Groups word timings into captions of up to maxWords, breaking on punctuation. */
export const groupWords = (words: Word[]): Word[] => {
  const out: Word[] = [];
  let g: Word[] = [];
  words.forEach((w, i) => {
    g.push(w);
    const chars = g.map((x) => x.text).join(" ").length;
    const next = words[i + 1];
    if (!next || g.length >= SPEC.captions.maxWords || /[.,!?]$/.test(w.text) || chars + next.text.length > 16) {
      out.push({ text: g.map((x) => x.text).join(" "), from: g[0].from, to: w.to });
      g = [];
    }
  });
  return out;
};

export const Captions = ({ words }: { words: Word[] }) => {
  const frame = useCurrentFrame();
  const [handle] = useState(() => delayRender("caption font"));
  useEffect(() => {
    document.fonts.load(`900 ${SPEC.captions.fontSizePx}px "${SPEC.captions.font}"`).then(() => continueRender(handle), cancelRender);
  }, [handle]);
  const cap = groupWords(words).find((c) => frame >= c.from && frame < c.to);
  if (!cap) return null;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: `${SPEC.captions.yPercent}%`, width: "100%", textAlign: "center",
        fontFamily: CAPTION_FONT, fontWeight: 900, fontSize: SPEC.captions.fontSizePx, color: PALETTE.white,
        WebkitTextStroke: `${SPEC.captions.strokePx}px ${PALETTE.captionStroke}`, paintOrder: "stroke fill" }}>
        {cap.text}
      </div>
    </AbsoluteFill>
  );
};
