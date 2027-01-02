import spec from "../../style-spec.json";

/** Parametric painted card rig. Pure canvas: used by sheets and as a three.js texture. */
const C = spec.character;
export const W = C.headWidthPx;
const INK = spec.palette.ink;
const OUT = C.outline * W;
const LIMB = C.limb * W;
export const CARD = { width: 900, height: 1300, footY: 1260 };

export type Tones = [string, string, string];
export type Expression = "calm" | "happy" | "grin" | "shock" | "angry" | "grumpy" | "smirk" | "gritted" | "sweat";
export type HairType = "none" | "swoop" | "curly" | "sidepart";
export type HatType = "none" | "cap" | "peaked" | "bowler" | "tophat" | "ranger" | "hardhat" | "bandana" | "helmet" | "knit";
export type OutfitType = "hoodie" | "vest" | "striped" | "overalls" | "suit" | "uniform" | "hivis" | "tunic";
export type Prop = "rose" | "badge" | "watchChain" | "neckerchief" | "mug" | "pickaxe";
export type CharacterDef = {
  id: string; role: string;
  head?: { fill?: string; shade?: string; blush?: boolean };
  hair?: { type: HairType; colors: Tones };
  hat?: { type: HatType; colors: Tones; accent?: string; brim?: Tones };
  outfit: { type: OutfitType; colors: Tones; accent?: string; doubleBreasted?: boolean; deepCreases?: boolean; pants?: string };
  extras?: { moustache?: boolean; glasses?: boolean };
  props?: Prop[];
};

/** Angles in degrees. 0 points down, positive swings away from the body. */
export type Pose = { armL: [number, number]; armR: [number, number]; legL: [number, number]; legR: [number, number]; lean: number };
const LEGS = { legL: [6, 0] as [number, number], legR: [6, 0] as [number, number], lean: 0 };
export const POSES = {
  stand: { armL: [34, -2], armR: [34, -2], ...LEGS },
  hip: { armL: [62, -55], armR: [32, -2], ...LEGS },
  point: { armL: [38, -28], armR: [82, 98], ...LEGS },
  shrug: { armL: [55, 128], armR: [55, 128], ...LEGS },
  cheer: { armL: [118, 158], armR: [118, 158], ...LEGS },
  think: { armL: [20, 5], armR: [40, -140], ...LEGS },
  walk: { armL: [45, 20], armR: [8, 40], legL: [30, 4], legR: [4, -34], lean: 4 },
  recoil: { armL: [95, 150], armR: [95, 150], legL: [34, -14], legR: [34, -14], lean: -7 },
} satisfies Record<string, Pose>;
export type PoseName = keyof typeof POSES;

/** t may go below 0 (anticipation) or above 1 (overshoot). */
export const mixPose = (a: Pose, b: Pose, t: number): Pose => {
  const m = (x: [number, number], y: [number, number]): [number, number] => [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t];
  return { armL: m(a.armL, b.armL), armR: m(a.armR, b.armR), legL: m(a.legL, b.legL), legR: m(a.legR, b.legR), lean: a.lean + (b.lean - a.lean) * t };
};

export type Acting = {
  expression?: Expression; pose?: PoseName | Pose; turn?: number; light?: number;
  /** frame drives breathing, sway and blinking */ frame?: number; hatLift?: number;
  part?: "skull" | "torso" | "legs" | "head";
};

type G = CanvasRenderingContext2D;
type P = [number, number];
let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const line = (g: G, a: P, c: P, b: P, width: number, color = INK) => {
  g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(c[0], c[1], ...b);
  g.lineWidth = width; g.strokeStyle = color; g.stroke();
};
const dot = (g: G, x: number, y: number, r: number, color = INK) => {
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = color; g.fill();
};
const path = (d: string) => new Path2D(d);
/** A crease: dark stroke with a lit edge beside it. */
const fold = (g: G, a: P, c: P, b: P, dark: string, light: number) => {
  line(g, a, c, b, 8, dark);
  const o = (p: P): P => [p[0] + 8 * light, p[1] - 3];
  line(g, o(a), o(c), o(b), 3, "rgba(255,255,255,0.22)");
};

