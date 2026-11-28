/*
 * Nyaa
 * How it works
 * - Source: Nyaa's own dark theme (bootstrap-dark.min.css and the body.dark rules in
 *   main.css). Each sheet is fetched, every gray used as a surface (backgrounds, gradients,
 *   shadows and borders) is lowered, and the rewritten copy replaces the original in place,
 *   so the cascade is unchanged. Text, links and accent colours are never touched.
 * - Black point: Lr = OKLab lightness with Ottosson's toe (perceptually even near black);
 *     Lr' = softKnee(Lr - blackPoint) / softKnee(1 - blackPoint)
 *   Lowered grays are written as oklch(L 0 0).
 * - The black point sits on the page background (#262626), so the page is pure black. Rows,
 *   panels and menus keep their steps above it.
 * - Nyaa's navbar (#191919) sits a step below its page. Its grays are mirrored around the
 *   black point, so it ends up the same step above the black page, about the gray of the
 *   table rows, instead of disappearing into it.
 * - Rewritten sheets are cached (keyed by their versioned URL), so later page loads apply
 *   them before first paint. For a new sheet the page is held black for the moment the
 *   rewrite takes.
 * - On by default, whatever Nyaa's own Dark Mode is set to. A "Tasteful OLED: Toggle" line
 *   above Nyaa's "Dark Mode: Toggle" in the footer turns it off, which brings back the Light
 *   or Dark theme the site had. The Dark Mode line is hidden while the theme is on.
 */
