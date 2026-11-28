/*
 * How it works
 * - Source: Reddit's dark tokens (the ".theme-dark.theme-beta" block in
 *   redditstatic.com/shreddit/styles-css-*.css). Only tokens containing a blue-gray
 *   neutral are listed; accents (upvote orange, downvote purple, links, danger…) are never touched.
 * - Monotone: each neutral becomes an achromatic gray with the same OKLab lightness.
 * - Surfaces (background/canvas/tone tokens darker than mid-gray) then get a black point:
 *     Lr  = OKLab lightness with Ottosson's toe (perceptually even near black)
 *     x   = max(0, Lr - blackPoint) / (1 - blackPoint)      (white stays white)
 *     Lr' = x ^ depth
 *   The black point sits exactly on Reddit's page background (#0E1113), so the
 *   page is pure black (OLED pixels off). depth < 1 lifts the layers just above black so
 *   cards, hover and selected states stay visibly separate instead of being crushed:
 *     page #0E1113 → #000 · cards #181C1F → #0d0d0d · raised #21272A → #1b1b1b · selected #2A3236 → #282828
 * - The depth exponent is fixed at 0.901.
 * - Only active while Reddit's dark theme (or system theme in dark mode) is on.
 */
export default {
  name: 'Reddit',
  match: [
    'https://www.reddit.com/*',
    'https://reddit.com/*',
    'https://*.reddit.com/*',
  ],
  include: [],
  exclude: [
    'https://old.reddit.com/*',
  ],
  connect: [],
  grant: [],
  test: (u) => (u.hostname === 'reddit.com' || u.hostname.endsWith('.reddit.com')) && u.hostname !== 'old.reddit.com',
  run() {

    // ---- original Reddit dark-theme values (only tokens containing neutrals) ----
    const ORIGINAL = {
      "--color-avatar-gradient": "linear-gradient(0deg, #48545Bff, #181C1Fff 75%)",
      "--color-global-offline": "#667780",
      "--color-inverted-neutral-background-hover": "#F6F8F9",
      "--color-inverted-neutral-content": "#333D42",
      "--color-inverted-neutral-content-strong": "#181C1F",
      "--color-inverted-secondary-background": "#E5EBEE",
      "--color-inverted-secondary-background-hover": "#DBE4E9",
      "--color-inverted-secondary-background-selected": "#C9D7DE",
      "--color-inverted-secondary-plain": "#181C1F",
      "--color-media-onBackground-weak": "#E5EBEE",
      "--color-neutral-background": "#0E1113",
      "--color-neutral-background-canvas": "#181C1F",
      "--color-neutral-background-container": "#181C1F",
      "--color-neutral-background-container-hover": "#21272A",
      "--color-neutral-background-container-strong": "#21272A",
      "--color-neutral-background-container-strong-hover": "#2A3236",
      "--color-neutral-background-gilded": "#181C1F",
      "--color-neutral-background-gilded-hover": "#21272A",
      "--color-neutral-background-highlighted": "#181C1F",
      "--color-neutral-background-highlighted-strong": "#2A3236",
      "--color-neutral-background-hover": "#181C1F",
      "--color-neutral-background-medium": "#131313",
      "--color-neutral-background-pinned": "#0E1113",
      "--color-neutral-background-selected": "#2A3236",
      "--color-neutral-background-strong": "#181C1F",
      "--color-neutral-background-strong-hover": "#21272A",
      "--color-neutral-background-weak-hover": "#0E1113",
      "--color-neutral-border-divider": "#2A3236",
      "--color-neutral-border-strong": "#F6F8F9",
      "--color-neutral-content": "#B7CAD4",
      "--color-neutral-content-disabled": "#303030",
      "--color-neutral-content-strong": "#EEF1F3",
      "--color-neutral-content-weak": "#8BA2AD",
      "--color-offline": "#767676",
      "--color-opacity-50": "#F2F2F280",
      "--color-primary-background": "#EEF1F3",
      "--color-primary-border-hover": "#F6F8F9",
      "--color-primary-plain-selected": "#DBE4E9",
      "--color-primary-switchBackground": "#3D494E",
      "--color-primary-switchBackground-hover": "#48545B",
      "--color-primary-switchBackground-selected": "#97AFBC",
      "--color-primary-switchBackground-selected-hover": "#8BA2AD",
      "--color-primarynext-background": "#EEF1F3",
      "--color-primarynext-border-hover": "#F6F8F9",
      "--color-primarynext-plain-selected": "#DBE4E9",
      "--color-secondary": "#DBE4E9",
      "--color-secondary-background": "#2A3236",
      "--color-secondary-background-hover": "#333D42",
      "--color-secondary-background-selected": "#3D494E",
      "--color-secondary-plain": "#DBE4E9",
      "--color-secondary-plain-weak": "#8BA2AD",
      "--color-secondary-weak": "#748791",
      "--color-tags-app-background": "#2A3236",
      "--color-tags-app-content": "#B7CAD4",
      "--color-tags-app-content-weaker": "#B7CAD4",
      "--color-tags-neutral-background": "#2A3236",
      "--color-tags-neutral-content": "#B7CAD4",
      "--color-tags-neutral-content-weaker": "#B7CAD4",
      "--color-tags-verified-background": "#2A3236",
      "--color-tags-verified-content": "#B7CAD4",
      "--color-tags-verified-content-weaker": "#B7CAD4",
      "--color-tone-1": "#F2F2F2",
      "--color-tone-2": "#ACACAC",
      "--color-tone-3": "#434343",
      "--color-tone-4": "#303030",
      "--color-tone-5": "#1E1E1E",
      "--color-tone-6": "#131313",
      "--color-tone-7": "#080808",
      "--color-transparent-background-hover": "#6677801a",
      "--color-ui-canvas": "#080808"
    };

    // ---- settings ----
    const BLACK_POINT = 0.0779;   // Lr of #0E1113 (--color-neutral-background)
    const DEPTH = 0.901;          // exponent that keeps cards, hover and selected layers apart

    // ---- colour maths (OKLab) ----
    const toLin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    const toSrgb = (l) => { const v = l <= 0.0031308 ? 12.92 * l : 1.055 * l ** (1 / 2.4) - 0.055; return Math.max(0, Math.min(255, Math.round(v * 255))); };
    function oklab(r, g, b) {
      const R = toLin(r), G = toLin(g), B = toLin(b);
      const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
      const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
      const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
      const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
      const a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
      const bb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
      return { L, C: Math.hypot(a, bb), h: ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360 };
    }
    const K1 = 0.206, K2 = 0.03, K3 = (1 + K1) / (1 + K2);
    const toe = (L) => 0.5 * (K3 * L - K1 + Math.sqrt((K3 * L - K1) ** 2 + 4 * K2 * K3 * L));
    const toeInv = (Lr) => (Lr * Lr + K1 * Lr) / (K3 * (Lr + K2));
    const grayFromL = (L) => toSrgb(Math.max(0, L) ** 3); // achromatic OKLab → sRGB

    const parseHex = (h) => {
      h = h.slice(1);
      if (h.length <= 4) h = [...h].map((c) => c + c).join('');
      return [0, 2, 4, 6].map((i) => (h.length > i ? parseInt(h.slice(i, i + 2), 16) : 255));
    };
    const hx = (n) => n.toString(16).padStart(2, '0');
    const HEX = /#[0-9a-f]{8}\b|#[0-9a-f]{6}\b|#[0-9a-f]{4}\b|#[0-9a-f]{3}\b/gi;
    const isSurface = (k) => /(background|canvas|tone-[5-7]$)/i.test(k) && !/onBackground|switchBackground|inverted/i.test(k);
    const isNeutral = (o) => o.C < 0.004 || (o.C < 0.035 && o.h > 180 && o.h < 290);

    function mapColor(hex, surface, bp, g) {
      const c = parseHex(hex);
      if (c[3] === 0) return hex;
      const o = oklab(c[0], c[1], c[2]);
      if (!isNeutral(o)) return hex;
      let L = o.L;
      if (grayFromL(L) >= 250 && o.C < 0.004) return hex; // keep pure whites
      const Lr = toe(L);
      if (surface && Lr < 0.5) {
        const x = Math.max(0, (Lr - bp) / (1 - bp));
        L = toeInv(x ** g);
      }
      const v = grayFromL(L);
      return '#' + hx(v).repeat(3) + (c[3] < 255 ? hx(c[3]) : '');
    }

    function buildVars() {
      const bp = BLACK_POINT, g = DEPTH;
      let out = '';
      for (const k in ORIGINAL) {
        const surf = isSurface(k);
        out += `\n    ${k}: ${ORIGINAL[k].replace(HEX, (h) => mapColor(h, surf, bp, g))} !important;`;
      }
      return out;
    }
    const buildCss = () => {
      const v = buildVars();
      return `
    .theme-dark .theme-beta, .theme-dark .theme-rpl, .theme-dark.theme-beta, .theme-dark.theme-rpl {${v}
    }
    @media (prefers-color-scheme: dark) {
      :root:not(.theme-light) .theme-beta, :root:not(.theme-light) .theme-rpl,
      :root:not(.theme-light).theme-beta, :root:not(.theme-light).theme-rpl {${v}
      }
    }`;
    };

    // ---- inject ----
    const style = document.createElement('style');
    style.id = 'reddit-oled-monotone';
    const mount = () => {
      const parent = document.head || document.documentElement;
      if (style.parentNode !== parent || parent.lastElementChild !== style) parent.appendChild(style);
    };
    style.textContent = buildCss();
    mount();
    document.addEventListener('DOMContentLoaded', mount, { once: true });
    window.addEventListener('load', mount, { once: true });
  },
};