/** Soft round shading, grain, rim light, then the ink edge. */
const paint = (g: G, p: Path2D, [hi, mid, lo]: string[], box: [number, number, number, number], light: number, detail?: () => void, edge = OUT) => {
  const [x, y, w, h] = box;
  const grad = g.createRadialGradient(x + w * (0.5 + 0.22 * light), y + h * 0.28, w * 0.04, x + w / 2, y + h / 2, Math.max(w, h) * 0.72);
  grad.addColorStop(0, hi); grad.addColorStop(0.52, mid); grad.addColorStop(1, lo);
  g.fillStyle = grad; g.fill(p);
  g.save(); g.clip(p);
  for (let i = 0; i < (w * h) / 150; i++) dot(g, x + rnd() * w, y + rnd() * h, 0.6 + rnd() * 1.5, rnd() > 0.5 ? "rgba(255,255,255,0.09)" : "rgba(40,10,30,0.08)");
  detail?.();
  g.filter = "blur(8px)";
  g.save(); g.translate(light * 20, -6); g.strokeStyle = "rgba(40,10,35,0.28)"; g.lineWidth = 22; g.stroke(p); g.restore();
  g.filter = "blur(3px)";
  g.save(); g.translate(-light * 17, 8); g.strokeStyle = "rgba(255,240,200,0.85)"; g.lineWidth = 11; g.stroke(p); g.restore();
  g.filter = "none";
  g.restore();
  g.lineWidth = edge; g.strokeStyle = INK; g.stroke(p);
};

type Face = { def: CharacterDef; expression: Expression; turn: number; light: number; blink: boolean };

const skull = (g: G, cx: number, chin: number, { def, expression, light }: Face) => {
  const rx = W / 2 - OUT / 2, ry = (W * C.headHeight) / 2 - OUT / 2, cy = chin - ry - OUT / 2;
  const p = new Path2D(); p.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  const angry = expression === "angry";
  paint(g, p, angry ? ["#b77be0", "#8a45bd", "#52207c"] : [def.head?.fill ?? spec.palette.skin, def.head?.fill ?? "#f1e9ea", def.head?.shade ?? spec.palette.skinShade], [cx - rx, cy - ry, rx * 2, ry * 2], light);
  return { rx, ry, cy };
};

const face = (g: G, cx: number, cy: number, { def, expression: e, turn, light, blink }: Face) => {
  const fx = cx + turn * 58;
  if (def.head?.blush) for (const k of [-1, 1]) { g.filter = "blur(10px)"; dot(g, fx + k * 86, cy + 40, 24, "rgba(232,110,120,0.45)"); g.filter = "none"; }
  for (const k of [-1, 1]) {
    const ex = fx + k * 47 * (1 - Math.max(0, k * turn) * 0.18), y = cy + 5;
    const brow: Record<Expression, [number, number]> = { calm: [-32, -34], happy: [-42, -44], grin: [-42, -46], shock: [-58, -62], angry: [-24, -52], grumpy: [-26, -42], smirk: [k > 0 ? -50 : -30, k > 0 ? -44 : -36], gritted: [-26, -48], sweat: [-52, -36] };
    const [inner, outer] = brow[e];
    line(g, [ex - k * 26, cy + inner], [ex, cy + (inner + outer) / 2 - 6], [ex + k * 28, cy + outer], 13);
    if (e === "happy") line(g, [ex - 19, y + 5], [ex, y - 18], [ex + 19, y + 5], 11);
    else if (e === "shock") { dot(g, ex, y, 27); dot(g, ex, y, 19, "#fff"); dot(g, ex, y + 1, 9); }
    else if (blink) line(g, [ex - 17, y], [ex, y + 4], [ex + 17, y], 9);
    else {
      dot(g, ex, y, 14); dot(g, ex + 4 * light, y - 5, 4, "#fff");
      if (e === "calm" || e === "smirk" || e === "grumpy") line(g, [ex - 21, y - 12], [ex, y - (e === "grumpy" ? 9 : 16)], [ex + 21, y - 12], 8);
    }
    if (def.extras?.glasses) { g.beginPath(); g.arc(ex, y, 36, 0, 7); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); }
  }
  if (def.extras?.glasses) line(g, [fx - 12, cy], [fx, cy - 8], [fx + 12, cy], 8);
  const y = cy + (def.extras?.moustache ? 78 : 62);
  if (e === "shock") { g.beginPath(); g.ellipse(fx, y + 6, 22, 29, 0, 0, 7); g.fillStyle = INK; g.fill(); dot(g, fx, y + 20, 11, "#a8485a"); }
  else if (e === "happy" || e === "grin") {
    const m = path(`M${fx - 50},${y - 10} Q${fx},${y + 2} ${fx + 50},${y - 10} Q${fx},${y + 66} ${fx - 50},${y - 10}`);
    g.fillStyle = e === "grin" ? "#fff" : "#4a1c28"; g.fill(m); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(m);
    if (e === "grin") line(g, [fx - 34, y + 8], [fx, y + 16], [fx + 34, y + 8], 4);
  } else if (e === "gritted" || e === "angry") {
    const m = new Path2D(); m.roundRect(fx - 42, y - 12, 84, 36, 12);
    g.fillStyle = "#fff"; g.fill(m); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(m);
    for (const x of [-21, 0, 21]) line(g, [fx + x, y - 10], [fx + x, y + 6], [fx + x, y + 22], 5);
  } else if (e === "grumpy" || e === "sweat") line(g, [fx - 30, y + 14], [fx, y - 10], [fx + 30, y + 14], 10);
  else if (e === "smirk") line(g, [fx - 30, y + 6], [fx + 12, y + 16], [fx + 38, y - 14], 10);
  else line(g, [fx - 27, y], [fx, y + 10], [fx + 30, y - 6], 10);
  if (def.extras?.moustache) {
    const my = cy + 46;
    const m = path(`M${fx},${my} C${fx + 30},${my - 22} ${fx + 62},${my + 16} ${fx + 92},${my - 18} C${fx + 84},${my + 36} ${fx + 28},${my + 40} ${fx},${my + 14} C${fx - 28},${my + 40} ${fx - 84},${my + 36} ${fx - 92},${my - 18} C${fx - 62},${my + 16} ${fx - 30},${my - 22} ${fx},${my}Z`);
    g.fillStyle = "#33201a"; g.fill(m); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(m);
    line(g, [fx + 14, my + 6], [fx + 44, my + 14], [fx + 70, my - 2], 5, "#6b4636");
  }
  if (e === "sweat") paint(g, path(`M${cx + 104},${cy - 56} C${cx + 132},${cy - 14} ${cx + 128},${cy + 14} ${cx + 104},${cy + 14} C${cx + 80},${cy + 14} ${cx + 76},${cy - 14} ${cx + 104},${cy - 56}Z`), ["#e8faff", "#8fd3f4", "#4a9fd0"], [cx + 80, cy - 56, 50, 70], light, undefined, 8);
};