export default {
  name: 'Nyaa',
  match: [
    'https://nyaa.si/*',
    'https://sukebei.nyaa.si/*',
  ],
  include: [],
  exclude: [],
  connect: [],
  grant: ['GM_getValue', 'GM_setValue'],
  test: (u) => u.hostname === 'nyaa.si' || u.hostname === 'sukebei.nyaa.si',
  run() {

    // ---- settings ----
    const BLACK_POINT = 0.1655;   // Lr of #262626, the page background in Nyaa's dark theme
    const KNEE = 0.02;            // shoulder width of the soft clip (in Lr units)

    // ---- storage: the userscript manager's, so every Nyaa site shares it ----
    const hasGM = typeof GM_getValue === 'function' && typeof GM_setValue === 'function';
    const get = (k, d) => {
      try {
        if (hasGM) return GM_getValue(k, d);
        const v = localStorage.getItem('tasteful-oled.' + k);
        return v == null ? d : JSON.parse(v);
      } catch (_) { return d; }
    };
    const set = (k, v) => {
      try { if (hasGM) GM_setValue(k, v); else localStorage.setItem('tasteful-oled.' + k, JSON.stringify(v)); } catch (_) {}
    };

    // ---- colour maths (OKLab) ----
    const toLin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    function oklab(r, g, b) {
      const R = toLin(r), G = toLin(g), B = toLin(b);
      const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
      const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
      const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
      const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
      const a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
      const bb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
      return { L, C: Math.hypot(a, bb) };
    }
    const K1 = 0.206, K2 = 0.03, K3 = (1 + K1) / (1 + K2);
    const toe = (L) => 0.5 * (K3 * L - K1 + Math.sqrt((K3 * L - K1) ** 2 + 4 * K2 * K3 * L));
    const toeInv = (Lr) => (Lr * Lr + K1 * Lr) / (K3 * (Lr + K2));
    const knee = (x) => (x <= 0 ? 0 : x < KNEE ? (x * x) / (2 * KNEE) : x - KNEE / 2);
    // a gray [r,g,b] → its lowered OKLab lightness; null for coloured values (accents).
    // mirror: grays darker than the page are reflected around the black point first, so a
    // surface that sat a step below the page ends up the same step above black.
    const lowerL = (r, g, b, mirror) => {
      const o = oklab(r, g, b);
      if (o.C > 0.02) return null;
      let Lr = toe(o.L);
      if (mirror && Lr < BLACK_POINT) Lr = 2 * BLACK_POINT - Lr;
      return Math.max(0, toeInv(knee(Lr - BLACK_POINT) / knee(1 - BLACK_POINT)));
    };

    // ---- stylesheet rewriting ----
    const REWRITE_VERSION = 2;
    const SHEET = /\/static\/css\/(bootstrap-dark\.min|main)\.css(\?.*)?$/;
    const COLOR = /#([0-9a-f]{6}|[0-9a-f]{3})\b|rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)/gi;
    const SURFACE = /(^|[{;])(\s*)(background(?:-color|-image)?|box-shadow|border(?:-(?:top|right|bottom|left))?(?:-color)?)(\s*:\s*)([^;}]*)/gi;
    const fixValue = (v, mirror) => v.replace(COLOR, (m, hex, r, g, b, a) => {
      let rgb;
      if (hex) {
        const h = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
        rgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
      } else rgb = [+r, +g, +b];
      const L = lowerL(rgb[0], rgb[1], rgb[2], mirror);
      if (L == null) return m;
      const l = +L.toFixed(4);
      return a != null ? 'oklch(' + l + ' 0 0 / ' + a + ')' : 'oklch(' + l + ' 0 0)';
    });
    // Nyaa's navbar (.navbar-inverse, #191919) is darker than its page. Mirrored, it becomes a
    // gray step above the black page instead of disappearing into it.
    const MIRROR = /\.navbar-inverse/;
    const rewrite = (css, base) => css
      .replace(/([^{}]+)\{([^{}]*)\}/g, (m, sel, body) => {
        if (/^\s*@/.test(sel)) return m;
        const mirror = MIRROR.test(sel);
        return sel + '{' + body.replace(SURFACE, (d, sep, ws, prop, colon, value) => sep + ws + prop + colon + fixValue(value, mirror)) + '}';
      })
      // the sheet moves into the page: make relative url()s (fonts, images) absolute
      .replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, p) => {
        if (/^(data:|#|[a-z]+:)/i.test(p)) return m;
        try { return 'url(' + q + new URL(p, base).href + q + ')'; } catch (_) { return m; }
      });

    // ---- cache of rewritten sheets (only the current versions are kept) ----
    const CACHE = 'nyaa.sheets';
    let cache = get(CACHE, null);
    if (!cache || cache.v !== REWRITE_VERSION) cache = { v: REWRITE_VERSION, sheets: {} };
    const remember = (url, css) => {
      const kind = SHEET.exec(url)[1];
      for (const u in cache.sheets) if (SHEET.exec(u) && SHEET.exec(u)[1] === kind) delete cache.sheets[u];
      cache.sheets[url] = css;
      set(CACHE, cache);
    };

    // ---- on/off ----
    let enabled = get('nyaa.enabled', true) !== false;
    const darkPref = () => { try { return localStorage.getItem('theme') === 'dark'; } catch (_) { return false; } };
    const swapHref = (link, dark) => {
      const href = link.getAttribute('href') || '';
      const want = href.replace(/bootstrap(-dark)?\.min\.css/, dark ? 'bootstrap-dark.min.css' : 'bootstrap.min.css');
      if (want !== href) link.setAttribute('href', want);
    };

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
        pending = 0;
        clearTimeout(holdTimer);
        holdStyle.remove();
      }
    };

    // ---- swap each Nyaa dark sheet for its rewritten copy ----
    const extra = document.createElement('style');
    extra.id = 'tasteful-oled-nyaa';
    // Nyaa's Dark Mode toggle has no visible effect while the theme is on
    extra.textContent = 'p:has(> #themeToggle) { display: none !important; }';
    const inject = (link, css) => {
      if (link._oled) link._oled.remove();
      const s = document.createElement('style');
      s.dataset.oledSheet = link.href;
      s.textContent = css;
      link.after(s);
      link._oled = s;
      link.media = 'not all';
    };
    const release = (link) => {
      if (link._oled) { link._oled.remove(); link._oled = null; }
      if (link.media === 'not all') link.removeAttribute('media');
      delete link.dataset.oled;
    };
    function handle(link) {
      if (!enabled || !/stylesheet/i.test(link.rel)) return;
      if (link.id === 'bsThemeLink') swapHref(link, true);   // Nyaa's dark theme is the base
      if (!SHEET.test(link.href)) { release(link); return; }
      if (link.dataset.oled === link.href) return;
      link.dataset.oled = link.href;
      const url = link.href;
      if (cache.sheets[url]) { inject(link, cache.sheets[url]); return; }
      hold(1);
      fetch(url, { credentials: 'same-origin' })
        .then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
        .then((text) => {
          const css = rewrite(text, url);
          if (enabled && link.dataset.oled === url) inject(link, css);
          remember(url, css);
        })
        .catch(() => {})
        .finally(() => hold(-1));
    }
    const scan = () => {
      if (!enabled) return;
      document.querySelectorAll('link[rel~="stylesheet"]').forEach(handle);
      if (document.body && !document.body.classList.contains('dark')) document.body.classList.add('dark');
      const parent = document.head || document.documentElement;
      if (extra.parentNode !== parent) parent.appendChild(extra);
    };
    new MutationObserver(scan).observe(document.documentElement, {
      childList: true, subtree: true, attributes: true, attributeFilter: ['href', 'class'],
    });
    scan();

    const setEnabled = (on) => {
      enabled = on;
      set('nyaa.enabled', on);
      if (on) { scan(); return; }
      extra.remove();
      document.querySelectorAll('link[rel~="stylesheet"]').forEach(release);
      const dark = darkPref();
      const theme = document.getElementById('bsThemeLink');
      if (theme) swapHref(theme, dark);
      if (document.body) document.body.classList.toggle('dark', dark);
    };

    // ---- footer switch: same wording and markup as Nyaa's "Dark Mode: Toggle" line ----
    const addSwitch = () => {
      const darkToggle = document.getElementById('themeToggle');
      if (!darkToggle || document.getElementById('tastefulOledToggle')) return;
      const p = document.createElement('p');
      const a = document.createElement('a');
      a.href = '#';
      a.id = 'tastefulOledToggle';
      a.textContent = 'Toggle';
      a.addEventListener('click', (e) => { e.preventDefault(); setEnabled(!enabled); });
      p.append('Tasteful OLED: ', a);
      // placed above the Dark Mode line, so it stays put when that line is shown or hidden
      (darkToggle.closest('p') || darkToggle).before(p);
    };
    document.addEventListener('DOMContentLoaded', () => { scan(); addSwitch(); }, { once: true });
  },
};
