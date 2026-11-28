/*
 * How it works
 * - Source: AniList's dark theme (the ".site-theme-dark" block in /css/main.*.css) plus the
 *   few surfaces hard-coded outside the variables (nav, quick search, footer, landing hero,
 *   list-editor banner tint). Text, links and accent colours are never touched.
 * - Monotone: each surface becomes an achromatic gray with the same OKLab lightness.
 * - Black point: Lr = OKLab lightness with Ottosson's toe (perceptually even near black).
 *   Everything at or below the black point is pure black (pixels off on OLED).
 * - OLED curve: with x = Lr - blackPoint, each surface becomes
 *     Lr' = LIFT * (1 - e^(-x / EPS)) + SLOPE * x
 *   The first term lifts every real surface to at least the first visible step above black
 *   (#050505), and the second keeps the layers above it spaced at 60% of their distance from
 *   the page, which keeps the page-to-card step of the earlier theme (cards #0b0b0b).
 * - The black point sits on the page background (11,22,34, --color-background): the page is
 *   pure black, and cards, the nav, menus and inputs stay a step above it. The near-identical
 *   tones (foreground-grey/blue, the footer, quick search, landing hero) go black with it.
 * - The sunken wells below the page (6,12,19: progress bars, activity history squares and
 *   dialog inputs) are reflected around the black point first, so they stay a step above
 *   black instead of disappearing into it. Shadows below the page simply go black.
 * - Only active while AniList's Dark theme (or System theme in dark mode) is on.
 */
export default {
  name: 'AniList',
  match: [
    'https://anilist.co/*',
  ],
  include: [],
  exclude: [],
  connect: [],
  grant: [],
  test: (u) => u.hostname === 'anilist.co',
  run() {

    // ---- original AniList dark-theme surface values (r,g,b) ----
    const VARS = {
      '--color-background':           [11, 22, 34],
      '--color-foreground':           [21, 31, 46],
      '--color-foreground-grey':      [15, 22, 31],
      '--color-foreground-grey-dark': [6, 12, 19],
      '--color-foreground-blue':      [15, 22, 31],
      '--color-foreground-blue-dark': [6, 12, 19],
      '--color-background-100':       [21, 31, 46],
      '--color-background-200':       [11, 22, 34],
      '--color-background-300':       [30, 42, 56],
      '--color-gray-100':             [21, 31, 46],
      '--color-gray-200':             [11, 22, 34],
      '--color-gray-300':             [30, 42, 56],
      '--color-background-blue-dark': [31, 35, 45],   // inherited from :root
      '--color-overlay':              [31, 38, 49],   // inherited from :root
      '--color-shadow':               [49, 54, 68],
      '--color-shadow-dark':          [6, 13, 34],
      '--color-shadow-blue':          [0, 5, 15],
    };
    // Hard-coded surfaces: [selector, property, rgb, alpha]
    const HARDCODED = [
      ['.site-theme-dark .nav-unscoped, .site-theme-dark .nav-unscoped.transparent:hover', 'background', [21, 34, 50], 1],
      ['.site-theme-dark .nav-unscoped.transparent',        'background', [35, 38, 67], 0.5],
      ['.site-theme-dark .quick-search',                    'background', [18, 22, 28], 0.9],
      ['.site-theme-dark #app > .wrap > .footer',           'background', [17, 22, 29], 1],
      ['.site-theme-dark .page-content > .wrap > .landing', 'background', [10, 22, 37], 1],
      ['.site-theme-dark .list-editor-wrap .header:after',  'background', [31, 40, 53], 0.65],
    ];

    // ---- settings ----
    const BLACK_POINT = 0.0958;   // Lr of 11,22,34 (--color-background), the page background
    const FLOOR = 5;              // first visible step above black, as an sRGB gray level
    const EPS = 0.01;             // how quickly a surface reaches that step (in Lr units)
    const SLOPE = 0.6;            // spacing kept between the layers above it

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
    const LIFT = toe(Math.cbrt(toLin(FLOOR)));            // Lr of the FLOOR gray
    const curve = (x) => (x <= 0 ? 0 : LIFT * (1 - Math.exp(-x / EPS)) + SLOPE * x);
    // Wells drawn below the page, mirrored around the black point so they stay visible
    const MIRROR = new Set(['--color-foreground-grey-dark', '--color-foreground-blue-dark']);
    // surface colour [r,g,b] → monotone gray value (0..255) at black point bp
    const surfaceGray = (rgb, bp, mirror) => {
      let Lr = toe(oklab(rgb[0], rgb[1], rgb[2]).L);
      if (mirror && Lr < bp) Lr = 2 * bp - Lr;
      return grayFromL(toeInv(curve(Lr - bp)));
    };

    const buildCss = () => {
      const bp = BLACK_POINT;
      const tri = (rgb, mirror) => { const g = surfaceGray(rgb, bp, mirror); return g + ',' + g + ',' + g; };
      let css = '.site-theme-dark {';
      for (const k in VARS) css += '\n    ' + k + ': ' + tri(VARS[k], MIRROR.has(k)) + ' !important;';
      css += '\n  }';
      for (const [sel, prop, rgb, a] of HARDCODED) css += '\n  ' + sel + ' { ' + prop + ': rgba(' + tri(rgb) + ',' + a + ') !important; }';
      return css;
    };

    // ---- inject ----
    const style = document.createElement('style');
    style.id = 'anilist-oled-monotone';
    const mount = () => {
      const parent = document.head || document.documentElement;
      if (style.parentNode !== parent || parent.lastElementChild !== style) parent.appendChild(style);
    };
    style.textContent = buildCss();
    mount();
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  },
};
