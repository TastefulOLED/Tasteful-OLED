/*
 * How it works
 * - Source: Grok's own dark theme. Grok paints its surfaces from three families of variables,
 *   each with its own page colour:
 *     - the --grok-* design tokens (chat, sidebar, composer, menus and the dashboard frame),
 *       page --grok-canvas / --grok-chrome #1e1d1d;
 *     - the --cursor-* tokens under the dashboard pages, page --cursor-chrome #141414;
 *     - the older Tailwind layer (--surface-*, --neutral-*, --gray-*), page --surface-base #050505.
 *     - X's design system (--x-bg-*), used by the Premium and offer pop-ups, page
 *       --x-bg-primary #000000.
 *   Only the dark surface values are listed below. Text, links, the accent blue, status colours,
 *   the incognito purple, translucent white washes and the glass rims are never touched.
 * - Monotone: each surface becomes an achromatic gray at the same OKLab lightness, so the warm
 *   and blue-gray surfaces become neutral gray.
 * - Black point: Lr = OKLab lightness with Ottosson's toe (perceptually even near black). Each
 *   family's page colour is its black point, so every page is pure black.
 * - OLED curve: with x = Lr - blackPoint, each surface becomes
 *     Lr' = LIFT * (1 - e^(-x / EPS)) + SLOPE * x
 *   The first term lifts every real surface to at least the first visible step above black
 *   (#050505), so the lowest layers don't vanish into the page. Grok's surfaces sit only a few
 *   levels apart (#191919, #1e1d1d, #282726), and a plain shift would merge them into black.
 *   The second term keeps the layers above it evenly spaced, at 30% of their distance from black.
 *   Cards and the "New chat" button land on #050505, panes and dashboard cards on #080808.
 * - Borders: the opaque border tokens use a slope of 0.75 instead, so dividers stay visible on
 *   black (#383836 → #1c1c1c, #5f5e59 → #383838).
 * - A few grays sit below their page (--grok-elevated #191919, --cursor-sidebar #101010). They
 *   are reflected around the black point first, so they stay a step above black.
 * - Grok redeclares its tokens on many elements (the root, the dashboard body, portals), so the
 *   overrides are set on every element under html.dark.
 * - Applies while Grok's dark theme is on (html.dark). The light theme is untouched.
 */
