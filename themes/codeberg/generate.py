#!/usr/bin/env python3
"""Generate a Tasteful OLED userstyle for Codeberg (codeberg.org).

Pipeline, done entirely in OKLab / OKLCH:

1. Fetch Codeberg's live dark theme stylesheet and resolve every surface
   variable (page, boxes, menus, inputs, buttons, navbar, footer, ...) to a
   concrete colour.
2. Monotone: drop each surface's chroma to 0, keeping its OKLab lightness.
   OKLab L is perceptual lightness, so the grey looks as light as the
   original tinted colour did.
3. Perceptual curve: remap lightness with a black-point curve
       L' = (L - b) / (1 - b)
   whose strength b rises until the darkest surface reaches L = 0 (pure
   black). Because OKLab L is perceptually uniform, the curve is linear in
   perceived lightness: white stays white, the order of the surfaces is kept,
   and every step between two surfaces keeps the same perceived proportion.
   A power curve (DEPTH, --depth) on top then sinks the dark range further
   while black and white stay put.

Usage:
    python3 generate.py                 # fetch the live CSS, write the userstyle
    python3 generate.py --css FILE      # use a saved copy of theme-codeberg-dark.css
    python3 generate.py --stdout        # print instead of writing
"""

from __future__ import annotations

import argparse
import math
import re
import sys
import urllib.request
from pathlib import Path

THEME_URL = "https://codeberg.org/assets/css/theme-codeberg-dark.css"
OUT_FILE = Path(__file__).with_name("codeberg-oled.user.css")
# The same rules as a site of the Tasteful OLED userscript (run "node build.mjs" after).
SITE_FILE = Path(__file__).resolve().parents[2] / "src" / "sites" / "codeberg.js"

# Variables that paint a surface (a background something sits on).
# Text, accents, status colours and syntax colours are left alone, and so is
# Codeberg's blue navbar: it is the brand colour, set on #navbar itself.
ROOT_SURFACES = [
    "--color-body",
    "--color-secondary-nav-bg",
    "--color-box-header",
    "--color-box-body",
    "--color-box-body-highlight",
    "--color-header-wrapper",
    "--color-footer",
    "--color-nav-bg",
    "--color-nav-hover-bg",
    "--color-menu",
    "--color-card",
    "--fancy-card-bg",
    "--color-secondary-bg",
    "--color-secondary-light-1",
    "--color-secondary-light-2",
    "--color-secondary-light-3",
    "--color-secondary-light-4",
    "--color-project-board-bg",
    "--color-hover",
    "--color-active",
    "--color-button",
    "--color-input-background",
    "--color-input-toggle-background",
    "--color-markup-code-block",
    "--color-markup-code-inline",
    "--color-code-bg",
    "--color-editor-line-highlight",
    "--color-diff-inactive",
    "--color-label-bg",
    "--color-label-hover-bg",
    "--color-label-active-bg",
    "--color-label-bg-alt",
    "--color-expand-button",
    "--color-console-bg",
    "--color-console-active-bg",
    "--color-console-menu-bg",
]
# Neutral edge colours (borders, dividers, the grey ramp they come from).
# They go through the same monotone + curve as the surfaces (the curve's
# strength is still set by the surfaces alone), so each border keeps its
# perceived relation to the surface it outlines. Alpha is kept.
ROOT_BORDERS = [
    "--color-secondary",
    *(f"--color-secondary-dark-{n}" for n in range(1, 14)),
    *(f"--color-secondary-alpha-{n}" for n in range(10, 100, 10)),
    "--color-input-border",
    "--color-input-border-hover",
    "--fancy-card-border",
    "--color-timeline",
    "--color-console-border",
    "--color-console-menu-border",
]
# Translucent overlays (white at low alpha) used as borders. Monotone and the
# curve can't act on a see-through white, so each is first flattened over the
# original page colour (what it looked like in Codeberg's theme), then curved
# like any border and written out opaque.
ROOT_OVERLAY_BORDERS = [
    "--color-light-border",
]

# Surfaces taken from a different step of Codeberg's grey ramp before the
# curve. Buttons sat two steps above the page; one step reads less bright.
SOURCE_OVERRIDES = {
    "--color-button": "var(--steel-650)",
}

