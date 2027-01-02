# Style lock v2 (values live in style-spec.json)

## Character rig (locked)
- W = head width. Head height 0.98 W, slightly oval. Torso 0.90 W high, 0.74 W wide, bean shape, wider low down.
- Legs 1.26 W. Arms 0.82 to 1.15 W. Tolerance 10%.
- Outline dark plum or brown (#2c1a27, #361e23, #3b211a), 5% of W (range 4 to 6). Limb ink 6% of W.
- Painted 2D cards: soft round shading, rim light, texture, highlights. No flat vector. No 3D heads.
- Curved ink arms and legs, small dark ball hands, short ink stroke feet.
- Face always front. A 3/4 turn only slides features and clothes.
- Three beats per gesture. No freeze over 12 frames. The world reacts.

## World and camera (locked)
- three.js builds, Remotion renders. Shapes, then materials, then light.
- Set sheet first, about 15 moving things. Near white 35% or less.
- Rule 13: 16 frames or more per move, 2 degrees or less per frame.
- Rule 14: something new every 2.5 s, one gag per sentence which works on mute.
- Face shade follows scene light. No head through a seat or wall.
- Music about 30 LU under voice. Compare 1 frame per second against references.

## Captions
1 to 3 words, heavy white, black edge, 70% height. Font: Libre Franklin 900 (visual match).

## Approval order
Character sheet, then set sheet, then production sheet, then test scene.

## Shoulder root (locked)
- Arm root Y: 0.08 of torso height below the head bottom. X: 0.40 of torso width from centre. Same for all poses.
- Neutral arm length 0.92 W, hands at hip level.

## SCALE_LOCK (1080x1920, values in style-spec.json)
Standing height is 3.14 W, without hat or hair. 1 world unit = 1 W.

| Preset | Target W | Reference range W | Body height |
|---|---|---|---|
| hero | 340 | 300 to 375 | 56% |
| medium | 240 | 206 to 278 | 39% |
| wide | 128 | 80 to 177 | 21% (13 to 29%) |

- Camera: frameShot(frame, preset, feetPosition) in src/style/framing.ts. FOV 38.
- QC: render each shot's skull only calibration frame, then run checkers/check_scale.py. Fail beyond 10%.
