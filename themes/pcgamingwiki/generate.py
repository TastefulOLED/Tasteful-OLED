#!/usr/bin/env python3
"""Generate the Tasteful OLED theme for PCGamingWiki (www.pcgamingwiki.com).

PCGamingWiki only ships a light skin ("overclocked"), so this builds a dark one
from it. Every colour in the live stylesheets is remapped in OKLab / OKLCH by the
role it plays in its declaration. With d = 1 - L, the perceptual distance from
white:

- surface (background, background-color, background-image)
    The page behind the content (PAGE, #e5ecf9) is the black point. Every light
    surface is placed by its perceptual distance from it, e = |L - L_page|:
        L' = SURF_LIFT + SURF_SLOPE * e
    so the white cards that sat on the page (tables, infobox, contents box,
    home panels) and the greys below it keep a visible step above black. The
    content column itself, white in the original, is pure black. Dark surfaces (the #333 site header) are
    scaled down by DARK_SURF. Pale tints (notices, highlights) keep their hue,
    with chroma scaled to the new lightness. Saturated surfaces (blue table
    heads, buttons) stay as they are.
- ink (color, fill, caret-color, outline-color, text-decoration-color)
    Dark text is flipped with a compressive curve:  L' = INK_TOP * d ^ INK_GAMMA
    Black text becomes soft white, #333 body text light grey, and lighter greys
    stay a step dimmer. Hue and chroma are kept (gamut clipped), so links stay
    blue and red links stay red. Colours that already reach INK_MIN_CONTRAST on
    black are untouched.
- line (border*, column-rule)
    L' = LINE_LIFT + LINE_SLOPE * d ^ LINE_GAMMA keeps dividers visible on black.

Translucent greys (shadows, overlays) are kept. Images and video are never
inverted or dimmed, except the black-and-white REAL AI rating badges.

Usage:
    python3 generate.py                # fetch the live CSS, write the theme files
    python3 generate.py --cache DIR    # read/write the fetched CSS in DIR
    python3 generate.py --stdout       # print the CSS instead of writing files
"""

from __future__ import annotations

import argparse
import base64
import math
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

BASE = "https://www.pcgamingwiki.com/w/load.php"
# ResourceLoader modules whose styles paint the pages (the skin, the site CSS,
# and the modules article, list, search and special pages load).
MODULES = [
    "skins.overclocked.styles",
    "site.styles",
    "ext.cite.styles",
    "ext.cite.ux-enhancements",
    "ext.cargo.main",
    "jquery.makeCollapsible.styles",
    "jquery.tablesorter.styles",
    "mediawiki.page.gallery.styles",
    "mediawiki.searchSuggest",
    "jquery.suggestions",
    "mediawiki.special.search.styles",
    "mediawiki.htmlform.styles",
    "oojs-ui-core.styles",
    "oojs-ui.styles.indicators",
    "mediawiki.widgets.styles",
    "mediawiki.toc",
    "mediawiki.special",
    "mediawiki.diff.styles",
]
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0 Safari/537.36"

HERE = Path(__file__).resolve().parent
OUT_FILE = HERE / "pcgamingwiki-oled.user.css"
SITE_FILE = HERE.parents[1] / "src" / "sites" / "pcgamingwiki.js"

# ------------------------------------------------------------------ settings

NEUTRAL_C = 0.03      # OKLCH chroma below which a colour counts as grey
ACCENT_C = 0.06       # chroma at or above which a surface or border is an accent
PALE_L = 0.82         # ...unless it is lighter than this (a pale tinted panel)

PAGE = "#e5ecf9"       # the page behind the content: the black point for surfaces
SURF_LIFT = 0.12      # first step above black, for a surface just off the page
SURF_SLOPE = 0.9      # spacing kept between the surfaces above it
DARK_SURF = 0.62      # dark surfaces (the #333 header) are scaled by this

INK_TOP = 0.93        # lightness black text ends up at
INK_GAMMA = 0.28      # < 1 lifts mid greys so body text stays bright
INK_MIN_CONTRAST = 4.5

