/*
 * How it works
 * - Source: Claude's dark theme. Surfaces come from three layers of variables:
 *   the CDS design system (--cds-surface-*, --cds-page-bg and the --cds-gray-* ramp, plus its
 *   HSL twins --cds-hsl-gray-* and --_gray-*), the older --bg-000..500 HSL triplets, and the
 *   app frame's --df-z* tones. Only the dark surface values are listed below. Text, links,
 *   accents, the brand clay, status colours and the translucent white borders are never touched.
 * - Monotone: each surface becomes an achromatic gray with the same OKLab lightness. Claude's
 *   dark surfaces are already neutral apart from a few warm leftovers (--clint-surface-warm).
 * - Black point: Lr = OKLab lightness with Ottosson's toe (perceptually even near black);
 *     Lr' = softKnee(Lr - blackPoint) / softKnee(1 - blackPoint)
 *   so everything at the black point is pure black (pixels off on OLED) and the surfaces above
 *   it keep their relative steps.
 * - The black point sits on the page background (#191919), the main chat canvas: the page is
 *   pure black, and the sidebar, cards, the composer and menus stay a step above it.
 * - A few grays sit below the page (#0b0b0b, used for selected pills and sunken wells). They
 *   are reflected around the black point first, so they stay a step above black instead of
 *   disappearing into it.
 * - Applies while Claude is in dark mode, or in system mode with a dark system theme.
 */
export default {
  name: 'Claude',
  match: [
    'https://claude.ai/*',
  ],
  include: [],
  exclude: [],
  connect: [],
  grant: [],
  test: (u) => u.hostname === 'claude.ai',
  run() {

    // ---- original Claude dark-theme surface values (r,g,b) ----
    // Variables written as hex colours.
    const HEX = {
      '--cds-page-bg':         [25, 25, 25],   // #191919
      '--cds-surface-0':       [11, 11, 11],   // #0b0b0b
      '--cds-surface-1':       [25, 25, 25],   // #191919
      '--cds-surface-2':       [31, 31, 31],   // #1f1f1f
      '--cds-surface-3':       [31, 31, 31],
      '--cds-surface-panel':   [31, 31, 31],
      '--cds-surface-sidebar': [31, 31, 31],
      '--cds-surface-popover': [48, 48, 48],   // #303030
      '--clint-surface-warm':  [48, 48, 46],   // #30302e
      '--cds-gray-650':        [68, 68, 68],
      '--cds-gray-700':        [56, 56, 56],
      '--cds-gray-750':        [44, 44, 44],
      '--cds-gray-800':        [32, 32, 32],
      '--cds-gray-810':        [30, 30, 30],
      '--cds-gray-820':        [28, 28, 28],
      '--cds-gray-830':        [26, 26, 26],
      '--cds-gray-840':        [24, 24, 24],
      '--cds-gray-850':        [21, 21, 21],
      '--cds-gray-860':        [19, 19, 19],
      '--cds-gray-870':        [17, 17, 17],
      '--cds-gray-880':        [15, 15, 15],
      '--cds-gray-890':        [13, 13, 13],
      '--cds-gray-900':        [11, 11, 11],
    };
    // Variables written as "H S% L%" triplets, read as hsl(var(--x)).
    const HSL = {
      '--bg-000':  [32, 32, 32],   // 0 0% 12.5%
      '--bg-100':  [21, 21, 21],
      '--bg-200':  [17, 17, 17],
      '--bg-300':  [13, 13, 13],
      '--bg-400':  [11, 11, 11],
      '--bg-500':  [11, 11, 11],
      '--df-z0':   [10, 10, 10],   // 0 0% 3.9%
      '--df-z1':   [26, 26, 26],   // 0 0% 10.2%, the frame's main pane
      '--df-z2':   [38, 38, 38],   // 0 0% 14.9%
      '--df-z4':   [61, 61, 61],   // 0 0% 23.9%
    };
    for (const n of [650, 700, 750, 800, 810, 830, 840, 850, 860, 870, 890, 900]) {
      HSL['--cds-hsl-gray-' + n] = HEX['--cds-gray-' + n];
      HSL['--_gray-' + n] = HEX['--cds-gray-' + n];
    }

    // ---- settings ----
    const PAGE = [25, 25, 25];    // the page background, where the black point sits
    const KNEE = 0.02;            // shoulder width of the soft clip (in Lr units)

    // ---- colour maths (OKLab) ----
    const toLin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    const toSrgb = (l) => { const v = l <= 0.0031308 ? 12.92 * l : 1.055 * l ** (1 / 2.4) - 0.055; return Math.max(0, Math.min(255, Math.round(v * 255))); };
    function oklabL(r, g, b) {
      const R = toLin(r), G = toLin(g), B = toLin(b);
      const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
      const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
      const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
      return 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
    }
    const K1 = 0.206, K2 = 0.03, K3 = (1 + K1) / (1 + K2);
    const toe = (L) => 0.5 * (K3 * L - K1 + Math.sqrt((K3 * L - K1) ** 2 + 4 * K2 * K3 * L));
    const toeInv = (Lr) => (Lr * Lr + K1 * Lr) / (K3 * (Lr + K2));
    const grayFromL = (L) => toSrgb(Math.max(0, L) ** 3); // achromatic OKLab → sRGB
    const knee = (x) => (x <= 0 ? 0 : x < KNEE ? (x * x) / (2 * KNEE) : x - KNEE / 2);
    const BLACK_POINT = toe(oklabL(...PAGE));
    // surface colour [r,g,b] → monotone gray value (0..255)
    const surfaceGray = (rgb) => {
      let Lr = toe(oklabL(rgb[0], rgb[1], rgb[2]));
      if (Lr < BLACK_POINT) Lr = 2 * BLACK_POINT - Lr;   // mirror the grays below the page
      return grayFromL(toeInv(knee(Lr - BLACK_POINT) / knee(1 - BLACK_POINT)));
    };

    const buildCss = () => {
      const hex = (g) => '#' + g.toString(16).padStart(2, '0').repeat(3);
      let decls = '';
      for (const k in HEX) decls += '\n    ' + k + ': ' + hex(surfaceGray(HEX[k])) + ' !important;';
      for (const k in HSL) decls += '\n    ' + k + ': 0 0% ' + Math.round((surfaceGray(HSL[k]) / 255) * 10000) / 100 + '% !important;';
      // The variables are set again on every .cds-root, so each one needs the override too.
      // Islands that Claude forces to light mode are left alone.
      const scope = (root) => [root, ...['.cds-root', '.cds-dark-scope', '.dframe-root']
        .map((s) => root + ' ' + s + ':not([data-mode="light"], [data-mode="light"] *)')].join(',\n  ');
      const block = (root) => scope(root) + ' {' + decls + '\n  }';
      return block('html[data-mode="dark"]') +
        '\n  @media (prefers-color-scheme: dark) {\n  ' + block('html[data-mode="system"]') + '\n  }';
    };

    // ---- inject ----
    const style = document.createElement('style');
    style.id = 'tasteful-oled-claude';
    const mount = () => {
      const parent = document.head || document.documentElement;
      if (style.parentNode !== parent || parent.lastElementChild !== style) parent.appendChild(style);
    };
    style.textContent = buildCss();
    mount();
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  },
};