const strands = (g: G, x0: number, x1: number, y: number, len: number, dark: string) => {
  for (let i = 0; i < 16; i++) {
    const x = x0 + ((x1 - x0) * i) / 16 + rnd() * 12;
    line(g, [x, y + rnd() * 20], [x + 22, y + len * 0.4], [x + 6 + rnd() * 20, y + len * (0.55 + rnd() * 0.4)], 3.5, i % 4 ? dark : "#d99a62");
  }
};

/** Side locks and back mass. The fringe sits above the brows. */
const hair = (g: G, cx: number, cy: number, turn: number, light: number, def: CharacterDef) => {
  const h = def.hair;
  if (!h || h.type === "none") return;
  const s = turn * 20, x = cx + s, t = cy - 147;
  const box: [number, number, number, number] = [x - 190, t - 90, 380, 250];
  const draw = (d: string) => paint(g, path(d), h.colors, box, light, () => strands(g, x - 170, x + 150, t - 70, 150, h.colors[2]));
  if (h.type === "curly") {
    g.save(); g.translate(x, t + 70); g.scale(1.32, 1.34); g.translate(-x, -(t + 70));
    draw(`M${x - 170},${t + 132} C${x - 200},${t + 116} ${x - 196},${t + 80} ${x - 160},${t + 62} C${x - 200},${t + 10} ${x - 150},${t - 30} ${x - 112},${t - 22} C${x - 112},${t - 84} ${x - 36},${t - 90} ${x - 8},${t - 52} C${x + 22},${t - 100} ${x + 108},${t - 82} ${x + 106},${t - 30} C${x + 160},${t - 46} ${x + 196},${t + 18} ${x + 158},${t + 50} C${x + 190},${t + 80} ${x + 176},${t + 118} ${x + 146},${t + 122} Q${x + 130},${t + 66} ${x + 92},${t + 56} Q${x + 60},${t + 30} ${x + 24},${t + 50} Q${x - 20},${t + 22} ${x - 52},${t + 54} Q${x - 96},${t + 36} ${x - 118},${t + 70} Q${x - 126},${t + 108} ${x - 108},${t + 140} C${x - 126},${t + 168} ${x - 168},${t + 162} ${x - 170},${t + 132}Z`);
    g.restore();
  }
  if (h.type === "swoop")
    draw(`M${x - 154},${t + 140} C${x - 186},${t + 20} ${x - 90},${t - 56} ${x + 10},${t - 38} C${x + 80},${t - 76} ${x + 176},${t - 34} ${x + 160},${t + 40} Q${x + 182},${t + 92} ${x + 146},${t + 140} Q${x + 138},${t + 70} ${x + 104},${t + 54} C${x + 30},${t + 86} ${x - 60},${t + 62} ${x - 84},${t + 22} Q${x - 128},${t + 60} ${x - 154},${t + 140}Z`);
  if (h.type === "sidepart")
    draw(`M${x - 154},${t + 122} C${x - 172},${t - 4} ${x - 70},${t - 24} ${x - 44},${t - 12} C${x + 44},${t - 44} ${x + 172},${t - 2} ${x + 154},${t + 122} Q${x + 132},${t + 54} ${x + 104},${t + 46} Q${x + 20},${t + 58} ${x - 46},${t + 14} Q${x - 70},${t + 50} ${x - 124},${t + 58} Q${x - 142},${t + 80} ${x - 154},${t + 122}Z`);
};