LINE_LIFT = 0.24      # a border just off white ends up here
LINE_SLOPE = 0.42
LINE_GAMMA = 0.8

GLYPH_CONTRAST = 4.5  # the skin's SVG icons are lifted to this contrast on black


# ------------------------------------------------------------- OK colour maths


def srgb_to_linear(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def linear_to_srgb(c: float) -> float:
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


def oklab_to_linear(L: float, a: float, b: float) -> tuple[float, float, float]:
    l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
    return (
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
    )


def to_oklch(rgb) -> tuple[float, float, float]:
    L, a, b = srgb_to_oklab(*rgb)
    return L, math.hypot(a, b), math.atan2(b, a)


def in_gamut(lin) -> bool:
    return all(-1e-4 <= v <= 1 + 1e-4 for v in lin)


def oklch_to_srgb(L: float, C: float, h: float) -> tuple[float, ...]:
    """OKLCH -> sRGB, lowering chroma (never lightness or hue) to stay in gamut."""
    L = min(max(L, 0.0), 1.0)
    if not in_gamut(oklab_to_linear(L, C * math.cos(h), C * math.sin(h))):
        lo, hi = 0.0, C
        for _ in range(30):
            mid = (lo + hi) / 2
            if in_gamut(oklab_to_linear(L, mid * math.cos(h), mid * math.sin(h))):
                lo = mid
            else:
                hi = mid
        C = lo
    lin = oklab_to_linear(L, C * math.cos(h), C * math.sin(h))
    return tuple(linear_to_srgb(min(max(v, 0.0), 1.0)) for v in lin)


def luminance(rgb) -> float:
    r, g, b = (srgb_to_linear(v) for v in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


PAGE_L = srgb_to_oklab(*(int(PAGE[i:i + 2], 16) / 255 for i in (1, 3, 5)))[0]

# ------------------------------------------------------------------ the maps
# Each returns the new OKLab L, or None to keep the colour as it is.


def map_surface(L: float, C: float, rgb) -> float | None:
    if C >= ACCENT_C and L < PALE_L:
        return None
    if L < 0.6:
        return L * DARK_SURF
    d = abs(L - PAGE_L)
    return 0.0 if d <= 0.004 else SURF_LIFT + SURF_SLOPE * d


def map_ink(L: float, C: float, rgb) -> float | None:
    if C >= NEUTRAL_C and (luminance(rgb) + 0.05) / 0.05 >= INK_MIN_CONTRAST:
        return None
    if C < NEUTRAL_C and L >= 0.6:
        return None  # already light: it sits on a dark or coloured surface
    return INK_TOP * (1 - L) ** INK_GAMMA


def map_line(L: float, C: float, rgb) -> float | None:
    if C >= ACCENT_C and L < PALE_L:
        return None
    return LINE_LIFT + LINE_SLOPE * (1 - L) ** LINE_GAMMA


def map_glyph(L: float, C: float, rgb) -> float | None:
    """Icon colours: raised just until they reach GLYPH_CONTRAST on black."""
    if contrast_on_black(rgb) >= GLYPH_CONTRAST:
        return None
    lo, hi = L, 1.0
    for _ in range(30):
        mid = (lo + hi) / 2
        if contrast_on_black(oklch_to_srgb(mid, C, math.atan2(*reversed(srgb_to_oklab(*rgb)[1:])))) >= GLYPH_CONTRAST:
            hi = mid
        else:
            lo = mid
    return hi


def contrast_on_black(rgb) -> float:
    return (luminance(rgb) + 0.05) / 0.05


MAPS = {"surface": map_surface, "ink": map_ink, "line": map_line, "glyph": map_glyph}

NAMED = {"white": "#ffffff", "black": "#000000", "silver": "#c0c0c0", "gray": "#808080", "grey": "#808080"}
COLOR = re.compile(
    r"#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b"
    r"|rgba?\(\s*[\d.]+%?\s*,?\s*[\d.]+%?\s*,?\s*[\d.]+%?\s*(?:[,/]\s*[\d.]+%?\s*)?\)"
    r"|\b(?:white|black|silver|gray|grey)\b",
    re.I,
)


def parse_color(tok: str):
    t = NAMED.get(tok.lower(), tok)
    if t.startswith("#"):
        h = t[1:]
        if len(h) in (3, 4):
            h = "".join(c * 2 for c in h)
        vals = [int(h[i : i + 2], 16) / 255 for i in range(0, len(h), 2)]
        return vals[:3], (vals[3] if len(vals) == 4 else 1.0)
    nums = re.findall(r"[\d.]+%?", t)
    ch = [float(n[:-1]) * 2.55 if n.endswith("%") else float(n) for n in nums[:3]]
    alpha = 1.0
    if len(nums) > 3:
        alpha = float(nums[3][:-1]) / 100 if nums[3].endswith("%") else float(nums[3])
    return [c / 255 for c in ch], alpha


def fmt(rgb, alpha: float = 1.0) -> str:
    r, g, b = (round(min(max(v, 0), 1) * 255) for v in rgb)
    out = f"#{r:02x}{g:02x}{b:02x}"
    return out if alpha >= 1 else out + f"{round(alpha * 255):02x}"


def remap(tok: str, role: str) -> str | None:
    rgb, alpha = parse_color(tok)
    L, C, h = to_oklch(rgb)
    if alpha < 1 and C < NEUTRAL_C:
        # translucent black still reads as a shadow on black; translucent white
        # is an overlay on a coloured header or an image
        return None
    if role == "icon":
        return None
    L2 = MAPS[role](L, C, rgb)
    if L2 is None:
        return None
    if C < NEUTRAL_C:
        C2 = 0.0
    elif role == "surface":
        C2 = C * min(L2, L) / max(L2, L, 1e-6)
    else:
        C2 = C
    return fmt(oklch_to_srgb(L2, C2, h), alpha)


def gray(L: float) -> str:
    return fmt(oklch_to_srgb(L, 0, 0))


def role_of(prop: str) -> str | None:
    p = prop.lower().removeprefix("-webkit-").removeprefix("-moz-")
    if p in ("background", "background-color", "background-image"):
        return "surface"
    if p in ("list-style-image", "list-style", "content", "mask-image", "mask"):
        return "icon"
    if p in ("color", "fill", "stroke", "caret-color", "outline", "outline-color", "text-decoration-color"):
        return "ink"
    if p.startswith("border") or p.startswith("column-rule"):
        return "line"
    return None


# --------------------------------------------------------------- CSS walking


def walk(css: str):
    """Yield (at-rule wrappers, selector, body) for every style rule."""

    def inner(text: str, wrappers: tuple[str, ...]):
        i, n = 0, len(text)
        while i < n:
            j = text.find("{", i)
            if j == -1:
                return
            head = text[i:j].split(";")[-1].strip()  # drop statements like @import ...;
            depth, k = 1, j + 1
            while depth and k < n:
                depth += {"{": 1, "}": -1}.get(text[k], 0)
                k += 1
            body = text[j + 1 : k - 1]
            if head.startswith(("@media", "@supports")):
                yield from inner(body, wrappers + (head,))
            elif head and not head.startswith("@"):  # skip @font-face, @keyframes, ...
                yield wrappers, head, body
            i = k

    yield from inner(re.sub(r"/\*.*?\*/", "", css, flags=re.S), ())


def split_decls(body: str):
    parts, depth, cur = [], 0, ""
    for ch in body:
        depth += {"(": 1, ")": -1}.get(ch, 0)
        if ch == ";" and depth == 0:
            parts.append(cur)
            cur = ""
        else:
            cur += ch
    parts.append(cur)
    for d in parts:
        if ":" in d:
            p, v = d.split(":", 1)
            yield p.strip(), v.strip()


def rewrite_value(value: str, role: str) -> str | None:
    v = re.sub(r"\s*!important\s*$", "", value, flags=re.I)
    changed = False

    def sub(m):
        nonlocal changed
        new = remap(m.group(0), role)
        if new is None:
            return m.group(0)
        changed = True
        return new

    def url(p: str) -> str:
        nonlocal changed
        m = ICON_URL.fullmatch(p)
        data = icon_data(m.group(2)) if m else inline_icon(p)
        if data:
            changed = True
            return data
        return p

    # colours inside url() are left alone; the skin's own SVG icons are recoloured
    parts = re.split(r"(url\((?:[^()]|\([^()]*\))*\))", v)
    v = "".join(url(p) if p.startswith("url(") else COLOR.sub(sub, p) for p in parts)
    return v if changed else None


# ------------------------------------------------------------------ icons
# The skin draws its glyphs (info, fix, OS, notice and project icons) as SVG
# files in navy that disappears on black. Each is fetched, its colours go
# through the glyph map, and it is inlined as a data: URI.

DATA_SVG = re.compile(r"""url\(\s*(["']?)data:image/svg\+xml(;base64)?,(.*?)\1\s*\)""", re.S)


def recolour_svg(svg: str) -> str | None:
    """The SVG with its colours through the glyph map, or None if nothing changed."""
    if not re.search(r"<svg[\s>]", svg):
        return None  # not an SVG (an error page, say)
    changed = False

    def sub(m):
        nonlocal changed
        new = remap(m.group(0), "glyph")
        if new is None:
            return m.group(0)
        changed = True
        return new

    out = COLOR.sub(sub, svg)
    return out if changed else None


def svg_url(svg: str) -> str:
    return 'url("data:image/svg+xml,' + urllib.parse.quote(svg.strip(), safe=" =:/;,'") + '")'


def inline_icon(p: str) -> str | None:
    """A data: SVG written into the site's CSS, recoloured like the icon files."""
    m = DATA_SVG.fullmatch(p)
    if not m:
        return None
    _, b64, payload = m.groups()
    try:
        svg = base64.b64decode(payload).decode("utf-8") if b64 else urllib.parse.unquote(payload)
    except ValueError:
        return None
    out = recolour_svg(svg)
    return svg_url(out) if out else None


ICON_URL = re.compile(r"""url\(\s*(["']?)(/w/skins/[^"')]+\.svg(?:\?[^"')]*)?)\1\s*\)""")
ICON_CACHE: dict[str, str | None] = {}
CACHE_DIR: Path | None = None


def icon_data(path: str) -> str | None:
    if path in ICON_CACHE:
        return ICON_CACHE[path]
    ICON_CACHE[path] = None
    try:
        svg = fetch_url("https://www.pcgamingwiki.com" + path, path.split("?")[0].replace("/", "_"))
    except OSError as e:
        print(f"warning: {path}: {e}", file=sys.stderr)
        return None
    out = recolour_svg(svg)
    if out:
        ICON_CACHE[path] = svg_url(out)
    return ICON_CACHE[path]


def base_css() -> str:
    """Defaults the skin leaves to the browser (page text, form fields)."""
    ink = gray(INK_TOP * (1 - to_oklch(parse_color("#222")[0])[0]) ** INK_GAMMA)
    field = gray(map_surface(1.0, 0.0, (1, 1, 1)))
    line = gray(LINE_LIFT + LINE_SLOPE * (1 - to_oklch(parse_color("#a2a9b1")[0])[0]) ** LINE_GAMMA)
    return "\n".join([
        ":root { color-scheme: dark; }",
        f"html, body {{ background-color: #000000 !important; color: {ink}; }}",
        f"input, textarea, select {{ background-color: {field}; color: inherit; border-color: {line}; }}",
    ])


def theme_css(sources: list[str]) -> str:
    """The theme's rules, in two cascade layers.

    Every declaration of a property that carries colour is re-emitted with
    !important, changed or not, so the site's own cascade between those
    declarations still decides (a white button label, a "background: none" that
    hides an icon). Important declarations in a layer beat the site's unlayered
    ones, and an earlier layer beats a later one, so the site's own !important
    declarations go in the first layer to keep their priority.
    """
    layers: dict[str, list[str]] = {"important": [], "normal": []}
    for css in sources:
        for wrappers, sel, body in walk(css):
            decls: dict[str, list[str]] = {"important": [], "normal": []}
            for prop, value in split_decls(body):
                role = role_of(prop)
                if not role or prop.startswith("--"):
                    continue
                important = bool(re.search(r"!\s*important\s*$", value, re.I))
                new = rewrite_value(value, role)
                if new is None:
                    new = re.sub(r"\s*!\s*important\s*$", "", value, flags=re.I)
                    if "data:" in new:
                        continue  # an unchanged inline image: re-emitting it only adds weight
                decls["important" if important else "normal"].append(f"{prop}: {new} !important;")
            for layer, items in decls.items():
                if items:
                    rule = f"{sel} {{ {' '.join(items)} }}"
                    for w in reversed(wrappers):
                        rule = f"{w} {{ {rule} }}"
                    layers[layer].append(rule)
    return "\n".join([
        "@layer tasteful-oled-important, tasteful-oled;",
        base_css(),
        "@layer tasteful-oled-important {",
        *layers["important"],
        "}",
        "@layer tasteful-oled {",
        *layers["normal"],
        extra_css(),
        "}",
    ]) + "\n"


def extra_css() -> str:
    """Rules the colour maps can't derive from the stylesheets."""
    card = gray(map_surface(1.0, 0.0, (1, 1, 1)))  # the white card the rows sit on
    menu = gray(map_surface(1.0, 0.0, (1, 1, 1)))
    return "\n".join([
        # The content column is a white card on the page in the light skin; on
        # OLED it is the page, so it is black and the cards inside it lift.
        "#main-content { background-color: #000000 !important; }",
        # The REAL AI rating badges are black-on-white images. Inverted, with the
        # (now black) square screened away, they read as white on whatever
        # panel they sit on.
        'img[src*="/REAL_AI_rating_"] { filter: invert(1) !important; mix-blend-mode: screen; }',
        # The search suggestions float over the page: one surface step above it
        # instead of the page's black, like the site's other menus.
        f".suggestions-results, .suggestions-special {{ background-color: {menu} !important; }}",
        # "Notable releases" rows: a white PNG with a round hole made the date
        # badge look round on the white card. Same mask, in the card's colour.
        ".page-Home .table-assignment-body-row:nth-of-type(2n) {"
        f" background-image: radial-gradient(circle at 17.5px 17.5px, transparent 17px, {card} 17.5px) !important;"
        " background-size: 35px 35px !important; background-repeat: no-repeat !important; }",
    ])

# ---------------------------------------------------------------- fetching


def fetch_url(url: str, name: str) -> str:
    if CACHE_DIR and (f := CACHE_DIR / name).exists():
        return f.read_text()
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=30) as r:
        text = r.read().decode("utf-8")
    if CACHE_DIR:
        CACHE_DIR.mkdir(parents=True, exist_ok=True)
        (CACHE_DIR / name).write_text(text)
    return text


def fetch(module: str) -> str:
    query = urllib.parse.urlencode({"lang": "en", "modules": module, "only": "styles", "skin": "overclocked"})
    return fetch_url(BASE + "?" + query, f"{module}.css")


# ------------------------------------------------------------------ output

PARAM_KEYS = ["PAGE_L", "NEUTRAL_C", "ACCENT_C", "PALE_L", "SURF_LIFT", "SURF_SLOPE", "DARK_SURF",
              "INK_TOP", "INK_GAMMA", "INK_MIN_CONTRAST", "LINE_LIFT", "LINE_SLOPE", "LINE_GAMMA"]

SITE_TEMPLATE = r'''/*
 * PCGamingWiki
 * Generated by themes/pcgamingwiki/generate.py from PCGamingWiki's live stylesheets.
 * Don't edit by hand: change the generator, run it, then run "node build.mjs".
 *
 * How it works
 * - PCGamingWiki only has a light skin, so this builds a dark one from it in OKLab/OKLCH.
 *   Every colour in the site's CSS is remapped by what it paints:
 *   - surfaces: the page behind the content (#e5ecf9) is the black point, and every light
 *     surface is placed by its distance from it, L' = SURF_LIFT + SURF_SLOPE * |L - L_page|.
 *     The content column is pure black, and the white cards on it (tables, infobox, contents
 *     box, home panels) and every stripe and header keep a visible step above it. Pale
 *     tints (notices, highlights) keep their hue. Saturated surfaces (blue table heads,
 *     buttons) stay as they are.
 *   - text: L' = INK_TOP * d ^ INK_GAMMA, so dark text turns light and the grey hierarchy
 *     is kept. Links keep their hue and chroma and are only lightened.
 *   - borders: L' = LINE_LIFT + LINE_SLOPE * d ^ LINE_GAMMA, so dividers stay visible.
 * - Colours set inline by wiki templates (style="...") get the same maps at runtime.
 * - Images, video and translucent shadows are left alone, except the black-and-white REAL AI
 *   rating badges, which are inverted so they sit on the dark panels.
 */
export default {
  name: 'PCGamingWiki',
  match: [
    'https://www.pcgamingwiki.com/*',
    'https://pcgamingwiki.com/*',
  ],
  include: [],
  exclude: [],
  connect: [],
  grant: [],
  test: (u) => u.hostname === 'www.pcgamingwiki.com' || u.hostname === 'pcgamingwiki.com',
  run() {
    const P = { /*@PARAMS@*/ };

    // ---- OKLab, shared with generate.py ----
    const toLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    const toSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
    const toLch = (r, g, b) => {
      const R = toLin(r), G = toLin(g), B = toLin(b);
      const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
      const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
      const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
      const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
      const a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
      const bb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
      return [L, Math.hypot(a, bb), Math.atan2(bb, a)];
    };
    const labLin = (L, a, b) => {
      const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
      const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
      const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
      return [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
      ];
    };
    const inGamut = (v) => v.every((x) => x >= -1e-4 && x <= 1 + 1e-4);
    const fromLch = (L, C, h) => {
      L = Math.min(1, Math.max(0, L));
      let lo = 0, hi = C;
      if (!inGamut(labLin(L, C * Math.cos(h), C * Math.sin(h)))) {
        for (let i = 0; i < 30; i++) {
          const mid = (lo + hi) / 2;
          if (inGamut(labLin(L, mid * Math.cos(h), mid * Math.sin(h)))) lo = mid; else hi = mid;
        }
        hi = lo;
      }
      return labLin(L, hi * Math.cos(h), hi * Math.sin(h)).map((x) => Math.round(toSrgb(Math.min(1, Math.max(0, x))) * 255));
    };
    const lum = (r, g, b) => 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
    const MAP = {
      surface: (L, C) => (C >= P.ACCENT_C && L < P.PALE_L ? null : L < 0.6 ? L * P.DARK_SURF : Math.abs(L - P.PAGE_L) <= 0.004 ? 0 : P.SURF_LIFT + P.SURF_SLOPE * Math.abs(L - P.PAGE_L)),
      ink: (L, C, rgb) => {
        if (C >= P.NEUTRAL_C && (lum(...rgb) + 0.05) / 0.05 >= P.INK_MIN_CONTRAST) return null;
        if (C < P.NEUTRAL_C && L >= 0.6) return null;
        return P.INK_TOP * (1 - L) ** P.INK_GAMMA;
      },
      line: (L, C) => (C >= P.ACCENT_C && L < P.PALE_L ? null : P.LINE_LIFT + P.LINE_SLOPE * (1 - L) ** P.LINE_GAMMA),
    };
    const remap = (r, g, b, a, role) => {
      const rgb = [r / 255, g / 255, b / 255];
      const [L, C, h] = toLch(...rgb);
      if (a < 1 && C < P.NEUTRAL_C) return null;
      const L2 = MAP[role](L, C, rgb);
      if (L2 == null) return null;
      const C2 = C < P.NEUTRAL_C ? 0 : role === 'surface' ? C * Math.min(L2, L) / Math.max(L2, L, 1e-6) : C;
      const [R, G, B] = fromLch(L2, C2, h);
      return a < 1 ? `rgba(${R}, ${G}, ${B}, ${a})` : `rgb(${R}, ${G}, ${B})`;
    };

    // ---- inline style="" colours from wiki templates ----
    const ROLES = [
      ['background-color', 'surface'], ['color', 'ink'],
      ['border-top-color', 'line'], ['border-right-color', 'line'], ['border-bottom-color', 'line'], ['border-left-color', 'line'],
    ];
    const RGB = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/;
    const fixInline = (el) => {
      if (el.dataset.oled === el.getAttribute('style')) return;
      for (const [prop, role] of ROLES) {
        const v = el.style.getPropertyValue(prop);
        const m = v && RGB.exec(v);
        if (!m) continue;
        const out = remap(+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4], role);
        if (out) el.style.setProperty(prop, out, 'important');
      }
      el.dataset.oled = el.getAttribute('style');
    };
    const scan = (root) => {
      if (root.nodeType !== 1) return;
      if (root.hasAttribute('style')) fixInline(root);
      root.querySelectorAll('[style]').forEach(fixInline);
    };

    // ---- inject ----
    const style = document.createElement('style');
    style.id = 'tasteful-oled-pcgamingwiki';
    style.textContent = `
/*@CSS@*/`;
    const mount = () => {
      const parent = document.head || document.documentElement;
      if (style.parentNode !== parent || parent.lastElementChild !== style) parent.appendChild(style);
    };
    mount();
    const start = () => {
      mount();
      scan(document.body);
      new MutationObserver((records) => {
        for (const r of records) {
          if (r.type === 'attributes') fixInline(r.target);
          else r.addedNodes.forEach(scan);
        }
      }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
  },
};
'''


def site_js(css: str) -> str:
    bt, bs = chr(96), chr(92)
    esc = css.replace(bs, bs + bs).replace(bt, bs + bt).replace("$" + "{", bs + "$" + "{")
    params = ", ".join(f"{k}: {globals()[k]!r}" for k in PARAM_KEYS)
    return SITE_TEMPLATE.replace("/*@PARAMS@*/", params).replace("/*@CSS@*/", esc)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--cache", type=Path, help="directory to read/write the fetched CSS")
    ap.add_argument("--stdout", action="store_true", help="print the CSS instead of writing files")
    args = ap.parse_args()

    global CACHE_DIR
    CACHE_DIR = args.cache
    css = theme_css([fetch(m) for m in MODULES])
    if args.stdout:
        sys.stdout.write(css)
        return
    header = (
        "/* ==UserStyle==\n"
        "@name           PCGamingWiki - Tasteful OLED\n"
        "@namespace      tasteful-oled\n"
        "@version        1.0.0\n"
        "@description    A pure-black dark theme for PCGamingWiki, built in OKLab from its light skin.\n"
        "@license        MIT\n"
        "@preprocessor   default\n"
        "==/UserStyle== */\n\n"
        "/* Generated by generate.py. Don't edit by hand. */\n"
        '@-moz-document domain("pcgamingwiki.com") {\n'
    )
    OUT_FILE.write_text(header + css + "}\n")
    print(f"wrote {OUT_FILE} ({len(css)} bytes)", file=sys.stderr)
    if SITE_FILE.parent.is_dir():
        SITE_FILE.write_text(site_js(css))
        print(f"wrote {SITE_FILE} (now run: node build.mjs)", file=sys.stderr)


if __name__ == "__main__":
    main()
