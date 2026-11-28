#!/usr/bin/env python3
"""Generate the Tasteful OLED colour theme from VS Code's own default dark theme.

  1. Resolve the default dark theme of the installed VS Code (following its
     "include" chain) into one standalone theme.
  2. Make every SURFACE colour monotone: neutral UI chrome (backgrounds,
     borders, shadows, hover/selection/inactive backgrounds) becomes a neutral
     grey of the same perceived lightness. Syntax colours, text colours and
     semantic accents (errors, git, diff, focus, badges, primary buttons, find
     highlights ...) are left alone. Alpha channels are kept.
  3. Lower every surface by the same perceived amount until the darkest opaque
     background is exactly #000000. Lightness is OKLab L with Ottosson's toe
     (Lr), which stays even near black, so the steps between layers are kept.

After a VS Code update:
  node dump-colors.js     saves every effective colour of the stock theme to
                          effective-colors.json, so surfaces the theme files leave
                          to VS Code's built-in defaults are covered too
  ./generate.py           writes themes/tasteful-oled-color-theme.json
Then bump "version" in package.json and add a CHANGELOG entry.
"""
import argparse
import json
import math
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
VSCODE = Path("/usr/share/code/resources/app")
THEME_DEFAULTS = VSCODE / "extensions/theme-defaults"
OUT = HERE / "themes/tasteful-oled-color-theme.json"
EFFECTIVE = HERE / "effective-colors.json"
NAME = "Tasteful OLED"

# --- which colour ids are surfaces -----------------------------------------
SURFACE_NAME = re.compile(r"background|border|shadow", re.I)
# never touched: semantic colours, accents, marks drawn on top of surfaces
KEEP = re.compile(
    r"focusBorder|focusOutline|^button\.(background|hoverBackground|border)$"
    r"|^extensionButton\.|badge|^progressBar\.|inputValidation|error|warning"
    r"|\.info|debugging|^statusBarItem\.(prominent|remote|offline)|^statusBar\.offline"
    r"|^diffEditor|^merge|gitDecoration|^editorGutter\.(?!background)"
    r"|findMatch|wordHighlight|selectionHighlight|matchHighlight|symbolHighlight"
    r"|IndentGuide|editorWhitespace|editorRuler|editorCursor|^charts\.|^confetti\."
    r"|^terminal\.ansi|^symbolIcon|BracketHighlight|BracketPairGuide|^minimap\."
    r"|^editorOverviewRuler\.(?!border|background)|^testing\.|^chart|Gradient"
    r"|^editorInlayHint|^editorGhostText|^editorUnnecessaryCode|^editorLightBulb"
    r"|^problems|^scmGraph|^terminalCommandDecoration|^terminalStickyScroll(?!\.|Hover)"
    r"|^notebook.*(Indicator|Icon)|^ports\.|^gauge\.|^inlineEdit|unicodeHighlight"
    r"|^editorMarker|^debugIcon|^debugConsole|^debugTokenExpression|^search\.resultsInfo"
    r"|^editor\.(stackFrame|focusedStackFrame|snippet|linkedEditing|fold(?!Placeholder))"
    r"|^peekViewEditorGutter|^activityBar\.dropBorder|^panel\.dropBorder|dropBackground"
    r"|dropIntoBackground|^sash\.|^editorCommentsWidget\.range|^chat\.(?!requestBubble)"
    r"|^agentsBadge|^agentsUnreadBadge|insertedLine|removedLine|^terminal\.findMatch"
    r"|^terminalOverviewRuler|^issues\.|^pullRequests\.|^simpleFindWidget\.sash",
    re.I,
)
# state backgrounds that are surfaces even when the stock theme tints them
# with the accent colour (selected row, selected text, hovered item ...)
STATE = re.compile(r"selection(Background|Border)$|selectedBackground$|focusBackground$"
                   r"|hoverBackground$|activeBackground$|inactiveBackground$|toggledBackground$", re.I)
NEUTRAL_MAX_CHROMA = 16     # max(r,g,b) - min(r,g,b) of "neutral" chrome
FOREGROUND_LIKE = 128       # opaque neutral greys this light are marks, not surfaces


def strip_jsonc(text):
    out, i, n, in_str = [], 0, len(text), False
    while i < n:
        c = text[i]
        if in_str:
            out.append(c)
            if c == "\\":
                out.append(text[i + 1]); i += 1
            elif c == '"':
                in_str = False
        elif c == '"':
            in_str = True; out.append(c)
        elif text.startswith("//", i):
            while i < n and text[i] != "\n":
                i += 1
            continue
        elif text.startswith("/*", i):
            i = text.index("*/", i) + 2
            continue
        else:
            out.append(c)
        i += 1
    return re.sub(r",(\s*[}\]])", r"\1", "".join(out))


