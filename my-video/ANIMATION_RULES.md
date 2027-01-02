# Animation rules (Steps 01 to 05, locked)

## Step 01: measure first
Targets: camera moving 77%, average shot about 3.6 s, 8 fades and 1 hard cut per short.
Story: hook, context, mockery, turn, with a real fact under it.
Make one Production Sheet before building:

| # and function | Frames | Line | Anchor word | Role, pose, expression | What is seen | Camera | Framing preset | Target W px | Body height % | Transition and reason | Sound |
|---|---|---|---|---|---|---|---|---|---|---|---|

Tie every gag to a word, never to a fixed time.

## Step 02: world in code
- Set Sheet first: about 15 moving things. Get approval.
- three.js builds, Remotion renders. Shapes, materials, light.
- Near white 35% or less per frame.

## Step 03: acting
- Flat card rig, front face, 3/4 slide.
- Three beats per gesture: anticipate, action, settle.
- No freeze over 12 frames. The world reacts.

## Step 04: build in blocks, then judge
Build block by block. Run a separate review on each block:
- [ ] No washed out colour
- [ ] No fast camera move
- [ ] No hidden sign
- [ ] Hands clear and readable

## Step 05: notes become tests
- [ ] Rule 13: 16 frames or more per move, 2 degrees or less per frame
- [ ] Rule 14: something new every 2.5 s, one gag per sentence which works on mute
- [ ] Face shade follows scene light
- [ ] No clipping through seats, props or walls
- [ ] Music about 30 LU under voice
- [ ] 1 frame per second side by side with references, rebuild look-alike neighbours
Each new mistake gets a new check.

## Scale (every shot, busy scenes included)
Targets at 1080x1920: hero 340, medium 240, wide 128 px head width, each within 10%.
- [ ] Render a calibration frame or an isolated character layer with the shot camera, skull only
- [ ] Run check_scale.py with --report QC_REPORT.md
- [ ] One row per shot and per lead character in QC_REPORT.md
A shot with no row, or a FAIL row, is not done.

## Automated so far
Scale on calibration frames (check_scale.py), ratios, idle freeze, gesture beats, hands off face (build_sheet.py), near white (check_light.py), camera (check-camera.ts).
All other items are checked by eye.
