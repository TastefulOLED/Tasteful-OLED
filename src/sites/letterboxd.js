/*
 * How it works
 * - Letterboxd has a single (dark) theme and hard-codes most of its colours in a ~1 MB
 *   stylesheet instead of theme variables. So this script fetches each Letterboxd
 *   stylesheet (s.ltrbxd.com), finds every blue-gray / neutral colour used as a *surface*
 *   (background, background-image gradients, box-shadow and surface/background variables)
 *   and replaces it with a variable. The rewritten sheet replaces the original in place, so
 *   the cascade is unchanged. Accent colours (links, green/orange/blue) are never touched.
 * - Every blue-gray becomes monotone: text and borders keep their lightness, surfaces also
 *   get the black point below.
 * - Letterboxd's light UI (sort/filter menus, account and add menus, light panels, reversed
 *   buttons) is flipped: light surfaces become dark grays and dark text becomes light gray,
 *   so nothing large and bright is left on screen. Blue-tinted background textures are removed.
 * - The rewritten sheets are cached (keyed by their hashed URL) so later page loads apply
 *   them before first paint. On a brand-new stylesheet the page is held black for the
 *   fraction of a second the rewrite takes.
 * - Monotone: each surface becomes an achromatic gray with the same OKLab lightness.
 * - Black point: Lr = OKLab lightness with Ottosson's toe (perceptually even near black);
 *     Lr' = softKnee(Lr - blackPoint) / softKnee(1 - blackPoint)
 * - The black point sits on the darkest Letterboxd surface (#12161a, poster backgrounds):
 *   only it is pure black; the page (#14181c) sits just above it.
 */
