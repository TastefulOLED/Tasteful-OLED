#!/usr/bin/env python3
"""Generate the Tasteful OLED Firefox theme from Firefox's own Dark theme.

  1. STOCK below holds the colours Firefox's built-in Dark theme draws, read
     from a running Firefox (see "After a Firefox update"). Translucent layers
     are composited onto the surface they sit on, as Firefox draws them.
  2. Every SURFACE becomes monotone: a neutral grey of the same perceived
     lightness. This drops the violet tint of the greys and the violet-orange
     gradient over the tab strip. Text, icons and accents, which Firefox
     also tints violet, become neutral grey too, at their own lightness.
  3. Every surface is lowered by the same perceived amount until the darkest
     opaque one (the selected tab, the focused address bar and menus) is
     exactly #000000. Lightness is OKLab L with Ottosson's toe (Lr), which
     stays even near black, so the steps between layers are kept.

After a Firefox update, start Firefox with its Dark theme on a spare profile and
check the values in STOCK against the computed styles of the browser window
(the CSS variable names are given next to each value). Then:
  ./generate.py        writes theme/manifest.json
and bump VERSION.
"""
import json
import math
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / "theme/manifest.json"
VERSION = "1.0.0"
TESTED = "Firefox 161"


def over(top, alpha, base):
    """top at alpha composited over the opaque colour base."""
    return tuple(round(t * alpha + b * (1 - alpha)) for t, b in zip(top, base))


# --- Firefox 161 Dark theme (browser.nova.enabled) --------------------------
FRAME = (37, 36, 40)                       # body background, --color-gray-70
TOOLBAR = over((0, 0, 0), 0.2, FRAME)      # --toolbar-background-color: black 20%
FIELD = over((0, 0, 0), 0.2, TOOLBAR)      # --toolbar-field-background-color: black 20%
RAISED = (23, 21, 25)                      # --color-gray-80: selected tab, focused field, panels
CANVAS = (28, 27, 34)                      # --background-color-canvas: sidebar, new tab page
LINE = (63, 62, 66)                        # --color-gray-60: field border, separators
HOVER = (182, 170, 217)                    # --color-violet-desaturated-30, used translucent

# theme key -> (rgb, alpha); every one of these is a surface
SURFACES = {
    "frame": (FRAME, None),
    "frame_inactive": (FRAME, None),
    "toolbar": (TOOLBAR, None),
    "tab_selected": (RAISED, None),
    "toolbar_field": (FIELD, None),
    "toolbar_field_focus": (RAISED, None),
    "toolbar_field_border": (LINE, None),
    "popup": (RAISED, None),
    "popup_border": (LINE, None),
    "sidebar": (CANVAS, None),
    "sidebar_border": (LINE, 0.5),
    "ntp_background": (CANVAS, None),
    "toolbar_top_separator": (LINE, 0.5),
    "toolbar_bottom_separator": (LINE, 0.5),
    "toolbar_vertical_separator": (LINE, 0.5),
    "tab_background_separator": (LINE, None),
    "button_background_hover": (HOVER, 0.25),  # --toolbarbutton-background-color-hover
    "button_background_active": (HOVER, 0.4),  # --toolbarbutton-background-color-active
    "popup_highlight": (HOVER, 0.25),
    "sidebar_highlight": (HOVER, 0.25),
    "toolbar_field_highlight": (HOVER, 0.4),   # selected text, --color-accent-primary by default
}
# text, icons and accents: Firefox tints them violet, so they become a neutral
# grey of the same perceived lightness, without being lowered
TEXT = {
    "tab_text": (242, 240, 248),               # --tab-text-color-selected
    "tab_background_text": (242, 240, 248),    # --toolbox-text-color
    "toolbar_text": (252, 251, 255),           # --toolbar-text-color
    "icons": (231, 225, 248),                  # --toolbarbutton-icon-fill
    "icons_attention": (184, 156, 255),        # --toolbarbutton-icon-fill-attention
    "toolbar_field_text": (231, 225, 248),     # --toolbar-field-text-color
    "toolbar_field_text_focus": (231, 225, 248),
    "toolbar_field_highlight_text": (252, 251, 255),
    "tab_loading": (184, 156, 255),            # --tab-icon-fill-loading
    "popup_text": (242, 240, 248),             # --panel-text-color
    "popup_highlight_text": (242, 240, 248),
    "sidebar_text": (249, 249, 250),           # --sidebar-text-color
    "sidebar_highlight_text": (249, 249, 250),
    "ntp_text": (251, 251, 254),
}