const hat = (g: G, cx: number, cy: number, turn: number, light: number, def: CharacterDef) => {
  const h = def.hat;
  if (!h || h.type === "none") return;
  const s = turn * 40, top = cy - 147, x = cx + s * 0.5;
  const p = (d: string, y: number, ht: number, detail?: () => void, tones: string[] = h.colors) => paint(g, path(d), tones, [cx - 170, y, 340, ht], light, detail);
  const brim = (y: number, half: number, lift: number) => p(`M${x - half},${y} Q${x},${y - lift} ${x + half},${y} Q${x},${y + 30} ${x - half},${y}Z`, y - lift, lift + 30, undefined, [h.colors[1], h.colors[2], h.colors[2]]);
  const badge = (y: number) => paint(g, path(`M${cx + s},${y - 24} L${cx + s + 23},${y - 8} L${cx + s + 14},${y + 22} L${cx + s - 14},${y + 22} L${cx + s - 23},${y - 8}Z`), ["#fff0b0", "#f2c14e", "#b7821f"], [cx + s - 23, y - 24, 46, 46], light, undefined, 7);
  const band = (y: number, w: number, color: string) => line(g, [x - w, y], [x, y - 12], [x + w, y], 30, color);
  if (h.type === "cap") {
    p(`M${x - 160},${top + 66} C${x - 156},${top - 82} ${x + 156},${top - 82} ${x + 160},${top + 66} Q${x},${top + 30} ${x - 160},${top + 66}Z`, top - 50, 120);
    dot(g, x, top - 46, 12); brim(top + 64, 165, 46); dot(g, cx + s, top + 6, 20, h.accent ?? "#f2c14e");
  } else if (h.type === "peaked") {
    p(`M${x - 152},${top + 48} L${x - 180},${top - 34} Q${x},${top - 112} ${x + 180},${top - 34} L${x + 152},${top + 48}Z`, top - 75, 125);
    band(top + 40, 148, INK); line(g, [x - 144, top + 22], [x, top + 6], [x + 144, top + 22], 7, h.accent ?? "#f2c14e");
    if (h.brim) p(`M${x - 150},${top + 60} Q${x},${top + 30} ${x + 150},${top + 60} Q${x},${top + 96} ${x - 150},${top + 60}Z`, top + 30, 66, undefined, h.brim); else brim(top + 60, 150, 30);
    badge(top - 20);
  } else if (h.type === "tophat") {
    p(`M${x - 112},${top + 40} L${x - 128},${top - 196} Q${x},${top - 232} ${x + 128},${top - 196} L${x + 112},${top + 40}Z`, top - 215, 255);
    band(top + 4, 108, h.accent ?? "#231a1e"); brim(top + 46, 190, 18);
  } else if (h.type === "bowler") {
    p(`M${x - 124},${top + 46} C${x - 138},${top - 130} ${x + 138},${top - 130} ${x + 124},${top + 46}Z`, top - 90, 140);
    band(top + 30, 118, h.accent ?? "#231a1e"); brim(top + 52, 180, 22);
  } else if (h.type === "ranger") {
    p(`M${x - 114},${top + 44} C${x - 130},${top - 96} ${x - 40},${top - 112} ${x},${top - 74} C${x + 40},${top - 112} ${x + 130},${top - 96} ${x + 114},${top + 44}Z`, top - 95, 145);
    band(top + 28, 108, h.accent ?? "#5b3a22"); brim(top + 50, 214, 24);
  } else if (h.type === "hardhat" || h.type === "helmet") {
    p(`M${x - 156},${top + 56} C${x - 156},${top - 112} ${x + 156},${top - 112} ${x + 156},${top + 56}Z`, top - 75, 135, () => line(g, [x, top - 76], [x + 6, top - 10], [x, top + 56], 22, h.accent ?? "rgba(255,255,255,0.35)"));
    brim(top + 56, h.type === "helmet" ? 194 : 172, 14);
    if (h.type === "helmet") line(g, [cx - 146, cy - 70], [cx - 128, cy + 104], [cx - 26, cy + 140], 10);
  } else if (h.type === "bandana") {
    p(`M${x - 153},${top + 76} C${x - 150},${top - 72} ${x + 150},${top - 72} ${x + 153},${top + 76} Q${x},${top + 30} ${x - 153},${top + 76}Z`, top - 45, 125, () => {
      for (let i = 0; i < 20; i++) dot(g, x - 140 + (i % 7) * 46 + (i > 6 ? 20 : 0), top - 20 + Math.floor(i / 7) * 32, 9, h.accent ?? "#fff6e6");
    });
    p(`M${x - 148},${top + 60} q-48,18 -52,66 q30,-10 40,-28 q8,30 26,46 q4,-46 -2,-70Z`, top + 60, 110);
  } else if (h.type === "knit") {
    p(`M${x - 154},${top + 70} C${x - 154},${top - 100} ${x + 154},${top - 100} ${x + 154},${top + 70}Z`, top - 60, 135, () => { for (let i = -130; i < 150; i += 26) line(g, [x + i * 0.5, top - 55], [x + i, top - 10], [x + i, top + 70], 5, h.colors[2]); });
    p(`M${x - 160},${top + 40} Q${x},${top + 8} ${x + 160},${top + 40} L${x + 156},${top + 78} Q${x},${top + 46} ${x - 156},${top + 78}Z`, top + 10, 70);
  }
};