export default {
  name: 'Letterboxd',
  match: [
    'https://letterboxd.com/*',
  ],
  include: [],
  exclude: [],
  connect: [
    's.ltrbxd.com',
  ],
  grant: [
    'GM_xmlhttpRequest',
    'GM_getValue',
    'GM_setValue',
    'GM_deleteValue',
  ],
  test: (u) => u.hostname === 'letterboxd.com',
  run() {

    // ---- settings ----
    const BLACK_POINT = 0.0971;   // Lr of #12161a, the darkest Letterboxd surface
    const KNEE = 0.02;            // shoulder width of the soft clip (in Lr units)
    // storage for the rewritten-stylesheet cache
    const get = (k, d) => { try { return typeof GM_getValue === 'function' ? GM_getValue(k, d) : d; } catch (_) { return d; } };
    const set = (k, v) => { try { if (typeof GM_setValue === 'function') GM_setValue(k, v); } catch (_) {} };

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

    // ---- stylesheet rewriting ----
    const REWRITE_VERSION = 2;
    const SHEET = /^https:\/\/s\.ltrbxd\.com\/.+\.css(\?.*)?$/;
    // properties whose colours are surfaces (get the black point); everything else is "ink"
    const SURFACE_PROP = /^(background(-color|-image)?|box-shadow|--[-\w]*(background|surface|-bg|backdrop|placeholder|cyclorama|shadow)[-\w]*)$/i;
    const NOT_SURFACE = /content|border|divider|separator|stroke|glyph|tint|fill|color-rgb$/i;
    // Letterboxd's light UI (menus, light panels, reversed buttons): flipped to dark
    const LIGHT_CONTEXT = /smenu-menu|popmenu|\.subnav\b|#add-menu|data-theme~=(menu|light)|dropdown-menu\.-legacy|ql-tooltip|\.-reversed\b|fields-reversed/;
    // blue-tinted texture images behind surfaces
    const TINTED_IMAGE = /^url\([^)]*-bg-[\w-]*\.(png|jpe?g)/i;
    const isNeutral = (o) => o.C < 0.012 || (o.C < 0.06 && o.h > 210 && o.h < 290);   // grays + Letterboxd's blue-grays
    const hx = (n) => n.toString(16).padStart(2, '0');
    const COLOR_IN_VALUE = /url\([^)]*\)|#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|rgba?\(\s*(\d+)\s*[,\s]\s*(\d+)\s*[,\s]\s*(\d+)\s*(?:[,/]\s*([\d.]+%?)\s*)?\)/gi;

    const splitSelectors = (sel) => {
      const out = []; let depth = 0, cur = '';
      for (const ch of sel) {
        if (ch === '(' || ch === '[') depth++;
        else if (ch === ')' || ch === ']') depth--;
        if (ch === ',' && depth === 0) { out.push(cur); cur = ''; } else cur += ch;
      }
      out.push(cur);
      return out;
    };

    function rewrite(text, base) {
      const colors = new Set();
      // family: s = surface, t = ink, is / it = the same inside flipped (light) UI
      const ref = (fam, rgb) => {
        if (!isNeutral(oklab(rgb[0], rgb[1], rgb[2]))) return null;
        const name = fam + '-' + hx(rgb[0]) + hx(rgb[1]) + hx(rgb[2]);
        colors.add(name);
        return 'var(--oled-' + name + ')';
      };
      const fixColors = (v, surface, flip) => v.replace(COLOR_IN_VALUE, (m, hex, r, g, b, a) => {
        if (m[0] === 'u' || m[0] === 'U') return surface && TINTED_IMAGE.test(m) ? 'none' : m;
        let rgb, alpha = null;
        if (hex) {
          const h = hex.length <= 4 ? [...hex].map((c) => c + c).join('') : hex;
          rgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
          if (h.length === 8) { const al = parseInt(h.slice(6, 8), 16); if (al === 0) return m; alpha = +(al / 255).toFixed(3); }
        } else {
          rgb = [+r, +g, +b];
          if (a != null) alpha = a;
        }
        const v2 = ref((flip ? 'i' : '') + (surface ? 's' : 't'), rgb);
        if (!v2) return m;
        return alpha == null ? 'rgb(' + v2 + ')' : 'rgba(' + v2 + ',' + alpha + ')';
      });
      const fixValue = (v, surface, flip) =>
        // light-dark() fallbacks: the "light" branch is light UI, so flip it
        fixColors(v.replace(/var\(--lightningcss-light,([^()]*(?:\([^()]*\)[^()]*)*)\)/g,
          (m, inner) => 'var(--lightningcss-light,' + fixColors(inner, surface, !flip) + ')'), surface, flip);
      const fixBody = (body, flip) =>
        body.replace(/(^|;)(\s*)(--[-\w]+|[a-z-]+)(\s*:\s*)([^;]*)/gi, (m, sep, ws, prop, colon, value) => {
          if (/^color-scheme$/i.test(prop)) return sep + ws + prop + colon + value.replace(/\blight\b/g, 'dark');
          const isRgbVar = /^--.*-rgb$/i.test(prop);
          const baseProp = isRgbVar ? prop.slice(0, -4) : prop;
          const surface = SURFACE_PROP.test(baseProp) && !NOT_SURFACE.test(baseProp);
          if (isRgbVar) {   // "r,g,b" triplet variables, e.g. --panel-background-rgb: 68,85,102
            const t = value.match(/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*$/);
            if (!t) return m;
            const v2 = ref((flip ? 'i' : '') + (surface ? 's' : 't'), [+t[1], +t[2], +t[3]]);
            return v2 ? sep + ws + prop + colon + v2 : m;
          }
          return sep + ws + prop + colon + fixValue(value, surface, flip);
        });

      let css = text.replace(/([^{}]+)\{([^{}]*)\}/g, (m, sel, body) => {
        if (/^\s*@/.test(sel)) return m;               // @font-face, @page …
        const parts = splitSelectors(sel);
        const light = parts.filter((p) => LIGHT_CONTEXT.test(p));
        if (!light.length) return sel + '{' + fixBody(body, false) + '}';
        if (light.length === parts.length) return sel + '{' + fixBody(body, true) + '}';
        const rest = parts.filter((p) => !LIGHT_CONTEXT.test(p));
        return rest.join(',') + '{' + fixBody(body, false) + '}' + light.join(',') + '{' + fixBody(body, true) + '}';
      });
      // the sheet moves from s.ltrbxd.com into the page: make relative url()s absolute
      css = css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, p) => {
        if (/^(data:|#|[a-z]+:)/i.test(p)) return m;
        try { return 'url(' + q + new URL(p, base).href + q + ')'; } catch (_) { return m; }
      });
      return { v: REWRITE_VERSION, css, colors: [...colors] };
    }

    // ---- cache of rewritten sheets ----
    const INDEX = 'sheetIndex';
    const index = get(INDEX, {}) || {};
    const DAY = 864e5, now = Date.now();
    for (const url in index) if (now - index[url] > 30 * DAY) { try { GM_deleteValue('sheet:' + url); } catch (_) {} delete index[url]; }
    let indexDirty = false;
    const touch = (url) => { if (now - (index[url] || 0) > DAY) { index[url] = now; indexDirty = true; } };
    const saveIndex = () => { if (indexDirty) { indexDirty = false; set(INDEX, index); } };

    // ---- colour variables ----
    const allColors = new Set();
    const varsStyle = document.createElement('style');
    varsStyle.id = 'lb-oled-vars';
    const buildVars = () => {
      const bp = BLACK_POINT;
      let out = ':root {';
      for (const name of allColors) {
        const [fam, key] = name.split('-');
        const rgb = [0, 2, 4].map((i) => parseInt(key.slice(i, i + 2), 16));
        let Lr = toe(oklab(rgb[0], rgb[1], rgb[2]).L);
        if (fam[0] === 'i') Lr = fam === 'is' ? Math.min(Lr, 1 - Lr) : Math.max(Lr, 1 - Lr);
        const g = fam.endsWith('s')
          ? grayFromL(toeInv(knee(Lr - bp) / knee(1 - bp)))   // surface: monotone + black point
          : grayFromL(toeInv(Lr));                             // ink: monotone only
        out += '\n  --oled-' + name + ': ' + g + ',' + g + ',' + g + ';';
      }
      return out + '\n}';
    };
    const addColors = (list) => {
      let added = false;
      for (const c of list) if (!allColors.has(c)) { allColors.add(c); added = true; }
      if (added) varsStyle.textContent = buildVars();
    };
    document.documentElement.appendChild(varsStyle);

    // ---- hold the page black while a new sheet is being rewritten ----
    const holdStyle = document.createElement('style');
    holdStyle.textContent = 'html { background: #000 !important; } body { visibility: hidden !important; }';
    let pending = 0, holdTimer = 0;
    const hold = (n) => {
      pending += n;
      if (pending > 0 && !holdStyle.isConnected) {
        document.documentElement.appendChild(holdStyle);
        holdTimer = setTimeout(() => holdStyle.remove(), 5000);   // failsafe
      } else if (pending <= 0) {
        clearTimeout(holdTimer);
        holdStyle.remove();
      }
    };

    // ---- swap each Letterboxd <link> for its rewritten copy ----
    const inject = (link, entry) => {
      addColors(entry.colors);
      const s = document.createElement('style');
      s.dataset.oledSheet = link.href;
      if (link.media && link.media !== 'not all') s.media = link.media;
      s.textContent = entry.css;
      link.after(s);
      link.media = 'not all';
    };
    function handle(link) {
      if (link.dataset.oled || !/stylesheet/i.test(link.rel) || !SHEET.test(link.href)) return;
      link.dataset.oled = '1';
      const url = link.href;
      const cached = get('sheet:' + url, null);
      if (cached && cached.v === REWRITE_VERSION) { inject(link, cached); touch(url); saveIndex(); return; }
      hold(1);
      GM_xmlhttpRequest({
        method: 'GET', url, timeout: 15000,
        onload: (r) => {
          if (r.status === 200 && r.responseText) {
            const entry = rewrite(r.responseText, url);
            inject(link, entry);
            set('sheet:' + url, entry);
            index[url] = Date.now(); indexDirty = true; saveIndex();
          }
          hold(-1);
        },
        onerror: () => hold(-1),
        ontimeout: () => hold(-1),
      });
    }
    const scan = (root) => {
      if (root.tagName === 'LINK') handle(root);
      else if (root.querySelectorAll) root.querySelectorAll('link').forEach(handle);
    };
    new MutationObserver((muts) => { for (const m of muts) for (const n of m.addedNodes) if (n.nodeType === 1) scan(n); })
      .observe(document.documentElement, { childList: true, subtree: true });
    scan(document.documentElement);
  },
};
