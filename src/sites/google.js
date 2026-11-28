/*
 * How it works
 * - Source: Google Search's own dark theme. Google ships its colours in obfuscated variable
 *   names (--xhUGwc, --XKMDxc...) and in hard-coded colours on obfuscated class names, and
 *   both change between deploys. So instead of a fixed list, the theme reads Google's
 *   stylesheets as they load and rewrites the surface colours in place, in the same rule, so
 *   the cascade is exactly Google's own.
 * - Surfaces: opaque (or translucent) colours that are low in chroma (OKLab C < 0.045) and no
 *   lighter than OKLab L 0.46, used as a background, border or outline colour, or as a custom
 *   property holding a single colour. Gradient stops and var() fallbacks count too (the AI
 *   Overview's "Show more" fade, the loading shimmer). Text colours, links, accent blues (the selected filter
 *   chips, buttons), images and video are never touched.
 * - Monotone: each surface becomes an achromatic gray at the same OKLab lightness, so the
 *   blue-gray surfaces become neutral gray.
 * - Black point: Lr = OKLab lightness with Ottosson's toe (perceptually even near black).
 *   The black point sits on the page background (#22242a on results, read from the page), so
 *   the page is pure black.
 * - OLED curve: with x = Lr - blackPoint, each surface becomes
 *     Lr' = LIFT * (1 - e^(-x / EPS)) + SLOPE * x
 *   The first term lifts every real surface to at least the first visible step above black
 *   (#050505), so the lowest layers don't vanish into the page. The second keeps the layers
 *   above it evenly spaced, at 30% of their original distance from black. Cards land around
 *   #080808, the search box #0c0c0c, menus and pop-ups #111111.
 * - Borders: border and outline colours, and the variables Google draws them with, use the same
 *   curve with a slope of 0.75 instead of 0.3, so dividers and outlines stay clearly visible
 *   (#3c4043 → #1d1d1d, #444746 → #222222, #4d5156 → #2a2a2a).
 * - A few grays sit just below the page (the footer, some popups). They are reflected around the
 *   black point so they stay a step above black. Colours already near black are left alone.
 * - Shadows: Google's dark theme draws them in dark grays (rgba(23,23,23,.9)) and some in light
 *   grays. On a black page those are lighter than what's behind them, so they read as an outer
 *   glow. Every shadow colour (box-shadow, drop-shadow() filters and shadow variables) becomes
 *   black at the same opacity, so a shadow can only darken. Shadow layers with no blur
 *   (inset 0 0 0 1px, the Images chips' outline) are outlines, so they get the border curve.
 * - Applies only while the page background is dark, so Google's light theme is untouched.
 */