def load_theme(path):
    """Theme file with its include chain merged (parents first)."""
    data = json.loads(strip_jsonc(path.read_text(encoding="utf-8")))
    base = {"colors": {}, "tokenColors": [], "semanticTokenColors": {}}
    if "include" in data:
        base = load_theme(path.parent / data["include"])
    base["colors"].update(data.get("colors") or {})
    if isinstance(data.get("tokenColors"), list):
        base["tokenColors"] = base["tokenColors"] + data["tokenColors"]
    base["semanticTokenColors"].update(data.get("semanticTokenColors") or {})
    if "semanticHighlighting" in data:
        base["semanticHighlighting"] = data["semanticHighlighting"]
    return base


def default_dark_theme():
    """(id, path) of the theme VS Code uses as its default dark theme."""
    theme_id = "Dark 2026"
    try:
        js = (VSCODE / "out/vs/workbench/workbench.desktop.main.js").read_text(encoding="utf-8", errors="replace")
        m = re.search(r'COLOR_THEME_DARK="([^"]+)"', js)
        if m:
            theme_id = m.group(1)
    except OSError:
        pass
    pkg = json.loads((THEME_DEFAULTS / "package.json").read_text(encoding="utf-8"))
    for t in pkg["contributes"]["themes"]:
        if t.get("id") == theme_id:
            return theme_id, THEME_DEFAULTS / t["path"]
    sys.exit(f"default dark theme {theme_id!r} not found in {THEME_DEFAULTS}")


def parse(color):
    if not isinstance(color, str) or not re.fullmatch(r"#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})", color):
        return None
    h = color[1:]
    if len(h) in (3, 4):
        h = "".join(ch * 2 for ch in h)
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return r, g, b, (h[6:8] if len(h) == 8 else None)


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


def classify(key, color):
    """'surface' | 'keep' for a colour id."""
    p = parse(color)
    if p is None or not SURFACE_NAME.search(key) or KEEP.search(key):
        return "keep"
    r, g, b, alpha = p
    neutral = max(r, g, b) - min(r, g, b) <= NEUTRAL_MAX_CHROMA
    if neutral:
        if alpha is None and grey_of(r, g, b) >= FOREGROUND_LIKE:
            return "keep"       # e.g. the active-item indicator line
        return "surface"
    return "surface" if STATE.search(key) else "keep"



def main():
    global VSCODE, THEME_DEFAULTS
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--vscode", type=Path, default=VSCODE, help="VS Code's resources/app folder")
    ap.add_argument("--list", action="store_true", help="print every transformed colour")
    args = ap.parse_args()
    VSCODE = args.vscode
    THEME_DEFAULTS = VSCODE / "extensions/theme-defaults"

    theme_id, path = default_dark_theme()
    theme = load_theme(path)
    colors = dict(theme["colors"])
    declared = set(colors)
    if EFFECTIVE.exists():
        for key, value in json.loads(EFFECTIVE.read_text()).items():
            if key not in colors and classify(key, value) == "surface":
                colors[key] = value     # surface left to VS Code's built-in default

    surfaces = {k: parse(v) for k, v in colors.items() if classify(k, v) == "surface"}
    lr = {k: lightness(r, g, b) for k, (r, g, b, _) in surfaces.items()}
    opaque_bg = [k for k in surfaces if surfaces[k][3] is None and re.search("background", k, re.I)]
    offset = min(lr[k] for k in opaque_bg)
    darkest = sorted(k for k in opaque_bg if lr[k] == offset)

    out = {}
    for key, value in colors.items():
        if key in surfaces:
            g = grey(lr[key] - offset)
            out[key] = "#%02x%02x%02x%s" % (g, g, g, surfaces[key][3] or "")
        elif key in declared:
            out[key] = value
    # the terminal sits on the darkest surface, like the editor
    out["terminal.background"] = "#000000"
    if "terminalCursor.background" in out:
        out["terminalCursor.background"] = "#000000"

    result = {
        "$schema": "vscode://schemas/color-theme",
        "name": NAME,
        "type": "dark",
        "semanticHighlighting": theme.get("semanticHighlighting", True),
        "colors": dict(sorted(out.items())),
        "tokenColors": theme["tokenColors"],
    }
    if theme["semanticTokenColors"]:
        result["semanticTokenColors"] = theme["semanticTokenColors"]
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")

    extra = sorted(set(surfaces) - declared)
    print(f"base theme   : {theme_id} ({path})")
    print(f"surfaces     : {len(surfaces)} monotone, lowered by Lr {offset:.4f}"
          + (f", {len(extra)} from built-in defaults" if extra else ""))
    print(f"darkest      : {', '.join(darkest)} -> #000000")
    levels = sorted({out[k] for k in opaque_bg})
    print(f"opaque levels: {' '.join(levels)}")
    print(f"written      : {OUT}")
    if args.list:
        for key in sorted(surfaces):
            print(f"  {key:52} {colors[key]:>10} -> {out[key]}")


if __name__ == "__main__":
    main()