const head = (g: G, cx: number, chin: number, f: Face, hatLift: number) => {
  const { cy } = skull(g, cx, chin, f);
  face(g, cx, cy, f);
  hair(g, cx, cy, f.turn, f.light, f.def);
  hat(g, cx, cy - hatLift, f.turn, f.light, f.def);
};

const button = (g: G, x: number, y: number, color = "#f2c14e") => { dot(g, x, y, 13); dot(g, x, y, 8, color); dot(g, x - 2, y - 3, 3, "#fff"); };

const torso = (g: G, cx: number, chin: number, turn: number, light: number, def: CharacterDef) => {
  const { type, colors, accent = "#f4efe4", doubleBreasted } = def.outfit;
  const w = C.torsoWidth * W - OUT, t = chin - 36, b = chin + C.torsoHeight * W - OUT / 2;
  const body = path(`M${cx},${t} C${cx + w * 0.38},${t} ${cx + w * 0.43},${t + 60} ${cx + w * 0.46},${t + 150} C${cx + w * 0.56},${b - 55} ${cx + w * 0.48},${b} ${cx},${b} C${cx - w * 0.48},${b} ${cx - w * 0.56},${b - 55} ${cx - w * 0.46},${t + 150} C${cx - w * 0.43},${t + 60} ${cx - w * 0.38},${t} ${cx},${t}Z`);
  paint(g, body, colors, [cx - w / 2, t, w, b - t], light, () => {
    const mx = cx + turn * 44, dark = colors[2];
    const band = (y: number, h: number, color: string) => { g.fillStyle = color; g.fillRect(cx - w, y, w * 2, h); };
    const belt = (y: number) => { band(y, 30, "#3b2418"); g.fillStyle = "#f2c14e"; g.strokeStyle = INK; g.lineWidth = 6; g.fillRect(mx - 20, y - 3, 40, 36); g.strokeRect(mx - 20, y - 3, 40, 36); };
    const pocket = (x: number, y: number) => { g.lineWidth = 6; g.strokeStyle = INK; g.strokeRect(x - 27, y, 54, 40); line(g, [x - 27, y + 12], [x, y + 16], [x + 27, y + 12], 4); };
    const collar = (color: string) => { for (const k of [-1, 1]) paint(g, path(`M${mx},${chin + 34} L${mx + k * 70},${chin - 8} L${mx + k * 58},${chin + 66}Z`), [color, color, colors[1]], [mx - 70, chin - 8, 140, 74], light, undefined, 7); };

    if (type === "striped") for (let y = t + 66; y < b; y += 58) band(y, 30, accent);
    if (type === "hoodie") {
      line(g, [cx - w / 2, b - 38], [cx, b - 24], [cx + w / 2, b - 38], 6, dark);
      for (let x = cx - w / 2 + 12; x < cx + w / 2; x += 15) line(g, [x, b - 31], [x, b - 16], [x, b - 2], 3, dark);
      line(g, [mx - 82, chin - 4], [mx, chin + 64], [mx + 82, chin - 4], 18, dark);
      const k = path(`M${mx - 52},${b - 118} L${mx + 52},${b - 118} L${mx + 78},${b - 40} L${mx - 78},${b - 40}Z`);
      g.fillStyle = "rgba(60,20,10,0.16)"; g.fill(k); g.lineWidth = 8; g.strokeStyle = INK; g.stroke(k);
      g.setLineDash([9, 8]); line(g, [mx - 47, b - 106], [mx, b - 106], [mx + 47, b - 106], 4, "#fff3dc"); g.setLineDash([]);
      for (const [d, len] of [[-1, 98], [1, 80]]) {
        line(g, [mx + d * 27, chin + 32], [mx + d * 36, chin + 70], [mx + d * 30, chin + len], 12);
        line(g, [mx + d * 27, chin + 32], [mx + d * 36, chin + 70], [mx + d * 30, chin + len], 5, accent);
        dot(g, mx + d * 30, chin + len + 7, 9, accent);
      }
    }
    if (type === "suit") {
      g.fillStyle = "#fbf8f0"; g.fill(path(`M${mx - 46},${t} L${mx},${chin + 104} L${mx + 46},${t}Z`));
      for (const k of [-1, 1]) line(g, [mx + k * 52, t + 10], [mx + k * 44, chin + 66], [mx, chin + 112], 7);
      line(g, [mx, chin + 112], [mx, b - 50], [mx, b], 6);
      for (const y of [136, 176, 216]) for (const k of doubleBreasted ? [-1, 1] : [1]) button(g, mx + k * (doubleBreasted ? 33 : 14), chin + y, "#2c1a27");
      collar("#fbf8f0");
      line(g, [mx, chin + 40], [mx, chin + 66], [mx, chin + 88], 16, accent === "#f4efe4" ? "#7c2233" : accent);
    }
    if (type === "vest" || type === "overalls") {
      if (type === "vest") { g.fillStyle = accent; g.fill(path(`M${mx - 56},${t} L${mx},${chin + 120} L${mx + 56},${t}Z`)); line(g, [mx, chin + 120], [mx, b - 40], [mx, b], 6); for (const y of [142, 184, 226]) button(g, mx + 18, chin + y); collar("#fbf8f0"); }
      else { band(t, chin + 118 - t, accent); g.fillStyle = colors[1]; g.fillRect(mx - 66, chin + 90, 132, 80);
        for (const k of [-1, 1]) { line(g, [mx + k * 48, chin + 104], [mx + k * 66, chin + 40], [mx + k * 70, t], 26, dark); button(g, mx + k * 50, chin + 104); }
        pocket(mx, chin + 130); }
    }
    if (type === "uniform") {
      line(g, [mx, chin + 20], [mx, b - 80], [mx, b - 40], 6);
      g.fillStyle = "#16234a"; g.fill(path(`M${mx - 13},${chin + 30} L${mx + 13},${chin + 30} L${mx + 22},${chin + 108} L${mx},${chin + 134} L${mx - 22},${chin + 108}Z`));
      for (const k of [-1, 1]) pocket(mx + k * 58, chin + 92);
      collar(colors[0]); belt(b - 64);
    }
    if (type === "hivis") {
      line(g, [mx, chin + 16], [mx, b - 60], [mx, b], 6);
      for (const y of [chin + 112, chin + 176]) { band(y, 24, "#c9cfd4"); band(y + 7, 7, "#f8fbff"); }
      pocket(mx + 54, chin + 44); collar(colors[0]); belt(b - 46);
    }
    if (type === "tunic") { line(g, [mx, chin + 10], [mx, chin + 90], [mx, chin + 130], 6); for (const y of [50, 88, 126]) button(g, mx + 16, chin + y); for (const k of [-1, 1]) pocket(mx + k * 56, chin + 140); belt(b - 72); }
    if (def.outfit.pants) band(b - 44, 60, def.outfit.pants);
    if (def.outfit.deepCreases) {
      const crease = (a: P, c: P, d: P) => { line(g, a, c, d, 9, "rgba(110,35,5,0.65)"); line(g, [a[0] + 12 * light, a[1] - 4], [c[0] + 12 * light, c[1] - 4], [d[0] + 12 * light, d[1] - 4], 6, "rgba(255,225,170,0.55)"); };
      crease([cx - w * 0.3, t + 92], [cx - w * 0.06, t + 150], [cx - w * 0.14, t + 232]);
      crease([cx + w * 0.44, t + 172], [cx + w * 0.2, t + 196], [cx + w * 0.08, t + 176]);
      crease([cx - w * 0.44, b - 92], [cx - w * 0.22, b - 70], [cx - w * 0.18, b - 40]);
    }
    if (!def.outfit.deepCreases) {
    fold(g, [cx - w * 0.38, t + 104], [cx - w * 0.2, t + 138], [cx - w * 0.27, t + 204], dark, light);
    fold(g, [cx + w * 0.4, t + 122], [cx + w * 0.24, t + 146], [cx + w * 0.3, t + 196], dark, light);
    fold(g, [cx - w * 0.16, b - 78], [cx - w * 0.03, b - 62], [cx + w * 0.03, b - 30], dark, light);
    }
  });
};

