/*
 * How it works
 * - Source: SeaDex's dark theme, the shadcn-svelte zinc palette in the ".dark" block of
 *   /_app/immutable/assets/0.*.css. Its colour variables are HSL triplets ("240 10% 3.9%").
 *   Only surface variables (background, card, popover, muted, secondary, accent, border,
 *   input) and the few dark surfaces hard-coded as Tailwind classes are listed below.
 *   Text, links, primary buttons, the focus ring and the red destructive colour are never touched.
 * - Monotone: each surface becomes an achromatic gray with the same OKLab lightness.
 * - Black point: Lr = OKLab lightness with Ottosson's toe (perceptually even near black);
 *     Lr' = softKnee(Lr - blackPoint) / softKnee(1 - blackPoint)
 *   so everything at or below the black point is pure black (pixels off on OLED) and the
 *   surfaces above it keep their relative steps.
 * - The black point sits on the page background (9,9,11), the darkest SeaDex surface:
 *   the page, cards and menus are pure black, and muted rows, hovers and borders stay a step above.
 * - Only active while SeaDex's dark theme is on (the "dark" class on <html>).
 */
export default {
  name: 'SeaDex',
  match: [
    'https://seadex.moe/*',
  ],
  include: [],
  exclude: [],
  connect: [],
  grant: [],
  test: (u) => u.hostname === 'seadex.moe',
  run() {

    // ---- original SeaDex dark-theme surface values (r,g,b) ----
    const VARS = {
      '--background': [9, 9, 11],     // 240 10% 3.9%
      '--card':       [9, 9, 11],
      '--popover':    [9, 9, 11],
      '--muted':      [39, 39, 42],   // 240 3.7% 15.9%
      '--secondary':  [39, 39, 42],
      '--accent':     [39, 39, 42],
      '--border':     [39, 39, 42],
      '--input':      [39, 39, 42],
    };
    // Hard-coded dark surfaces: [selector, property, rgb]
    const HARDCODED = [
      ['.dark .dark\\:bg-zinc-800',     'background-color', [39, 39, 42]],
      ['.dark .dark\\:bg-gray-900',     'background-color', [17, 24, 39]],
      ['.dark .dark\\:bg-gray-700',     'background-color', [55, 65, 81]],
      ['.dark .dark\\:border-gray-800', 'border-color',     [31, 41, 55]],
      ['.dark [data-sonner-toaster][data-theme=dark]', '--normal-border', [51, 51, 51]],
    ];

    // ---- settings ----
    const BLACK_POINT = 0.0527;   // Lr of 9,9,11 (--background), the darkest surface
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
    // surface colour [r,g,b] → monotone gray value (0..255)
    const surfaceGray = (rgb) => {
      const Lr = toe(oklabL(rgb[0], rgb[1], rgb[2]));
      return grayFromL(toeInv(knee(Lr - BLACK_POINT) / knee(1 - BLACK_POINT)));
    };

    const buildCss = () => {
      // shadcn variables are "H S% L%" triplets, read as hsl(var(--x) / alpha)
      const hslTriplet = (rgb) => '0 0% ' + Math.round((surfaceGray(rgb) / 255) * 1000) / 10 + '%';
      const rgbOf = (rgb) => { const g = surfaceGray(rgb); return 'rgb(' + g + ' ' + g + ' ' + g + ')'; };
      let css = 'html.dark {';
      for (const k in VARS) css += '\n    ' + k + ': ' + hslTriplet(VARS[k]) + ' !important;';
      css += '\n  }';
      for (const [sel, prop, rgb] of HARDCODED) css += '\n  ' + sel + ' { ' + prop + ': ' + rgbOf(rgb) + ' !important; }';
      return css;
    };

    // ---- inject ----
    const style = document.createElement('style');
    style.id = 'tasteful-oled-seadex';
    const mount = () => {
      const parent = document.head || document.documentElement;
      if (style.parentNode !== parent || parent.lastElementChild !== style) parent.appendChild(style);
    };
    style.textContent = buildCss();
    mount();
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  },
};
