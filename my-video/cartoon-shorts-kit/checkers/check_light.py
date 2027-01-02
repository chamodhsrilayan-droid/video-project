"""Rule from guide step 2: fail a frame if more than 35% is near white."""
import json, sys
from pathlib import Path
from PIL import Image
limit = json.loads((Path(__file__).parents[2] / "style-spec.json").read_text())["qc"]["maxNearWhiteFraction"]
bad = 0
for f in sys.argv[1:]:
    px = list(Image.open(f).convert("RGB").resize((270, 480)).getdata())
    share = sum(min(p) > 225 for p in px) / len(px)
    bad += share > limit
    print("FAIL" if share > limit else "PASS", f, f"{share:.0%}")
sys.exit(1 if bad else 0)