const accessories = (g: G, cx: number, chin: number, turn: number, light: number, props: Prop[]) => {
  const mx = cx + turn * 44;
  if (props.includes("neckerchief")) paint(g, path(`M${mx - 62},${chin - 2} L${mx + 62},${chin - 2} L${mx},${chin + 78}Z`), ["#ff7a5c", "#d5382f", "#8c1f25"], [mx - 62, chin, 124, 78], light, undefined, 8);
  if (props.includes("rose")) { for (const k of [-1, 1]) { g.beginPath(); g.ellipse(mx + 60 + k * 22, chin + 100, 22, 10, k * 0.6, 0, 7); g.fillStyle = "#3f8a4a"; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); }
    dot(g, mx + 60, chin + 82, 30); dot(g, mx + 60, chin + 82, 24, "#d62f45"); line(g, [mx + 48, chin + 84], [mx + 60, chin + 62], [mx + 72, chin + 86], 5, "#7c1527"); dot(g, mx + 60, chin + 82, 7, "#f4677a"); }
  if (props.includes("badge")) button(g, mx - 56, chin + 66);
  if (props.includes("watchChain")) { g.setLineDash([10, 5]); line(g, [mx + 12, chin + 184], [mx + 52, chin + 232], [mx + 84, chin + 176], 8, "#f2c14e"); g.setLineDash([]); }
};

