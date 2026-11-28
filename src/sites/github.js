/*
 * How it works
 * - Source: GitHub's "Dark default" tokens (dark-534def0b30583f22.css). Only tokens that
 *   contain a blue-gray neutral are listed below; accent colours are never touched.
 * - Monotone: each neutral becomes an achromatic gray with the same OKLab lightness.
 * - Surfaces (background tokens) then get a perceptual black point:
 *     Lr  = OKLab lightness with Ottosson's toe (the "Lr" used by OKHSL/OKHSV),
 *           which is perceptually even near black (like CIE L*).
 *     x   = Lr - blackPoint
 *     Lr' = softKnee(x) / softKnee(1 - blackPoint)     (white stays white)
 *   softKnee is exactly 0 below the black point (true OLED black, pixels off) and
 *   rolls in with a quadratic shoulder, so surfaces fade to black smoothly instead
 *   of clipping in visible steps.
 * - The black point sits on the darkest GitHub surface (#010409): only it is pure black.
 * - Borders (border tokens and the 1px ring in floating shadows) are dimmed by scaling their
 *   OKLab lightness by BORDER_DIM, so they separate surfaces without glowing against black.
 */
export default {
  name: 'GitHub',
  match: [
    'https://github.com/*',
    'https://gist.github.com/*',
    'https://*.github.com/*',
  ],
  include: [],
  exclude: [],
  connect: [],
  grant: [],
  test: (u) => u.hostname === 'github.com' || u.hostname.endsWith('.github.com'),
  run() {

    // ---- original GitHub dark-default values (only tokens containing neutrals) ----
    const ORIGINAL = {
      "--ansi-black": "#2f3742",
      "--ansi-blackBright": "#656c76",
      "--ansi-gray": "#656c76",
      "--ansi-white": "#f0f6fc",
      "--avatar-shadow": "0 0 0 2px #0d1117",
      "--avatarStack-fade-bgColor-default": "#3d444d",
      "--avatarStack-fade-bgColor-muted": "#2a313c",
      "--bgColor-default": "#0d1117",
      "--bgColor-disabled": "#212830",
      "--bgColor-emphasis": "#3d444d",
      "--bgColor-muted": "#151b23",
      "--bgColor-neutral-emphasis": "#656c76",
      "--bgColor-neutral-muted": "#656c7633",
      "--borderColor-default": "#3d444d",
      "--borderColor-disabled": "#656c761a",
      "--borderColor-emphasis": "#656c76",
      "--button-inactive-bgColor": "#262c36",
      "--button-inactive-fgColor": "#9198a1",
      "--button-outline-bgColor-rest": "#f0f6fc",
      "--buttonCounter-default-bgColor-rest": "#2f3742",
      "--buttonKeybindingHint-danger-bgColor-active": "#01040966",
      "--buttonKeybindingHint-danger-bgColor-hover": "#01040933",
      "--buttonKeybindingHint-danger-borderColor-hover": "#0104091a",
      "--buttonKeybindingHint-default-bgColor-rest": "#2a313c",
      "--buttonKeybindingHint-inactive-bgColor": "#2a313c",
      "--codeMirror-syntax-fgColor-comment": "#656c76",
      "--contribution-default-bgColor-0": "#151b23",
      "--contribution-default-borderColor-0": "#0104090d",
      "--control-bgColor-active": "#2a313c",
      "--control-bgColor-hover": "#262c36",
      "--control-bgColor-rest": "#212830",
      "--control-borderColor-selected": "#f0f6fc",
      "--control-transparent-bgColor-active": "#656c7640",
      "--control-transparent-bgColor-hover": "#656c7633",
      "--control-transparent-bgColor-selected": "#656c7633",
      "--controlKnob-bgColor-rest": "#262c36",
      "--controlTrack-bgColor-active": "#2f3742",
      "--controlTrack-bgColor-hover": "#2a313c",
      "--data-gray-color-emphasis": "#576270",
      "--data-gray-color-muted": "#1c1c1c",
      "--display-gray-bgColor-emphasis": "#576270",
      "--display-gray-bgColor-muted": "#1c1c1c",
      "--display-gray-borderColor-muted": "#2a2b2d",
      "--display-gray-fgColor": "#92a1b5",
      "--display-gray-scale-0": "#1c1c1c",
      "--display-gray-scale-1": "#2a2b2d",
      "--display-gray-scale-2": "#393d41",
      "--display-gray-scale-3": "#474e57",
      "--display-gray-scale-4": "#576270",
      "--display-gray-scale-6": "#92a1b5",
      "--display-gray-scale-7": "#9babbf",
      "--display-gray-scale-8": "#b3c0d1",
      "--display-gray-scale-9": "#c4cfde",
      "--fgColor-default": "#f0f6fc",
      "--fgColor-disabled": "#656c76",
      "--fgColor-muted": "#9198a1",
      "--fgColor-neutral": "#9198a1",
      "--header-bgColor": "#151b23f2",
      "--header-borderColor-divider": "#656c76",
      "--header-fgColor-logo": "#f0f6fc",
      "--headerSearch-bgColor": "#0d1117",
      "--headerSearch-borderColor": "#2a313c",
      "--label-gray-bgColor-active": "#393d41",
      "--label-gray-bgColor-hover": "#2a2b2d",
      "--label-gray-bgColor-rest": "#1c1c1c",
      "--label-gray-fgColor-active": "#b3c0d1",
      "--label-gray-fgColor-hover": "#9babbf",
      "--label-gray-fgColor-rest": "#92a1b5",
      "--menu-bgColor-active": "#151b23",
      "--overlay-backdrop-bgColor": "#21283066",
      "--prettylights-syntax-bracketHighlighterAngle": "#9198a1",
      "--prettylights-syntax-carriageReturn-text": "#f0f6fc",
      "--prettylights-syntax-comment": "#9198a1",
      "--prettylights-syntax-markup-bold": "#f0f6fc",
      "--prettylights-syntax-markup-ignored-text": "#f0f6fc",
      "--prettylights-syntax-markup-italic": "#f0f6fc",
      "--prettylights-syntax-storageModifierImport": "#f0f6fc",
      "--prettylights-syntax-sublimeLinterGutterMark": "#3d444d",
      "--sideNav-bgColor-selected": "#212830",
      "--skeletonLoader-bgColor": "#656c7633",
      "--timelineBadge-bgColor": "#212830",
      "--bgColor-black": "#010409",
      "--bgColor-inset": "#010409",
      "--borderColor-muted": "#3d444db3",
      "--control-checked-fgColor-disabled": "#010409",
      "--controlTrack-bgColor-rest": "#010409",
      "--fgColor-black": "#010409",
      "--fgColor-onInverse": "#010409",
      "--overlay-bgColor": "#010409",
      "--shadow-inset": "inset 0 1px 0 0 #0104093d",
      "--shadow-resting-medium": "0 1px 1px 0 #01040966, 0 3px 6px 0 #010409cc",
      "--shadow-resting-small": "0 1px 1px 0 #01040999, 0 1px 3px 0 #01040999",
      "--shadow-resting-xsmall": "0 1px 1px 0 #010409cc",
      "--shadow-floating-large": "0 0 0 1px #3d444d, 0 24px 48px 0 #010409",
      "--shadow-floating-medium": "0 0 0 1px #3d444d, 0 8px 16px -4px #01040966, 0 4px 32px -4px #01040966, 0 24px 48px -12px #01040966, 0 48px 96px -24px #01040966",
      "--shadow-floating-small": "0 0 0 1px #3d444d, 0 6px 12px -3px #01040966, 0 6px 18px 0 #01040966",
      "--shadow-floating-xlarge": "0 0 0 1px #3d444d, 0 32px 64px 0 #010409"
    };

    // ---- settings ----
    const BLACK_POINT = 0.031;   // Lr of #010409, the darkest GitHub surface
    const KNEE = 0.02;           // shoulder width of the soft clip (in Lr units)
    const BORDER_DIM = 0.7;      // OKLab lightness factor for borders (#3d444d → about #262626)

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
    const knee = (x) => (x <= 0 ? 0 : x < KNEE ? (x * x) / (2 * KNEE) : x - KNEE / 2);

    const parseHex = (h) => {
      h = h.slice(1);
      if (h.length <= 4) h = [...h].map((c) => c + c).join('');
      return [0, 2, 4, 6].map((i) => (h.length > i ? parseInt(h.slice(i, i + 2), 16) : 255));
    };
    const hx = (n) => n.toString(16).padStart(2, '0');
    const HEX = /#[0-9a-f]{8}\b|#[0-9a-f]{6}\b|#[0-9a-f]{4}\b|#[0-9a-f]{3}\b/gi;
    const isSurface = (k) => /(bgColor|-bg\b|background|canvas|overlay-bgColor|backdrop)/i.test(k) && !/(fgColor|borderColor|iconColor)/i.test(k);
    const isBorder = (k) => (/borderColor/i.test(k) && !/selected/i.test(k)) || /^--shadow-floating-/.test(k);
    const isNeutral = (o) => o.C < 0.004 || (o.C < 0.035 && o.h > 215 && o.h < 275);

    function mapColor(hex, surface, border, bp) {
      const c = parseHex(hex);
      if (c[3] === 0) return hex;
      const o = oklab(c[0], c[1], c[2]);
      if (!isNeutral(o)) return hex;
      let L = o.L;
      if (grayFromL(L) >= 250 && o.C < 0.004) return hex; // keep pure whites
      if (surface) {
        const Lr = toe(L);
        L = toeInv(knee(Lr - bp) / knee(1 - bp));
      }
      if (border) L *= BORDER_DIM;
      const g = grayFromL(L);
      return '#' + hx(g).repeat(3) + (c[3] < 255 ? hx(c[3]) : '');
    }

    function buildVars() {
      const bp = BLACK_POINT;
      let out = '';
      for (const k in ORIGINAL) {
        const surf = isSurface(k), border = isBorder(k);
        out += `\n    ${k}: ${ORIGINAL[k].replace(HEX, (h) => mapColor(h, surf, border, bp))} !important;`;
      }
      return out;
    }
    const buildCss = () => {
      const v = buildVars();
      return `
    [data-color-mode=dark][data-dark-theme=dark],
    [data-color-mode=auto][data-light-theme=dark] {${v}
    }
    @media (prefers-color-scheme: dark) {
      [data-color-mode][data-color-mode=auto][data-dark-theme=dark] {${v}
      }
    }`;
    };

    // ---- inject ----
    const style = document.createElement('style');
    style.id = 'gh-oled-monotone';
    const mount = () => {
      const parent = document.head || document.documentElement;
      if (style.parentNode !== parent || parent.lastElementChild !== style) parent.appendChild(style);
    };
    style.textContent = buildCss();
    mount();
    document.addEventListener('DOMContentLoaded', mount, { once: true });
    document.addEventListener('turbo:load', mount);
  },
};
