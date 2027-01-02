"""Fails if a rendered head is more than 10% off its framing target.
Usage: check_scale.py <calibration frame> <hero|medium|wide or target W px> [more pairs]
The frame must be a calibration frame or an isolated character layer: skull only (part="skull"),
flat or transparent backdrop, same camera as the shot. Add --report <file> to record results."""
import json, sys
from pathlib import Path
from PIL import Image, ImageChops

lock = json.loads((Path(__file__).parents[2] / "style-spec.json").read_text())["SCALE_LOCK"]
args, report = sys.argv[1:], None
if "--report" in args:
    i = args.index("--report")
    report = Path(args[i + 1])
    del args[i:i + 2]
if not args or len(args) % 2:
    sys.exit("usage: check_scale.py [--report QC_REPORT.md] <frame> <preset or W px> ...")
if report and not report.exists():
    report.write_text("# QC report: character scale\n\n| Frame | Preset | Target W | Measured W | Off | Result |\n|---|---|---|---|---|---|\n")
bad = 0
for path, want in zip(args[0::2], args[1::2]):
    target = lock["presets"][want]["targetW"] if want in lock["presets"] else float(want)
    src = Image.open(path).convert("RGBA")
    if src.getpixel((0, 0))[3] == 0:
        mask = src.getchannel("A").point(lambda v: 255 if v > 127 else 0)
    else:
        rgb = src.convert("RGB")
        diff = ImageChops.difference(rgb, Image.new("RGB", rgb.size, rgb.getpixel((0, 0))))
        mask = diff.convert("L").point(lambda v: 255 if v > 24 else 0)
    im, box = src, mask.getbbox()
    if box is None:
        print("FAIL", want, "no character found in", path)
        bad += 1
        continue
    w = (box[2] - box[0]) * lock["frame"][0] / im.width
    h = (box[3] - box[1]) * lock["frame"][0] / im.width
    off = w / target - 1
    good = abs(off) <= lock["tolerance"]
    bad += not good
    print("PASS" if good else "FAIL", want, f"W {w:.0f}px target {target:.0f} ({off:+.1%}) head height {h:.0f}px",
          f"body {w * lock['bodyHeightW'] / lock['frame'][1]:.0%} of frame")
    if report:
        with report.open("a") as f:
            f.write(f"| {Path(path).name} | {want} | {target:.0f} | {w:.0f} | {off:+.1%} | {'PASS' if good else 'FAIL'} |\n")
sys.exit(1 if bad else 0)