/** Two joints, drawn as one organic ink curve with a visible elbow or knee. */
const joints = (s: P, angles: [number, number], length: number, side: number): [P, P, P] => {
  const step = (p: P, deg: number): P => { const r = (deg * Math.PI) / 180; return [p[0] + side * Math.sin(r) * (length / 2), p[1] + Math.cos(r) * (length / 2)]; };
  const mid = step(s, angles[0]);
  return [s, mid, step(mid, angles[1])];
};
const curve = ([a, m, b]: [P, P, P], side: number): [P, P, P, P] => {
  const pull = (p: P): P => [p[0] + (m[0] - p[0]) * 0.92 + side * 9, p[1] + (m[1] - p[1]) * 0.92];
  return [a, pull(a), pull(b), b];
};
/** Draws the curve from `from` (0 to 1) to its end. */
const limb = (g: G, j: [P, P, P], side: number, from = 0) => {
  const c4 = curve(j, side), p3 = c4[3];
  let [p0, p1, p2] = c4;
  if (from > 0) {
    const l = (x: P, y: P): P => [x[0] + (y[0] - x[0]) * from, x[1] + (y[1] - x[1]) * from];
    const a = l(p0, p1), b = l(p1, p2), c = l(p2, p3), d = l(a, b), e = l(b, c);
    [p0, p1, p2] = [l(d, e), e, c];
  }
  g.beginPath(); g.moveTo(...p0); g.bezierCurveTo(...p1, ...p2, ...p3);
  g.lineWidth = LIMB; g.strokeStyle = INK; g.stroke();
};