export default {
  name: 'Google Search',
  match: [],
  include: [
    '/^https:\\/\\/www\\.google\\.(com|[a-z]{2}|co\\.[a-z]{2}|com\\.[a-z]{2})\\/(search|webhp)?([?#].*)?$/',
  ],
  exclude: [],
  connect: [],
  grant: [],
  test: (u) =>
    /^www\.google\.(com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})$/.test(u.hostname) &&
    /^\/(search|webhp)?$/.test(u.pathname),
  run() {

    // ---- settings ----
    const MAX_L = 0.46;        // lightest OKLab L that still counts as a surface
    const MAX_C = 0.045;       // most OKLab chroma that still counts as a neutral surface
    const MIN_ALPHA = 0.3;     // fainter colours are shadows and scrims, left alone
    const MIRROR = 0.6;        // grays down to this fraction of the black point are mirrored
    const FLOOR = 5;           // first visible step above black, as an sRGB gray level
    const EPS = 0.01;          // how quickly a surface reaches that step (in Lr units)
    const SLOPE = 0.3;         // spacing kept between the layers above it
    const BORDER_SLOPE = 0.75; // borders and outlines keep more of their contrast
    const PROPS = /^(background|background-color|background-image|border(-(top|right|bottom|left|block|inline)(-(start|end))?)?(-color)?|outline(-color)?|column-rule(-color)?)$/;

    // ---- colour maths (OKLab) ----
    const toLin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    const toSrgb = (l) => { const v = l <= 0.0031308 ? 12.92 * l : 1.055 * l ** (1 / 2.4) - 0.055; return Math.max(0, Math.min(255, Math.round(v * 255))); };
    function oklab(r, g, b) {
      const R = toLin(r), G = toLin(g), B = toLin(b);
      const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
      const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
      const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
      return [
        0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
        1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
        0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
      ];
    }
    const K1 = 0.206, K2 = 0.03, K3 = (1 + K1) / (1 + K2);
    const toe = (L) => 0.5 * (K3 * L - K1 + Math.sqrt((K3 * L - K1) ** 2 + 4 * K2 * K3 * L));
    const toeInv = (Lr) => (Lr * Lr + K1 * Lr) / (K3 * (Lr + K2));
    const LIFT = toe(Math.cbrt(toLin(FLOOR)));            // Lr of the FLOOR gray
    const curve = (x, slope) => (x <= 0 ? 0 : LIFT * (1 - Math.exp(-x / EPS)) + slope * x);

    const COLOR = /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi;
    function parse(v) {
      let m = v.match(/^#([0-9a-f]{3,8})$/i);
      if (m) {
        let h = m[1];
        if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('');
        if (h.length !== 6 && h.length !== 8) return null;
        const n = (i) => parseInt(h.slice(i, i + 2), 16);
        return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
      }
      m = v.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+)(%?))?\s*\)$/i);
      if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : m[5] ? m[4] / 100 : +m[4]];
      return null;
    }

    let blackPoint = null;     // toe lightness of the page background, set once dark is detected
    // colour string → replacement string, or null to leave it alone
    function remap(str, slope) {
      const c = parse(str);
      if (!c || c[3] < MIN_ALPHA) return null;
      const [L, a, b] = oklab(c[0], c[1], c[2]);
      if (L > MAX_L || Math.hypot(a, b) > MAX_C) return null;
      let Lr = toe(L);
      if (Lr < blackPoint) {
        if (Lr < blackPoint * MIRROR) return null;     // already near black
        Lr = 2 * blackPoint - Lr;
      }
      const g = toSrgb(toeInv(curve(Lr - blackPoint, slope)) ** 3);
      return c[3] >= 1 ? 'rgb(' + g + ', ' + g + ', ' + g + ')' : 'rgba(' + g + ', ' + g + ', ' + g + ', ' + c[3] + ')';
    }

    // ---- shadows: same opacity, but black ----
    const SHADOW = /^(box-shadow|text-shadow|filter|-webkit-box-shadow)$/;
    const isShadowValue = (v) => /\d(px|em|rem)\b/.test(v) && /#[0-9a-f]{3,8}\b|rgba?\(/i.test(v) && !/^\s*(#[0-9a-f]{3,8}|rgba?\([^)]*\))\s*$/i.test(v);
    // A layer with no blur (inset 0 0 0 1px ...) is a crisp ring that Google uses as an outline,
    // so it gets the border curve instead.
    function blackShadow(v) {
      let changed = false;
      const out = v.split(/,(?![^(]*\))/).map((layer) => {
        const lengths = layer.replace(COLOR, ' ').match(/-?\d*\.?\d+(px|em|rem)?/g) || [];
        const ring = !(parseFloat(lengths[2]) > 0);
        return layer.replace(COLOR, (s) => {
          const c = parse(s);
          if (!c) return s;
          const next = ring ? remap(s, BORDER_SLOPE)
            : c[0] || c[1] || c[2] ? 'rgba(0, 0, 0, ' + c[3] + ')' : null;
          if (!next) return s;
          changed = true;
          return next;
        });
      }).join(',');
      return changed ? out : null;
    }

    // ---- borders ----
    // Border and outline colours use BORDER_SLOPE. Google also draws borders through variables,
    // so every variable used in a border or outline declaration is mapped as a border too.
    const BORDER = /^(border|outline|column-rule)/;
    const SHORTHANDS = ['background', 'border', 'border-top', 'border-right', 'border-bottom', 'border-left', 'outline'];
    const borderVars = new Set();
    const customs = new Map();       // variable name → [{ style, value }] with the original value
    function collectBorderVars(rules) {
      let found = false;
      for (const r of rules) {
        if (r.cssRules) found = collectBorderVars(r.cssRules) || found;
        if (!r.style || !r.cssText.includes('var(')) continue;
        // cssText, not the longhands: a shorthand built from var() leaves its longhands empty
        for (const decl of r.cssText.matchAll(/(?:^|[{;\s])(?:border|outline|column-rule)[\w-]*\s*:([^;}]*)/g)) {
          for (const m of decl[1].matchAll(/var\((--[\w-]+)/g)) {
            if (borderVars.has(m[1])) continue;
            borderVars.add(m[1]);
            found = true;
            // already rewritten as a surface: redo it from the original value
            for (const d of customs.get(m[1]) || []) {
              const next = remap(d.value, BORDER_SLOPE);
              if (next) d.style.setProperty(m[1], next, d.style.getPropertyPriority(m[1]));
            }
          }
        }
      }
      return found;
    }

    // ---- rewriting Google's rules in place ----
    const done = new WeakSet();
    function fixStyle(style) {
      for (let i = 0; i < style.length; i++) {
        const p = style[i];
        const custom = p.startsWith('--');
        const v = style.getPropertyValue(p).trim();
        let next;
        if (SHADOW.test(p) || (custom && isShadowValue(v))) {
          if (p !== 'filter' || v.includes('drop-shadow')) next = blackShadow(v);
          if (next) style.setProperty(p, next, style.getPropertyPriority(p));
          continue;
        }
        if (!custom && !PROPS.test(p)) continue;
        if (custom) {                                 // only variables that hold one colour
          next = remap(v, borderVars.has(p) ? BORDER_SLOPE : SLOPE);
          if (next) { if (!customs.has(p)) customs.set(p, []); customs.get(p).push({ style, value: v }); }
        } else {
          next = remapAll(v, BORDER.test(p) ? BORDER_SLOPE : SLOPE);
        }
        if (next) style.setProperty(p, next, style.getPropertyPriority(p));
      }
      // A shorthand built from var() leaves its longhands empty, so its literal colours (a
      // gradient stop, a var() fallback) are only reachable through the shorthand itself.
      for (const p of SHORTHANDS) {
        const v = style.getPropertyValue(p);
        if (!v.includes('var(')) continue;
        const next = remapAll(v, BORDER.test(p) ? BORDER_SLOPE : SLOPE);
        if (next) style.setProperty(p, next, style.getPropertyPriority(p));
      }
    }
    // every literal colour in a value (gradient stops, var() fallbacks), or null if none changed
    function remapAll(v, slope) {
      let changed = false;
      const out = v.replace(COLOR, (s) => { const r = remap(s, slope); if (r) { changed = true; return r; } return s; });
      return changed ? out : null;
    }
    function walk(rules, inLight) {
      for (const r of rules) {
        if (done.has(r)) continue;
        const light = inLight || (r.conditionText && /prefers-color-scheme:\s*light/.test(r.conditionText));
        if (r.cssRules) walk(r.cssRules, light);
        if (r.style && !light) { fixStyle(r.style); done.add(r); }
      }
    }
    function scanSheet(sheet) {
      let rules;
      try { rules = sheet.cssRules; } catch (e) { return; } // cross-origin sheet
      if (rules) { collectBorderVars(rules); walk(rules, false); }
    }

    // ---- dark detection: the page's own background ----
    function detect() {
      if (blackPoint !== null) return true;
      for (const el of [document.body, document.documentElement]) {
        if (!el) continue;
        const c = parse(getComputedStyle(el).backgroundColor.replace(/\s+/g, ' '));
        if (!c || c[3] < 1) continue;
        const [L, a, b] = oklab(c[0], c[1], c[2]);
        if (L > MAX_L || Math.hypot(a, b) > MAX_C) return false; // light theme
        blackPoint = toe(L);
        document.documentElement.dataset.tastefulOled = '';
        return true;
      }
      return false;
    }

    function scanAll() {
      if (!detect()) return;
      // Border variables first, so a variable defined before the rule that uses it is mapped right.
      for (const sheet of document.styleSheets) { try { collectBorderVars(sheet.cssRules); } catch (e) {} }
      for (const sheet of document.styleSheets) scanSheet(sheet);
      for (const el of document.querySelectorAll('[style]')) fixStyle(el.style);
    }

    // New <style> elements are handled as soon as they are parsed, before the first paint.
    new MutationObserver((muts) => {
      if (!detect()) return void schedule();
      for (const m of muts) {
        for (const n of m.addedNodes) {
          if (n.nodeName === 'STYLE' && n.sheet) scanSheet(n.sheet);
          else if (n.nodeName === 'LINK') n.addEventListener('load', schedule, { once: true });
          else if (n.nodeType === 1 && (n.hasAttribute('style') || n.firstElementChild)) schedule();
        }
      }
    }).observe(document.documentElement, { childList: true, subtree: true });

    let timer = 0;
    function schedule() { clearTimeout(timer); timer = setTimeout(scanAll, 50); }
    document.addEventListener('DOMContentLoaded', scanAll);
    window.addEventListener('load', scanAll);
    // Google inserts rules into existing sheets for late content (AI Overview, more results).
    [1000, 3000, 8000].forEach((ms) => setTimeout(scanAll, ms));
    scanAll();
  },
};
