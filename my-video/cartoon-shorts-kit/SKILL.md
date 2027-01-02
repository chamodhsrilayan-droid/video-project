---
name: cartoon-shorts-kit
description: Builds painted flat-card cartoon shorts in a three.js world with Remotion. Use for any new short in this project.
---
All paths are from the project root (my-video/).

1. Read STYLE_LOCK.md, CHARACTER_SYSTEM.md, ANIMATION_RULES.md and style-spec.json.
2. Get approval in order: cast sheet, set sheet, production sheet, test scene.
3. Reusable code lives in src/style/. Work through cartoon-shorts-kit/checkers/QC_CHECKLIST.md before showing any render.

Checkers:
- python3 cartoon-shorts-kit/checkers/build_sheet.py [reference frames folder] [older cast sheet]
- python3 cartoon-shorts-kit/checkers/check_scale.py --report QC_REPORT.md calib.png hero|medium|wide
- python3 cartoon-shorts-kit/checkers/check_light.py frame.png
- npx tsx cartoon-shorts-kit/checkers/check-camera.ts