def to_linear(v):
    v /= 255
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def to_srgb(y):
    v = 12.92 * y if y <= 0.0031308 else 1.055 * y ** (1 / 2.4) - 0.055
    return max(0, min(255, round(v * 255)))


def oklab_l(r, g, b):
    """OKLab lightness of an sRGB colour."""
    r, g, b = to_linear(r), to_linear(g), to_linear(b)
    l = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3)
    m = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3)
    s = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3)
    return 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s


# Ottosson's toe: OKLab L remapped so equal steps look equal near black (the Lr of OKHSL)
K1, K2 = 0.206, 0.03
K3 = (1 + K1) / (1 + K2)


def toe(L):
    return 0.5 * (K3 * L - K1 + math.sqrt((K3 * L - K1) ** 2 + 4 * K2 * K3 * L))


def toe_inv(lr):
    return (lr * lr + K1 * lr) / (K3 * (lr + K2))


def lightness(r, g, b):
    """Perceived lightness Lr (0 black .. 1 white)."""
    return toe(oklab_l(r, g, b))


def grey(lr):
    """Neutral grey (0-255) of perceived lightness Lr."""
    return to_srgb(max(0.0, toe_inv(max(0.0, lr))) ** 3)


def grey_of(r, g, b):
    """Neutral grey with the same perceived lightness."""
    return grey(lightness(r, g, b))



def css(rgb, alpha=None):
    if alpha is None:
        return "#%02x%02x%02x" % rgb
    return "rgba(%d, %d, %d, %s)" % (*rgb, ("%.2f" % alpha).rstrip("0").rstrip("."))


def main():
    lr = {k: lightness(*rgb) for k, (rgb, _) in SURFACES.items()}
    opaque = [k for k, (_, a) in SURFACES.items() if a is None and "border" not in k and "separator" not in k]
    offset = min(lr[k] for k in opaque)
    colors = {}
    for key, (rgb, alpha) in SURFACES.items():
        g = grey(lr[key] - offset)
        colors[key] = css((g, g, g), alpha)
    for key, rgb in TEXT.items():
        g = grey_of(*rgb)
        colors[key] = css((g, g, g))
    # the focused address bar gets a quiet grey border instead of the bright
    # accent: Firefox's field border grey, not lowered, one step above it
    g = grey_of(*LINE)
    colors["toolbar_field_border_focus"] = css((g, g, g))
    # no accent outline around the selected tab
    colors["tab_line"] = "rgba(0, 0, 0, 0)"
    manifest = {
        "manifest_version": 2,
        "name": "Tasteful OLED",
        "version": VERSION,
        "description": "Firefox's own dark theme brought down to black, with layered surfaces you can still tell apart.",
        "browser_specific_settings": {"gecko": {"id": "tasteful-oled@tastefuloled", "strict_min_version": "128.0"}},
        "theme": {
            "colors": dict(sorted(colors.items())),
            "properties": {"color_scheme": "dark", "content_color_scheme": "dark"},
        },
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    darkest = sorted(k for k in opaque if lr[k] == offset)
    print(f"lowered by Lr {offset:.4f}; darkest: {', '.join(darkest)} -> #000000")
    for key, (rgb, alpha) in SURFACES.items():
        print(f"  {key:28} {css(rgb, alpha):>24} -> {colors[key]}")


if __name__ == "__main__":
    main()
