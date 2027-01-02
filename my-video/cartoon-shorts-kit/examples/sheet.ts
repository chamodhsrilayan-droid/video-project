import { CARD, CharacterDef, drawCharacter, Acting, Expression, HatType, HairType, OutfitType, W } from "../../src/style/characterCard";
import { actAt } from "../../src/style/characters";
import cast from "../../character-cast.json";
import spec from "../../style-spec.json";

const CAST = cast.characters as CharacterDef[];
const card = (def: CharacterDef, a: Acting = {}) => {
  const c = document.createElement("canvas");
  c.width = CARD.width; c.height = CARD.height;
  const info = drawCharacter(c.getContext("2d")!, def, a);
  return { c, info };
};
const page = (w: number, h: number) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = "#d9d2c7"; g.fillRect(0, 0, w, h);
  g.fillStyle = spec.palette.ink; g.textAlign = "center"; g.font = "bold 34px sans-serif";
  return { c, g };
};

const ACTS: Acting[] = [
  { pose: "shrug", expression: "shock" },
  { pose: "hip", expression: "grin", turn: 0.6 },
  { pose: "walk", expression: "smirk", turn: 0.8 },
  { pose: "point", expression: "angry" },
];
const castSheet = () => {
  const { c, g } = page(2400, 1780);
  CAST.forEach((def, i) => {
    g.drawImage(card(def).c, i * 600 + 30, 20, 540, 780);
    g.fillText(def.id, i * 600 + 300, 850);
    g.drawImage(card(def, ACTS[i]).c, i * 600 + 30, 900, 540, 780);
    g.fillText(`${ACTS[i].pose}, ${ACTS[i].expression}`, i * 600 + 300, 1740);
  });
  return c.toDataURL("image/png");
};

const librarySheet = () => {
  const { c, g } = page(2400, 2300);
  const base = CAST[0];
  const tones: [string, string, string] = ["#6d8fd0", "#3f5d9e", "#23376a"];
  const head = (def: CharacterDef, a: Acting, label: string, i: number, y: number) => {
    const x = (i % 6) * 400;
    g.drawImage(card(def, { ...a, part: "head" }).c, 150, 40, 600, 690, x + 70, y + Math.floor(i / 6) * 370, 261, 300);
    g.fillText(label, x + 200, y + Math.floor(i / 6) * 370 + 335);
  };
  (["calm", "happy", "grin", "shock", "angry", "grumpy", "smirk", "gritted", "sweat"] as Expression[]).forEach((e, i) => head(base, { expression: e }, e, i, 0));
  head({ ...base, extras: { glasses: true } }, {}, "glasses", 9, 0);
  head({ ...base, extras: { moustache: true } }, {}, "moustache", 10, 0);
  head({ ...base, head: { blush: true } }, {}, "blush", 11, 0);
  (["cap", "peaked", "bowler", "tophat", "ranger", "hardhat", "bandana", "helmet", "knit"] as HatType[]).forEach((type, i) => head({ ...base, hair: undefined, hat: { type, colors: tones } }, {}, type, i, 750));
  (["swoop", "curly", "sidepart"] as HairType[]).forEach((type, i) => head({ ...base, hair: { type, colors: base.hair!.colors } }, {}, type, 9 + i, 750));
  (["hoodie", "vest", "striped", "overalls", "suit", "uniform", "hivis", "tunic"] as OutfitType[]).forEach((type, i) => {
    const colors: [string, string, string] = type === "hivis" ? ["#efff5a", "#c8e021", "#87990f"] : ["#58b89c", "#2f8a72", "#195546"];
    const def: CharacterDef = { ...base, outfit: { type, colors, accent: "#e7d9b8" }, props: type === "vest" ? ["watchChain"] : type === "overalls" ? ["neckerchief"] : type === "tunic" ? ["pickaxe"] : type === "hivis" ? ["mug"] : [] };
    g.drawImage(card(def).c, 200, 600, 500, 400, i * 300 + 25, 1520, 250, 200);
    g.drawImage(card(def).c, i * 300, 1750, 300, 433);
    g.fillText(type, i * 300 + 150, 2240);
  });
  return c.toDataURL("image/png");
};

/** Reads sizes back from rendered pixels for every cast member. */
const measure = () => CAST.map((def) => {
  const box = (part: "skull" | "torso" | "legs") => {
    const d = card(def, { part }).c.getContext("2d")!.getImageData(0, 0, CARD.width, CARD.height).data;
    let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0;
    for (let y = 0; y < CARD.height; y++) for (let x = 0; x < CARD.width; x++) if (d[(y * CARD.width + x) * 4 + 3] > 127) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1);
    }
    return { x0, x1, y0, y1 };
  };
  const h = box("skull"), t = box("torso"), l = box("legs"), w = h.x1 - h.x0;
  return { id: def.id, headHeight: (h.y1 - h.y0) / w, torsoHeight: (t.y1 - h.y1) / w, torsoWidth: (t.x1 - t.x0) / w, legs: (l.y1 - t.y1) / w };
});

/** Idle must change, gestures must finish, hands must stay off the face. */
const motion = () => {
  const shot = (f: number) => card(CAST[0], { frame: f }).c.toDataURL();
  let still = 0, longest = 0, prev = shot(0);
  for (let f = 1; f <= 90; f++) { const s = shot(f); still = s === prev ? still + 1 : 0; longest = Math.max(longest, still); prev = s; }
  const covered: string[] = [];
  for (const pose of ["stand", "hip", "point", "shrug", "cheer", "think", "walk", "recoil"] as const) {
    const { info } = card(CAST[0], { pose });
    info.hands.forEach((h) => { if (Math.hypot(h[0] - info.headCentre[0], h[1] - info.headCentre[1]) < W / 2) covered.push(pose); });
  }
  const beats = [2, 5, 12, 18].map((f) => JSON.stringify(actAt(f, [{ at: 0, pose: "cheer" }]).pose));
  return { longest, covered, beats: new Set(beats).size };
};

const presetCard = () => card((cast.presets as CharacterDef[])[0]).c.toDataURL("image/png");

Object.assign(window, { presetCard, castSheet, librarySheet, measure, motion });
