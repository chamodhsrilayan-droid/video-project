"""Renders cast and library sheets, checks ratios and motion, builds the reference comparison."""
import base64, json, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

root = Path(__file__).parents[2]
js = Path(tempfile.mkdtemp()) / "sheet.js"
subprocess.run([root / "node_modules/.bin/esbuild", root / "cartoon-shorts-kit/examples/sheet.ts", "--bundle", "--jsx=automatic",
                "--loader:.json=json", '--define:process.env.NODE_ENV="production"', f"--outfile={js}", "--log-level=error"], check=True)
out = root / "assets"
png = lambda url, name: (out / name).write_bytes(base64.b64decode(url.split(",")[1]))
with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page()
    page.on("pageerror", lambda e: print("PAGE ERROR", e))
    page.set_content("<html></html>")
    page.add_script_tag(path=str(js))
    png(page.evaluate("castSheet()"), "cast_sheet.png")
    png(page.evaluate("librarySheet()"), "library_sheet.png")
    png(page.evaluate("presetCard()"), "officer_navy.png")
    rows, mo = page.evaluate("measure()"), page.evaluate("motion()")
    b.close()

spec = json.loads((root / "style-spec.json").read_text())["character"]
ok = True
for r in rows:
    vals, good = [], True
    for k in ("headHeight", "torsoHeight", "torsoWidth", "legs"):
        vals.append(f"{k} {r[k]:.2f}")
        good &= abs(r[k] - spec[k]) <= spec[k] * spec["tolerance"]
    ok &= good
    print("PASS" if good else "FAIL", r["id"], *vals)
checks = {"idle freeze": mo["longest"] <= spec["maxStillFrames"], "hands off face": not mo["covered"], "gesture beats": mo["beats"] == 4}
for k, v in checks.items():
    ok &= v
    print("PASS" if v else "FAIL", k)
print(mo)

# optional: <reference frames folder> <older cast_sheet.png>
if len(sys.argv) > 2:
    crops = {"R04": (170, 290, 440, 970), "R08": (200, 180, 490, 1160), "R10": (190, 330, 560, 1250), "R03": (320, 520, 540, 1070)}
    old, new = Image.open(sys.argv[2]).convert("RGB"), Image.open(out / "cast_sheet.png").convert("RGB")
    c = Image.new("RGB", (2100, 3450), "white")
    d = ImageDraw.Draw(c)
    fit = lambda im: im.resize((int(im.width * 800 / im.height), 800))
    for i, (name, box) in enumerate(crops.items()):
        y, cell = i * 860, (i * 600 + 30, 20, i * 600 + 570, 800)
        row = [(name, Image.open(Path(sys.argv[1]) / f"{name}.png").crop(box).convert("RGB")),
               ("BEFORE " + rows[i]["id"], old.crop(cell)), ("AFTER " + rows[i]["id"], new.crop(cell))]
        if name == "R03":
            navy = Image.new("RGBA", (900, 1300), "#d9d2c7")
            navy.alpha_composite(Image.open(out / "officer_navy.png").convert("RGBA"))
            row.append(("OPTION officer_navy", navy.convert("RGB")))
        x = 0
        for label, im in row:
            im = fit(im)
            c.paste(im, (x, y + 45))
            d.text((x + 8, y + 8), label, fill="black", font_size=28)
            x += im.width + 14
    c = c.crop((0, 0, c.getbbox()[2], 3450))
    # shoulder zoom: same card area, older sheet above, new sheet below
    z = Image.new("RGB", (c.width, 1240), "white")
    zd = ImageDraw.Draw(z)
    for row, (label, im) in enumerate((("SHOULDER ZOOM, BEFORE", old), ("SHOULDER ZOOM, AFTER", new))):
        zd.text((8, row * 620 + 8), label, fill="black", font_size=30)
        for i in range(4):
            z.paste(im.crop((i * 600 + 185, 250, i * 600 + 415, 500)).resize((510, 554)), (i * 525, row * 620 + 52))
    full = Image.new("RGB", (c.width, c.height + z.height), "white")
    full.paste(c, (0, 0)); full.paste(z, (0, c.height))
    full.save(out / "cast_compare.png")
sys.exit(0 if ok else 1)