# ---------------------------------------------------------------- OK colour


def srgb_to_linear(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def linear_to_srgb(c: float) -> float:
    c = min(max(c, 0.0), 1.0)
    return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055


def srgb_to_oklab(r: float, g: float, b: float) -> tuple[float, float, float]:
    r, g, b = (srgb_to_linear(v) for v in (r, g, b))
    l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    l, m, s = (math.copysign(abs(v) ** (1 / 3), v) for v in (l, m, s))
    return (
        0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
        1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
        0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
    )


def oklab_to_srgb(L: float, a: float, b: float) -> tuple[float, float, float]:
    l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
    r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
    g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
    bl = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    return tuple(linear_to_srgb(v) for v in (r, g, bl))


def oklch_to_oklab(L: float, C: float, H: float) -> tuple[float, float, float]:
    h = math.radians(H)
    return L, C * math.cos(h), C * math.sin(h)


def oklab_to_oklch(L: float, a: float, b: float) -> tuple[float, float, float]:
    return L, math.hypot(a, b), math.degrees(math.atan2(b, a)) % 360


# ------------------------------------------------------------- CSS reading


def blocks(css: str, selector: str) -> list[str]:
    """Bodies of every '<selector>{...}' rule, in source order."""
    out, start = [], 0
    needle = selector + "{"
    while (i := css.find(needle, start)) != -1:
        if i and css[i - 1] not in "{};, \n":  # part of a longer selector
            start = i + 1
            continue
        j, depth = i + len(needle), 1
        while depth:
            depth += {"{": 1, "}": -1}.get(css[j], 0)
            j += 1
        out.append(css[i + len(needle) : j - 1])
        start = j
    return out


def declarations(body: str) -> dict[str, str]:
    decls: dict[str, str] = {}
    for part in body.split(";"):
        if ":" in part:
            k, v = part.split(":", 1)
            if k.strip().startswith("--"):
                decls[k.strip()] = v.strip()
    return decls


class Resolver:
    """Turns a CSS colour value into OKLab (L, a, b, alpha)."""

    def __init__(self, scope: dict[str, str]):
        self.scope = scope

    def __call__(self, value: str, depth: int = 0):
        if depth > 32:
            raise ValueError("var() cycle")
        v = value.strip()
        if m := re.fullmatch(r"var\(\s*(--[\w-]+)\s*(?:,(.*))?\)", v):
            name, fallback = m.groups()
            if name in self.scope:
                return self(self.scope[name], depth + 1)
            if fallback:
                return self(fallback, depth + 1)
            raise ValueError(f"undefined {name}")
        if m := re.fullmatch(r"#([0-9a-fA-F]{3,8})", v):
            h = m.group(1)
            if len(h) in (3, 4):
                h = "".join(c * 2 for c in h)
            rgba = [int(h[k : k + 2], 16) / 255 for k in range(0, len(h), 2)]
            alpha = rgba[3] if len(rgba) == 4 else 1.0
            return (*srgb_to_oklab(*rgba[:3]), alpha)
        if v in ("white", "black"):
            return self("#fff" if v == "white" else "#000")
        if m := re.fullmatch(r"oklch\(\s*from\s+(.+?)\s+(\S+)\s+(\S+)\s+(\S+)\s*\)", v):
            src, *chans = m.groups()
            L, C, H = oklab_to_oklch(*self(src, depth + 1)[:3])
            base = {"l": L, "c": C, "h": H}
            L, C, H = (base[c] if c in base else num(c) for c in chans)
            return (*oklch_to_oklab(L, C, H), 1.0)
        if m := re.fullmatch(r"oklch\(\s*(\S+)\s+(\S+)\s+(\S+)\s*\)", v):
            L, C, H = (num(c) for c in m.groups())
            return (*oklch_to_oklab(L, C, H), 1.0)
        raise ValueError(f"unsupported colour {v!r}")


def num(token: str) -> float:
    token = token.strip()
    if token.endswith("%"):
        return float(token[:-1]) / 100
    return float(token.removesuffix("deg"))


# -------------------------------------------------------------- the theme


def monotone(lab):
    """Chroma to zero; OKLab lightness (perceived lightness) is kept."""
    return lab[0]


# Extra darkening on top of the black point, as a power on OKLab L. 1 = none.
# Black and white stay fixed; dark and mid surfaces sink further.
DEPTH = 1.05


def black_point_curve(L: float, b: float, depth: float | None = None) -> float:
    """Perceptual curve in OKLab L: black point moved to b, then a power curve.

    White stays white and the order of surfaces never changes.
    """
    x = max(0.0, (L - b) / (1 - b))
    return x ** (DEPTH if depth is None else depth)


def solve_strength(lightnesses: list[float], tol: float = 1e-9) -> float:
    """Raise the curve's strength until one surface reaches pure black."""
    lo, hi = 0.0, 1.0
    while hi - lo > tol:
        mid = (lo + hi) / 2
        if min(black_point_curve(L, mid) for L in lightnesses) > 0:
            lo = mid
        else:
            hi = mid
    return hi


def to_hex(L: float, alpha: float = 1.0) -> str:
    r, g, b = oklab_to_srgb(L, 0.0, 0.0)
    out = "#" + "".join(f"{round(c * 255):02x}" for c in (r, g, b))
    return out if alpha >= 1 else out + f"{round(alpha * 255):02x}"


def build(css: str) -> tuple[str, list[tuple[str, str, float, float, str]]]:
    root: dict[str, str] = {}
    for body in blocks(css, ":root"):
        root.update(declarations(body))
    original_body = Resolver(dict(root))(root["--color-body"])
    root.update(SOURCE_OVERRIDES)

    entries = []  # (scope, variable, monotone L, original (a, b))
    for scope_name, scope, names in (("root", root, ROOT_SURFACES),):
        resolve = Resolver(scope)
        for name in names:
            if name not in scope:
                print(f"warning: {name} not in {scope_name} scope, skipped", file=sys.stderr)
                continue
            try:
                lab = resolve(scope[name])
            except ValueError as e:
                print(f"warning: {name}: {e}, skipped", file=sys.stderr)
                continue
            entries.append((scope_name, name, monotone(lab), lab[1:3]))

    b = solve_strength([e[2] for e in entries])
    report = []
    out = {"root": []}
    for scope_name, name, L, (a, bb) in entries:
        L2 = black_point_curve(L, b)
        out[scope_name].append(f"    {name}: {to_hex(L2)};")
        report.append((scope_name, name, L, math.hypot(a, bb), L2))
    resolve = Resolver(root)
    for name in ROOT_BORDERS:
        if name not in root:
            print(f"warning: {name} not in root scope, skipped", file=sys.stderr)
            continue
        L, a, bb, alpha = resolve(root[name])
        L2 = black_point_curve(L, b)
        out["root"].append(f"    {name}: {to_hex(L2, alpha)};")
        report.append(("border", name, L, math.hypot(a, bb), L2))

    for name in ROOT_OVERLAY_BORDERS:
        if name not in root:
            print(f"warning: {name} not in root scope, skipped", file=sys.stderr)
            continue
        L, a, bb, alpha = resolve(root[name])
        flat = srgb_to_oklab(*(
            alpha * fg + (1 - alpha) * bg
            for fg, bg in zip(oklab_to_srgb(L, a, bb), oklab_to_srgb(*original_body[:3]))
        ))
        L2 = black_point_curve(flat[0], b)
        out["root"].append(f"    {name}: {to_hex(L2)};")
        report.append(("overlay", name, flat[0], math.hypot(*flat[1:]), L2))

    header_L = black_point_curve(Resolver(root)(root["--color-header-wrapper"])[0], b)
    out["root"].append(f"    --color-header-wrapper-transparent: {to_hex(header_L)}00;")

    def rule(selector: str, lines: list[str]) -> str:
        return selector + " {\n" + "\n".join(lines) + "\n}"

    dark = 'html[data-theme="codeberg-dark"]'
    auto = 'html[data-theme="codeberg-auto"]'
    body = "\n".join([
        rule(dark, out["root"]),
        "@media (prefers-color-scheme: dark) {",
        indent(rule(auto, out["root"])),
        "}",
    ])
    header = (
        "/* ==UserStyle==\n"
        "@name           Codeberg - Tasteful OLED\n"
        "@namespace      tasteful-oled\n"
        "@version        1.0.0\n"
        "@description    Monotone, pure-black surfaces for Codeberg, derived in OKLab.\n"
        "@license        MIT\n"
        "@preprocessor   default\n"
        "==/UserStyle== */\n\n"
        f"/* Generated by generate.py from {THEME_URL}\n"
        f" * Surfaces and borders: chroma -> 0, then OKLab L' = ((L - {b:.4f}) / (1 - {b:.4f})) ^ {DEPTH:g}.\n"
        " */\n"
        '@-moz-document domain("codeberg.org") {\n'
    )
    global LAST_BODY, LAST_B
    LAST_BODY, LAST_B = body, b
    return header + indent(body) + "\n}\n", report


LAST_BODY = ""
LAST_B = 0.0


def site_js(body: str, b: float) -> str:
    """src/sites/codeberg.js for the userscript build."""
    css = indent(body, 3).replace("\\", "\\\\").replace("`", "\\`").replace("${", "\\${")
    return f"""/*
 * Codeberg
 * Generated by themes/codeberg/generate.py from {THEME_URL}. Don't edit by hand:
 * change the generator, run it, then run "node build.mjs".
 *
 * How it works
 * - Surfaces (page, boxes, menus, cards, inputs, buttons, code, labels, console, footer):
 *   chroma set to 0 in OKLCH, keeping OKLab lightness, so each grey looks as light as the
 *   tinted colour it replaces.
 * - Curve on OKLab L: L' = ((L - {b:.4f}) / (1 - {b:.4f})) ^ {DEPTH:g}. The black point
 *   rises until the darkest surface (the footer) is pure black; the power sinks the dark
 *   range a little further while white stays white.
 * - Borders and Codeberg's grey ramp get the same monotone and curve; the translucent
 *   white border is flattened over the original page colour first.
 * - Left alone: text, links, the blue navbar, accents, status colours and syntax colours.
 * - Applies to the "Codeberg Dark" theme, and to "Codeberg Auto" with a dark system theme.
 */
export default {{
  name: 'Codeberg',
  match: [
    'https://codeberg.org/*',
  ],
  include: [],
  exclude: [],
  connect: [],
  grant: [],
  test: (u) => u.hostname === 'codeberg.org',
  run() {{
    const style = document.createElement('style');
    style.id = 'tasteful-oled-codeberg';
    style.textContent = `
{css}
    `;
    (document.head || document.documentElement).appendChild(style);
  }},
}};
"""


def indent(text: str, levels: int = 1) -> str:
    pad = "    " * levels
    return "\n".join(pad + line if line else line for line in text.splitlines())


def main() -> None:
    global DEPTH
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--css", type=Path, help="local copy of theme-codeberg-dark.css")
    ap.add_argument("-o", "--output", type=Path, default=OUT_FILE)
    ap.add_argument("--stdout", action="store_true")
    ap.add_argument("--depth", type=float, default=DEPTH,
                    help=f"extra darkening as a power on OKLab L (default {DEPTH}, 1 = none)")
    args = ap.parse_args()

    if args.css:
        css = args.css.read_text()
    else:
        req = urllib.request.Request(THEME_URL, headers={"User-Agent": "tasteful-oled-generator"})
        with urllib.request.urlopen(req, timeout=30) as r:
            css = r.read().decode()

    DEPTH = args.depth
    style, report = build(css)
    print(f"{'scope':7} {'variable':34} {'L':>6} {'C':>6}  ->  L'", file=sys.stderr)
    for scope, name, L, C, L2 in sorted(report, key=lambda r: r[2]):
        print(f"{scope:7} {name:34} {L:6.3f} {C:6.3f}  ->  {L2:.3f}", file=sys.stderr)
    if args.stdout:
        sys.stdout.write(style)
    else:
        args.output.write_text(style)
        print(f"wrote {args.output}", file=sys.stderr)
        if SITE_FILE.parent.is_dir():
            SITE_FILE.write_text(site_js(LAST_BODY, LAST_B))
            print(f"wrote {SITE_FILE} (now run: node build.mjs)", file=sys.stderr)


if __name__ == "__main__":
    main()
