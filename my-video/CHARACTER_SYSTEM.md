# Character system

## Locked base rig
- W = head width (300 card px). Head height 0.98 W. Torso 0.90 W by 0.74 W, bean shape. Legs 1.26 W. Arms 0.92 W (allowed 0.82 to 1.15), rooted at the upper shoulder corners. Tolerance 10%.
- Outline #2c1a27 at 5% of W. Limb ink 6% of W.
- Painted 2D cards: round shading, grain, rim light, fold highlights. No 3D heads.
- Curved ink limbs with elbow and knee bends, ball hands, stroke feet.
- Face always front. A 3/4 turn slides face, hat and clothes details only.

## Slots (types in src/style/characterCard.ts)
| Slot | Field | Options |
|---|---|---|
| Head | head.fill, shade, blush | any colour, blush on or off |
| Hair | hair.type, colors | swoop, curly, sidepart |
| Hat | hat.type, colors, accent | cap, peaked, bowler, tophat, ranger, hardhat, bandana, helmet, knit |
| Outfit | outfit.type, colors, accent, doubleBreasted | hoodie, vest, striped, overalls, suit, uniform, hivis, tunic |
| Face extras | extras | moustache, glasses |
| Props | props | rose, badge, watchChain, neckerchief, mug, pickaxe |
| Colour | colors | 3 tones per part: light, mid, shadow |

Expressions: calm, happy, grin, shock, angry (purple head), grumpy, smirk, gritted, sweat.
Poses: stand, hip, point, shrug, cheer, think, walk, recoil.

## Presets
- officer: white peaked cap and hi vis vest (R03).
- officer_navy: navy cap and uniform (in character-cast.json presets).
- diver: larger curly hair, deepCreases on.

## Code
- createCharacter(def) or CharacterBuilder in src/style/characters.tsx.
- gestures: [{ at: frame, pose, expression }]. Each one has anticipate, action and settle.
- reactAt: a world event frame. The hat lifts and the face shows shock.
- Breathing, sway and blinking stop freezes.

## Mode B: voiceover to cast
1. Transcribe the voiceover with word times.
2. List every role in the script in CAST.md: role, look, colours, first line.
3. After approval, write character-cast.json with one entry per role.
4. The Production Sheet links each line to a role id, anchor word, pose and expression.
5. The anchor word's frame becomes the gesture "at" value.

Give each role a different hat or hair and a different main colour.
