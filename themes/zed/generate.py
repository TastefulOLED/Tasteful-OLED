#!/usr/bin/env python3
"""Generate the Tasteful OLED theme for Zed from Zed's own default dark theme.

  1. Fetch One Dark, the default dark theme of the installed Zed, from
     assets/themes/one/one.json in Zed's source at the matching release tag.
  2. Make every SURFACE colour monotone: the blue-grey backgrounds, borders,
     element and ghost element states, tabs, bars, panels, the editor, the
     gutter and the terminal become a neutral grey of the same perceived
     lightness. Text, syntax, accents, focus and selection borders, players,
     search highlights, version control, terminal ANSI and status colours are
     left alone. Alpha channels are kept.
  3. Lower every surface by the same perceived amount until the darkest opaque
     background is exactly #000000. Lightness is OKLab L with Ottosson's toe
     (Lr), which stays even near black, so the steps between layers are kept.

  ./generate.py             writes themes/tasteful-oled.json
  ./generate.py --install   also copies it to ~/.config/zed/themes
  ./generate.py --source F  reads One Dark from a local one.json instead

After a Zed update, run ./generate.py and bump "version" in extension.toml.
"""
import argparse
import json
import math
import re
import shutil
import subprocess
import sys
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / "themes/tasteful-oled.json"
BASE = "One Dark"
NAME = "Tasteful OLED"
URL = "https://raw.githubusercontent.com/zed-industries/zed/{tag}/assets/themes/one/one.json"

# Zed theme keys that are surfaces. Anything else is never touched.
SURFACE = re.compile(
    r"^(border|border\.variant|border\.disabled|background|surface\.background"
    r"|elevated_surface\.background|element\.(background|hover|active|selected|disabled)"
    r"|ghost_element\.(hover|active|selected|disabled)"
    r"|(status_bar|title_bar|toolbar|tab_bar|panel|terminal|editor|editor\.gutter"
    r"|editor\.subheader|editor\.active_line|editor\.highlighted_line)\.background"
    r"|title_bar\.inactive_background|tab\.(in)?active_background"
    r"|panel\.overlay_(background|hover)|pane_group\.border"
    r"|scrollbar\.thumb\.(background|hover_background|active_background|border)"
    r"|scrollbar\.track\.border)$"
)
NEUTRAL_MAX_CHROMA = 0.03    # OKLCH chroma of the "neutral" blue-grey chrome
# derived by Zed from other surfaces, or left to its warm-grey built-in default;
# the terminal's ANSI "background" follows the terminal background
FOLLOWS = {"terminal.ansi.background": "terminal.background"}


def parse(color):
    if not isinstance(color, str) or not re.fullmatch(r"#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})", color):
        return None
    h = color[1:]
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return r, g, b, (h[6:8].lower() if len(h) == 8 else "ff")


def to_linear(v):
    v /= 255
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def to_srgb(y):
    v = 12.92 * y if y <= 0.0031308 else 1.055 * y ** (1 / 2.4) - 0.055
    return max(0, min(255, round(v * 255)))


def oklab(r, g, b):
    r, g, b = to_linear(r), to_linear(g), to_linear(b)
    l = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3)
    m = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3)
    s = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3)
    return (0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
            1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
            0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s)


# Ottosson's toe: OKLab L remapped so equal steps look equal near black (the Lr of OKHSL)
K1, K2 = 0.206, 0.03
K3 = (1 + K1) / (1 + K2)


def toe(L):
    return 0.5 * (K3 * L - K1 + math.sqrt((K3 * L - K1) ** 2 + 4 * K2 * K3 * L))


def toe_inv(lr):
    return (lr * lr + K1 * lr) / (K3 * (lr + K2))


def lightness(r, g, b):
    """Perceived lightness Lr (0 black .. 1 white)."""
    return toe(oklab(r, g, b)[0])


def chroma(r, g, b):
    _, a, b2 = oklab(r, g, b)
    return math.hypot(a, b2)


def grey(lr):
    """Neutral grey (0-255) of perceived lightness Lr."""
    return to_srgb(max(0.0, toe_inv(max(0.0, lr))) ** 3)


def zed_version():
    try:
        out = subprocess.run(["zeditor", "--version"], capture_output=True, text=True).stdout
    except FileNotFoundError:
        out = subprocess.run(["zed", "--version"], capture_output=True, text=True).stdout
    m = re.search(r"(\d+\.\d+\.\d+)", out)
    if not m:
        sys.exit("could not read the Zed version; pass --source or --tag")
    return "v" + m.group(1)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--source", type=Path, help="local copy of assets/themes/one/one.json")
    ap.add_argument("--tag", help="Zed release tag to read One Dark from (default: the installed Zed)")
    ap.add_argument("--install", action="store_true", help="copy the theme to ~/.config/zed/themes")
    ap.add_argument("--list", action="store_true", help="print every transformed colour")
    args = ap.parse_args()

    if args.source:
        family, origin = json.loads(args.source.read_text(encoding="utf-8")), str(args.source)
    else:
        tag = args.tag or zed_version()
        origin = URL.format(tag=tag)
        with urllib.request.urlopen(origin) as resp:
            family = json.load(resp)
    base = next(t for t in family["themes"] if t["name"] == BASE)
    style = dict(base["style"])
    for key, src in FOLLOWS.items():
        style.setdefault(key, style.get(src))

    surfaces = {}
    for key, value in style.items():
        p = parse(value)
        if (SURFACE.match(key) or key in FOLLOWS) and p and chroma(*p[:3]) <= NEUTRAL_MAX_CHROMA:
            surfaces[key] = p
    lr = {k: lightness(*p[:3]) for k, p in surfaces.items()}
    opaque_bg = [k for k, p in surfaces.items() if p[3] == "ff" and "background" in k]
    offset = min(lr[k] for k in opaque_bg)
    darkest = sorted(k for k in opaque_bg if lr[k] == offset)

    out = dict(style)
    for key, p in surfaces.items():
        g = grey(lr[key] - offset)
        out[key] = "#%02x%02x%02x%s" % (g, g, g, p[3])
    # the terminal sits on the darkest surface, like the editor
    out["terminal.background"] = out["terminal.ansi.background"] = "#000000ff"

    result = {
        "$schema": "https://zed.dev/schema/themes/v0.2.0.json",
        "name": NAME,
        "author": "Tasteful OLED",
        "themes": [{"name": NAME, "appearance": "dark", "style": out}],
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")

    print(f"base theme   : {BASE} ({origin})")
    print(f"surfaces     : {len(surfaces)} monotone, lowered by Lr {offset:.4f}")
    print(f"darkest      : {', '.join(darkest)} -> #000000")
    print(f"opaque levels: {' '.join(sorted({out[k] for k in opaque_bg}))}")
    print(f"written      : {OUT}")
    if args.list:
        for key in sorted(surfaces):
            print(f"  {key:40} {style[key]:>10} -> {out[key]}")
    if args.install:
        target = Path.home() / ".config/zed/themes" / OUT.name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(OUT, target)
        print(f"installed    : {target}")


if __name__ == "__main__":
    main()
