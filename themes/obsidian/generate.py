#!/usr/bin/env python3
"""Generate the Tasteful OLED theme for Obsidian from Obsidian's own default dark theme.

  1. Read app.css from the installed Obsidian (obsidian.asar) and take the dark
     theme's surface greys, --color-base-00 to --color-base-40: backgrounds,
     form fields, interactive fills and borders.
  2. Lower them all in OKLab by one common lightness amount, until the darkest
     one (--color-base-00, the editor background) is exactly #000000. The greys
     have no chroma, so only L moves.
  3. A plain shift would crush the lower steps below the first 8-bit level and
     merge them into black, so they are then spread with a power curve anchored
     at black and at the top surface: L' = top * (L / top) ^ DEPTH.

  Text greys (--color-base-50 and up), the accent and the semantic colours are
  left alone.

  ./generate.py                  writes theme.css and manifest.json
  ./generate.py --install        also copies them into every vault in
                                 ~/.config/obsidian/obsidian.json
  ./generate.py --install VAULT  ... or into the vaults given
  ./generate.py --asar FILE      reads app.css from another obsidian.asar

After an Obsidian update, run ./generate.py. To publish a change, bump VERSION.
"""
import argparse
import json
import re
import shutil
import struct
from pathlib import Path

HERE = Path(__file__).resolve().parent
ASAR = Path("/usr/lib/obsidian/obsidian.asar")
CONFIG = Path.home() / ".config/obsidian/obsidian.json"
NAME = "Tasteful OLED"
VERSION = "1.0.0"
MIN_APP_VERSION = "1.0.0"
SURFACES = ["00", "05", "10", "20", "25", "30", "35", "40"]
DEPTH = 0.4    # 1 = plain shift, lower = more separation between the dark steps


def read_asar(path, name):
    data = path.read_bytes()
    header_size = struct.unpack_from("<I", data, 4)[0]
    json_len = struct.unpack_from("<I", data, 12)[0]
    header = json.loads(data[16:16 + json_len])
    entry = header["files"][name]
    start = 8 + header_size + int(entry["offset"])
    return data[start:start + entry["size"]].decode()


def to_lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def from_lin(c):
    c = min(max(c, 0.0), 1.0)
    return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055


def oklab(rgb):
    r, g, b = (to_lin(v / 255) for v in rgb)
    l = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3)
    m = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3)
    s = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3)
    return (0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
            1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
            0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s)


def srgb(lab):
    L, a, b = lab
    l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
    rgb = (4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
           -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
           -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)
    return "#" + "".join(f"{round(from_lin(v) * 255):02x}" for v in rgb)


def hex_rgb(h):
    h = h.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def build(asar):
    css = read_asar(asar, "app.css")
    app_version = json.loads(read_asar(asar, "package.json"))["version"]
    block = re.search(r"\.theme-dark\{color-scheme:dark;([^}]*)\}", css).group(1)
    base = {m[0]: m[1] for m in re.findall(r"--color-base-(\d+):\s*(#[0-9a-fA-F]{3,6})", block)}
    labs = {k: oklab(hex_rgb(base[k])) for k in SURFACES}
    shift = min(lab[0] for lab in labs.values())
    top = max(lab[0] for lab in labs.values()) - shift
    lines = []
    for k in SURFACES:
        L, a, b = labs[k]
        Ls = top * ((L - shift) / top) ** DEPTH
        lines.append(f"  --color-base-{k}: oklch({Ls:.4f} 0 0); /* was {base[k].lower()}, renders {srgb((Ls, a, b))} */")
    return (f"/* {NAME} for Obsidian: https://github.com/TastefulOLED/Tasteful-OLED/tree/main/themes/obsidian\n"
            f"   Built by generate.py from the default dark theme of Obsidian {app_version}.\n"
            f"   Surfaces lowered by OKLab L {shift:.4f} so --color-base-00 is pure black,\n"
            f"   then spread with L' = top * (L / top) ^ {DEPTH}. */\n"
            ".theme-dark {\n" + "\n".join(lines) + "\n}\n")


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--asar", type=Path, default=ASAR)
    ap.add_argument("--install", nargs="*", metavar="VAULT", type=Path)
    args = ap.parse_args()

    theme = build(args.asar)
    manifest = {"name": NAME, "version": VERSION, "minAppVersion": MIN_APP_VERSION,
                "author": "Tasteful OLED", "authorUrl": "https://github.com/TastefulOLED"}
    (HERE / "theme.css").write_text(theme)
    (HERE / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    print(theme, end="")
    print(f"written: {HERE / 'theme.css'}, {HERE / 'manifest.json'}")

    if args.install is not None:
        vaults = args.install or [Path(v["path"]) for v in json.loads(CONFIG.read_text()).get("vaults", {}).values()]
        for vault in vaults:
            d = vault / ".obsidian/themes" / NAME
            d.mkdir(parents=True, exist_ok=True)
            for f in ("theme.css", "manifest.json"):
                shutil.copyfile(HERE / f, d / f)
            print(f"installed: {d}")


if __name__ == "__main__":
    main()