/** Shoulder root: upper torso corners, just under the head. */
export const SHOULDER = { x: 0.4, y: 0.08 };

const held = (g: G, [x, y]: P, light: number, prop: Prop) => {
  if (prop === "mug") { g.lineWidth = 11; g.strokeStyle = INK; g.beginPath(); g.arc(x + 30, y - 16, 20, -1.5, 1.5); g.stroke(); paint(g, path(`M${x - 24},${y - 48} L${x + 28},${y - 48} L${x + 22},${y + 18} L${x - 18},${y + 18}Z`), ["#fff", "#dfe8f2", "#93a6bd"], [x - 24, y - 48, 52, 66], light, undefined, 10); }
  if (prop === "pickaxe") { line(g, [x - 16, y + 70], [x, y], [x + 40, y - 150], 24); line(g, [x - 16, y + 70], [x, y], [x + 40, y - 150], 12, "#a5703e"); line(g, [x - 48, y - 132], [x + 36, y - 190], [x + 112, y - 118], 28); line(g, [x - 40, y - 136], [x + 36, y - 184], [x + 104, y - 124], 13, "#aab4bd"); }
};

/** Returns hand positions so checkers can confirm hands stay readable. */
export const drawCharacter = (g: G, def: CharacterDef, acting: Acting = {}) => {
  const { expression = "calm", turn = 0, light = 1, frame, hatLift = 0, part } = acting;
  const named = acting.pose ?? "stand";
  const pose: Pose = typeof named === "string" ? POSES[named] : named;
  seed = 7;
  g.lineCap = "round"; g.lineJoin = "round";
  const cx = CARD.width / 2;
  const L = C.legs * W - LIMB / 2, A = C.arm * W;
  const drop = (a: [number, number]) => (L / 2) * (Math.cos((a[0] * Math.PI) / 180) + Math.cos((a[1] * Math.PI) / 180));
  const footY = CARD.footY - LIMB / 2;
  const hem = footY - Math.max(drop(pose.legL), drop(pose.legR)) + LIMB / 2;
  const breathe = frame === undefined ? 0 : Math.sin(frame / 7) * 5;
  const sway = frame === undefined ? 0 : Math.sin(frame / 11) * 3.5;
  const chin = hem - C.torsoHeight * W + breathe;
  const f: Face = { def, expression, turn, light, blink: frame !== undefined && frame % 79 < 4 };

  if (!part || part === "legs")
    for (const [side, ang] of [[-1, pose.legL], [1, pose.legR]] as const) {
      const j = joints([cx + side * 40, hem - 16], ang, L + 16, side);
      limb(g, [j[0], j[1], j[2]], side);
      line(g, j[2], [j[2][0] + side * 18, j[2][1]], [j[2][0] + side * 42, j[2][1]], LIMB);
    }

  g.save();
  g.translate(cx, hem); g.rotate((pose.lean * Math.PI) / 180); g.translate(-cx, -hem);
  const root: P = [SHOULDER.x * C.torsoWidth * W, chin + SHOULDER.y * C.torsoHeight * W];
  const arms = ([[-1, pose.armL], [1, pose.armR]] as const).map(([side, [u, v]]) => [side, joints([cx + side * root[0], root[1]], [u + sway, v + sway * 1.5], A, side)] as const);
  if (!part) for (const [side, j] of arms) limb(g, j, side);
  if (!part || part === "torso") torso(g, cx, chin, turn, light, def);
  if (!part) accessories(g, cx, chin, turn, light, def.props ?? []);
  const hands: P[] = [];
  if (!part) {
    if (def.props?.includes("pickaxe")) held(g, arms[1][1][2], light, "pickaxe");
    for (const [side, j] of arms) { limb(g, j, side, 0.05); dot(g, j[2][0], j[2][1], LIMB * 1.15); hands.push(j[2]); }
    if (def.props?.includes("mug")) held(g, arms[0][1][2], light, "mug");
    if (pose === POSES.point) { const h = arms[1][1][2]; line(g, h, [h[0] + 20, h[1] - 3], [h[0] + 46, h[1] - 7], LIMB * 0.8); }
  }
  if (part === "skull") skull(g, cx, chin, f);
  if (!part || part === "head") head(g, cx, chin, f, hatLift);
  g.restore();
  return { hands, chin, headCentre: [cx, chin - (C.headHeight * W) / 2] as P };
};