export default {
  name: 'Grok',
  match: [
    'https://grok.com/*',
  ],
  include: [],
  exclude: [],
  connect: [],
  grant: [],
  test: (u) => u.hostname === 'grok.com',
  run() {

    // ---- original Grok dark-theme surface values (r,g,b[,alpha]) ----
    // Each family: its page colour (the black point) and its variables.
    // Variables are written as hex (or rgb with alpha), unless listed in TRIPLET, which are
    // "H S% L%" triplets read as hsl(var(--x)).
    const FAMILIES = [
      {
        // --grok-* design tokens: chat app (hex/lab) and dashboard (oklch) builds.
        page: [30, 29, 29],                                  // --grok-canvas #1e1d1d
        surfaces: {
          '--grok-canvas':            [30, 29, 29],          // #1e1d1d, the page
          '--grok-chrome':            [30, 29, 29],          // oklch(23.19% .0015 17.3), dashboard page
          '--grok-gray-150':          [25, 25, 25],          // #191919
          '--grok-elevated':          [25, 25, 25],          // var(--grok-gray-150): cards, buttons
          '--grok-pane':              [40, 39, 38],          // #282726
          '--grok-glass-fill':        [40, 39, 38, 0.66],
          '--grok-glass-fill-hover':  [40, 39, 38, 0.76],
          '--grok-glass-fill-active': [40, 39, 38, 0.74],
        },
        borders: {
          '--grok-border-secondary':  [56, 56, 54],          // #383836
          '--grok-border-primary':    [95, 94, 89],          // #5f5e59
        },
      },
      {
        // --cursor-* tokens under the dashboard pages.
        page: [20, 20, 20],                                  // --cursor-chrome #141414
        surfaces: {
          '--cursor-sidebar':  [16, 16, 16],                 // #101010
          '--cursor-chrome':   [20, 20, 20],                 // #141414
          '--cursor-pane':     [25, 25, 25],                 // #191919
          '--cursor-elevated': [31, 31, 31],                 // #1f1f1f
        },
        borders: {},
      },
      {
        // The older Tailwind layer.
        page: [5, 5, 5],                                     // --surface-base hsl(0 0% 2%)
        surfaces: {
          '--surface-inset':        [5, 5, 5],
          '--surface-base':         [5, 5, 5],
          '--surface-l1':           [20, 20, 20],            // hsl(0 0% 8%)
          '--surface-l1-hover':     [41, 41, 41],            // hsl(0 0% 16%)
          '--surface-l2':           [33, 33, 33],            // hsl(0 0% 13%)
          '--surface-l2-active':    [41, 41, 41],
          '--surface-l3':           [54, 54, 54],            // hsl(0 0% 21%)
          '--surface-l4':           [54, 54, 54],
          '--surface-l4-hover':     [54, 54, 54],
          '--surface-elevated':     [54, 54, 54],
          '--background-color':     [17, 18, 21],            // hsl(228 8% 7%)
          '--background':           [17, 18, 21],
          '--popover':              [54, 54, 54],
          '--input':                [54, 54, 54],
          '--input-background':     [49, 50, 52],            // #313234
          '--input-button-background':       [49, 50, 52],
          '--input-button-background-hover': [66, 68, 70],   // #424446
          '--accent':               [39, 39, 42],            // #27272a
          '--sidebar-accent':       [63, 63, 70],            // #3f3f46
          '--neutral-700':          [54, 54, 54],            // triplets from here on
          '--neutral-800':          [41, 41, 41],
          '--neutral-900':          [33, 33, 33],
          '--neutral-950':          [20, 20, 20],
          '--neutral-1000':         [5, 5, 5],
          '--gray-800':             [34, 35, 37],            // 228 4% 14%
          '--gray-900':             [27, 28, 30],            // 228 5% 11%
          '--gray-950':             [17, 18, 21],            // 228 8% 7%
          '--gray-1000':            [4, 4, 6],               // 228 25% 2%
          '--muted':                [38, 38, 38],            // 0 0% 14.9%
        },
        borders: {
          '--sidebar-border':       [39, 39, 42],            // #27272a
          '--border':               [38, 38, 38],            // 0 0% 14.9%
        },
      },
      {
        // X's design system (Premium and offer pop-ups). Its page is already black; the modal
        // and sheets sit a step above it. X also has light islands, so these are set only
        // where X turns its dark theme on, and inherited from there.
        page: [0, 0, 0],                                     // --x-bg-primary #000
        scope: ':is([data-theme=dark], .x-commerce .dark-theme, .x-commerce.dark-theme)',
        surfaces: {
          '--x-bg-secondary':  [20, 20, 20],                 // var(--x-neutral-1000) #141414
          '--x-bg-modal':      [20, 20, 20],
          '--x-bg-sheets':     [20, 20, 20],
          '--x-bg-tertiary':   [38, 38, 38],                 // var(--x-neutral-900) #262626
          '--x-neutral-1000':  [20, 20, 20],                 // #141414, used directly by bg-neutral-1000
          '--x-neutral-900':   [38, 38, 38],                 // #262626, the plan buttons (bg-neutral-900)
        },
        borders: {},
      },
    ];
    const TRIPLET = new Set(['--neutral-700', '--neutral-800', '--neutral-900', '--neutral-950',
      '--neutral-1000', '--gray-800', '--gray-900', '--gray-950', '--gray-1000', '--muted', '--border']);
    const ROOT_BG = [40, 39, 38];  // html background behind the app (#282726, --grok-* family)

    // ---- settings ----
    const FLOOR = 5;           // first visible step above black, as an sRGB gray level
    const EPS = 0.01;          // how quickly a surface reaches that step (in Lr units)
    const SLOPE = 0.3;         // spacing kept between the layers above it
    const BORDER_SLOPE = 0.75; // borders keep more of their contrast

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
    const LIFT = toe(Math.cbrt(toLin(FLOOR)));            // Lr of the FLOOR gray
    const curve = (x, slope) => (x <= 0 ? 0 : LIFT * (1 - Math.exp(-x / EPS)) + slope * x);
    // surface colour [r,g,b] → monotone gray value (0..255)
    const surfaceGray = (rgb, page, slope) => {
      const blackPoint = toe(oklabL(...page));
      let Lr = toe(oklabL(rgb[0], rgb[1], rgb[2]));
      if (Lr < blackPoint) Lr = 2 * blackPoint - Lr;      // mirror the grays below the page
      return toSrgb(toeInv(curve(Lr - blackPoint, slope)) ** 3);
    };

    const buildCss = () => {
      const hex = (g) => '#' + g.toString(16).padStart(2, '0').repeat(3);
      const value = (name, rgb, g) => {
        if (TRIPLET.has(name)) return '0 0% ' + Math.round((g / 255) * 10000) / 100 + '%';
        return rgb.length > 3 ? 'rgb(' + g + ' ' + g + ' ' + g + ' / ' + rgb[3] + ')' : hex(g);
      };
      const decls = (f) => {
        let out = '';
        for (const [list, slope] of [[f.surfaces, SLOPE], [f.borders, BORDER_SLOPE]]) {
          for (const k in list) out += '\n    ' + k + ': ' + value(k, list[k], surfaceGray(list[k], f.page, slope)) + ' !important;';
        }
        return out;
      };
      let css = 'html.dark,\n  html.dark * {' + FAMILIES.filter((f) => !f.scope).map(decls).join('') + '\n  }\n';
      for (const f of FAMILIES.filter((f) => f.scope)) css += '  html.dark ' + f.scope + ' {' + decls(f) + '\n  }\n';
      const rootBg = hex(surfaceGray(ROOT_BG, FAMILIES[0].page, SLOPE));
      return css + '  html.dark[data-desktop-ui] { background-color: ' + rootBg + ' !important; }';
    };

    // ---- inject ----
    const style = document.createElement('style');
    style.id = 'tasteful-oled-grok';
    const mount = () => {
      const parent = document.head || document.documentElement;
      if (style.parentNode !== parent || parent.lastElementChild !== style) parent.appendChild(style);
    };
    style.textContent = buildCss();
    mount();
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  },
};
