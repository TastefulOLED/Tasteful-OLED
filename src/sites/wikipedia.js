/*
 * Wikipedia and its sister sites
 * How it works
 * - Tasteful OLED is the default color mode while the script is installed. It shows up as
 *   "Tasteful OLED" in the Color group of the Appearance menu, after Automatic, Light and Dark,
 *   on desktop and on the mobile site. Picking one of the wiki's own options turns it off, and
 *   picking Tasteful OLED again turns it back on. The choice is kept in the userscript
 *   manager's storage, so it is shared by every language and every sister site.
 * - Covers Wikipedia, Wiktionary, Wikiquote, Wikibooks, Wikisource, Wikinews, Wikiversity,
 *   Wikivoyage, Wikidata, Wikifunctions, MediaWiki.org, Wikimedia Commons, Meta-Wiki,
 *   Wikispecies, Incubator and the www.<project>.org portals.
 * - The wiki's own Dark mode is the base: the html element is kept on
 *   "skin-theme-clientpref-night". Nothing about that palette is hard-coded. It is read from
 *   the page while the script's own overrides are switched off:
 *   - Wiki pages: every color custom property, as the browser computes it in Dark mode.
 *   - Portals: the custom properties in their prefers-color-scheme: dark rules.
 *   - Hard-coded backgrounds in Dark mode rules (wiki site styles such as the Main Page) are
 *     found in the same pass.
 *   The last palette read is saved, so the next page starts with it at document-start
 *   instead of flashing the plain Dark mode. FALLBACK below only covers the very first visit.
 * - Each color is then mapped by its value:
 *   - Neutral surfaces (--background-color-*, plus anything equal to the page background) are
 *     darkened in OKLab lightness with Ottosson's toe, with the black point on the page
 *     background, so the page is #000000 and panels, menus, inputs and hover states stay a
 *     step above it.
 *   - Other neutral grays (text, borders, icons) become neutral gray at the same lightness, so
 *     contrast never drops.
 *   - Links, accent, status, diff and highlight colors, translucent overlays and whites are
 *     never changed, and images are left as Dark mode shows them.
 */
export default {
  name: 'Wikipedia',
  match: [
    'https://*.wikipedia.org/*',
    'https://*.wiktionary.org/*',
    'https://*.wikiquote.org/*',
    'https://*.wikibooks.org/*',
    'https://*.wikisource.org/*',
    'https://*.wikinews.org/*',
    'https://*.wikiversity.org/*',
    'https://*.wikivoyage.org/*',
    'https://*.wikidata.org/*',
    'https://*.wikifunctions.org/*',
    'https://*.mediawiki.org/*',
    'https://*.wikimedia.org/*',
  ],
  include: [],
  exclude: [],
  connect: [],
  grant: ['GM_getValue', 'GM_setValue'],
  test: (u) => {
    const h = u.hostname;
    if (/(^|\.)(wikipedia|wiktionary|wikiquote|wikibooks|wikisource|wikinews|wikiversity|wikivoyage|wikidata|wikifunctions|mediawiki)\.org$/.test(h)) return true;
    // Only the wikis on wikimedia.org, not Phabricator, upload, stats and the rest.
    return /^(commons|meta|species|incubator|foundation|wikimania|outreach|wikitech)(\.m)?\.wikimedia\.org$/.test(h);
  },
  run() {

    // ---- first visit only: a few Dark mode values until the real palette has been read ----
    const FALLBACK = {
      '--background-color-base':                         '#101418',
      '--background-color-neutral-subtle':               '#202122',
      '--background-color-neutral':                      '#27292d',
      '--background-color-interactive':                  '#27292d',
      '--background-color-interactive-subtle':           '#202122',
      '--color-base':                                    '#eaecf0',
      '--color-subtle':                                  '#a2a9b1',
      '--border-color-base':                             '#72777d',
      '--border-color-subtle':                           '#54595d',
      '--color-link':                                    '#88a3e8',
      '--color-progressive':                             '#88a3e8',
    };

    // ---- settings ----
    const KEY = 'wikipedia';                 // on/off, shared by every site above
    const PALETTE_KEY = 'wikipedia-palette'; // last Dark mode palette read
    const CLASS = 'tasteful-oled';
    const NIGHT = 'skin-theme-clientpref-night';
    const BASE = '--background-color-base';
    const KNEE = 0.02;                       // shoulder width of the soft clip (in Lr units)

    // ---- storage ----
    // Kept by the userscript manager, so it is shared by every domain above. Cookies on the
    // current domain are the fallback for managers without GM_getValue.
    const hasGM = typeof GM_getValue === 'function' && typeof GM_setValue === 'function';
    const domain = location.hostname.split('.').slice(-2).join('.');
    const load = (key, def) => {
      if (hasGM) return GM_getValue(key, def);
      try { return JSON.parse(localStorage.getItem('tasteful-oled:' + key)) ?? def; } catch (e) { return def; }
    };
    const store = (key, value) => {
      if (hasGM) GM_setValue(key, value);
      else try { localStorage.setItem('tasteful-oled:' + key, JSON.stringify(value)); } catch (e) { /* storage off */ }
    };
    // On unless the user picked one of the wiki's own options.
    const isOn = () => hasGM
      ? GM_getValue(KEY, true) !== false
      : !document.cookie.split('; ').includes('tastefulOled=0');
    const save = (on) => {
      if (hasGM) GM_setValue(KEY, on);
      else document.cookie = 'tastefulOled=' + (on ? '1' : '0') + '; max-age=31536000; domain=.' + domain + '; path=/; samesite=lax; secure';
    };

    // ---- colour maths (OKLab) ----
    const toLin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    const toSrgb = (l) => { const v = l <= 0.0031308 ? 12.92 * l : 1.055 * l ** (1 / 2.4) - 0.055; return Math.max(0, Math.min(255, Math.round(v * 255))); };
    function oklab({ r, g, b }) {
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
    const isNeutral = (o) => o.C < 0.004 || (o.C < 0.035 && o.h > 215 && o.h < 275);
    const gray = (g) => '#' + g.toString(16).padStart(2, '0').repeat(3);

    // '#rgb', '#rrggbb', '#rrggbbaa', 'rgb()' and 'rgba()' → {r, g, b, a}, anything else → null
    function parse(v) {
      v = String(v).trim().toLowerCase();
      let m = v.match(/^#([0-9a-f]{3,8})$/);
      if (m) {
        let h = m[1];
        if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('');
        if (h.length !== 6 && h.length !== 8) return null;
        const n = (i) => parseInt(h.slice(i, i + 2), 16);
        return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) / 255 : 1 };
      }
      m = v.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/);
      if (m) {
        const a = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
        return { r: +m[1], g: +m[2], b: +m[3], a };
      }
      return null;
    }

    // One color → its Tasteful OLED value. surface: darken to the black point.
    function mapColor(value, surface, blackPoint) {
      const c = parse(value);
      if (!c || c.a < 1) return value;                                   // overlays stay
      const o = oklab(c);
      if (!isNeutral(o) || grayFromL(o.L) >= 250) return value;         // accents and whites stay
      let L = o.L;
      if (surface) L = toeInv(knee(toe(L) - blackPoint) / knee(1 - blackPoint));
      return gray(grayFromL(L));
    }

    // ---- css ----
    const ON = 'html.' + CLASS;
    function buildCss(palette) {
      const vars = palette.vars;
      const base = parse(vars[BASE] || FALLBACK[BASE]);
      const blackPoint = toe(oklab(base).L);
      const baseHex = (vars[BASE] || '').toLowerCase();
      const isSurface = (k, v) =>
        (k.startsWith('--background-color-') && !k.includes('inverted')) || v.toLowerCase() === baseHex;
      let out = '';
      for (const k in vars) out += '\n    ' + k + ': ' + mapColor(vars[k], isSurface(k, vars[k]), blackPoint) + ' !important;';
      let css = `
  ${ON}, ${ON} body {${out}
    color-scheme: dark;
  }
  ${ON}, ${ON} body { background-color: #000 !important; }`;
      for (const [sel, value] of palette.rules || []) {
        css += '\n  ' + sel + ' { background-color: ' + mapColor(value, true, blackPoint) + ' !important; }';
      }
      return css;
    }

    // ---- reading the wiki's own Dark mode palette ----
    const sheetsOf = (skip) => [...document.styleSheets].filter((s) => s.ownerNode !== skip);
    const rulesOf = (sheet) => { try { return sheet.cssRules; } catch (e) { return null; } }; // cross-origin
    function walk(rules, fn, media) {
      for (const rule of rules) {
        if (rule.style) fn(rule, media);
        if (rule.cssRules) walk(rule.cssRules, fn, rule.media ? rule.media.mediaText : media);
      }
    }
    // Splits a selector list on its top-level commas.
    function splitSelectors(text) {
      const parts = [];
      let depth = 0, start = 0;
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === '(' || ch === '[') depth++;
        else if (ch === ')' || ch === ']') depth--;
        else if (ch === ',' && depth === 0) { parts.push(text.slice(start, i).trim()); start = i + 1; }
      }
      parts.push(text.slice(start).trim());
      return parts;
    }

    function readPalette(skip) {
      const names = new Set();
      const rules = [];
      const dark = {};
      for (const sheet of sheetsOf(skip)) {
        const list = rulesOf(sheet);
        if (!list) continue;
        walk(list, (rule, media) => {
          const st = rule.style;
          for (let i = 0; i < st.length; i++) {
            const p = st[i];
            if (!p.startsWith('--')) continue;
            names.add(p);
            // Portals: custom properties set on :root or html for dark color schemes.
            if (media && media.includes('prefers-color-scheme: dark') && /^(:root|html)$/.test((rule.selectorText || '').trim())) {
              dark[p] = st.getPropertyValue(p).trim();
            }
          }
          // Hard-coded dark surfaces in Dark mode rules, e.g. wiki site styles.
          const sel = rule.selectorText || '';
          if (!sel.includes(NIGHT)) return;
          const bg = st.getPropertyValue('background-color').trim();
          const c = parse(bg);
          // Only near-neutral dark grays: tinted panels (the Main Page boxes) keep their color.
          if (!c || c.a < 1) return;
          const o = oklab(c);
          if (o.L > 0.5 || o.C > 0.015) return;
          const mine = splitSelectors(sel).filter((s) => s.includes(NIGHT))
            .map((s) => s.replace('.' + NIGHT, '.' + NIGHT + '.' + CLASS));
          if (mine.length) rules.push([mine.join(', '), bg]);
        });
      }

      const vars = {};
      if (root.classList.contains(NIGHT)) {
        // Wiki pages: the browser's own computed Dark mode values.
        const cs = getComputedStyle(root);
        for (const n of names) {
          const v = cs.getPropertyValue(n).trim();
          if (parse(v)) vars[n] = v;
        }
      } else {
        for (const n in dark) if (parse(dark[n])) vars[n] = dark[n];
      }
      // Only trust a read that found a dark page background.
      const base = parse(vars[BASE] || '');
      if (!base || oklab(base).L > 0.4) return null;
      return { vars, rules };
    }

    // ---- keep the wiki on its Dark mode while the theme is on ----
    // Waits for <html> when the script runs before the parser has created it.
    if (!document.documentElement) {
      new MutationObserver((_, o) => {
        if (document.documentElement) { o.disconnect(); this.run(); }
      }).observe(document, { childList: true });
      return;
    }
    const root = document.documentElement;
    const THEME = /\bskin-theme-clientpref-(day|os)\b/;
    // MediaWiki rewrites the class list as it loads, so both classes are put back each time.
    let active = false;
    const enforce = () => {
      if (!active) return;
      if (!root.classList.contains(CLASS)) root.classList.add(CLASS);
      if (THEME.test(root.className)) root.className = root.className.replace(THEME, NIGHT);
    };
    new MutationObserver(enforce).observe(root, { attributes: true, attributeFilter: ['class'] });
    const setOn = (on) => {
      active = on;
      root.classList.toggle(CLASS, on);
      enforce();
      if (on) refresh();
    };

    // ---- inject ----
    const style = document.createElement('style');
    style.id = 'tasteful-oled-wikipedia';
    let palette = load(PALETTE_KEY, null);
    if (!palette || !palette.vars || !palette.vars[BASE]) palette = { vars: { ...FALLBACK }, rules: [] };
    // Saved rules belong to the site they were read on.
    if (palette.host !== location.hostname) palette = { ...palette, rules: [] };
    let lastCss = style.textContent = buildCss(palette);
    const mount = () => {
      const parent = document.head || root;
      if (style.parentNode !== parent || parent.lastElementChild !== style) parent.appendChild(style);
    };
    mount();

    // Re-read with the overrides switched off (no repaint happens in between).
    function refresh() {
      if (!active) return;
      mount();
      style.media = 'not all';
      enforce();
      const read = readPalette(style);
      style.media = '';
      if (!read) return;
      const next = { vars: read.vars, rules: read.rules, host: location.hostname };
      const css = buildCss(next);
      if (css !== lastCss) { style.textContent = lastCss = css; }
      if (JSON.stringify(next) !== JSON.stringify(palette)) { palette = next; store(PALETTE_KEY, next); }
    }
    let timer = 0;
    const schedule = () => { clearTimeout(timer); timer = setTimeout(refresh, 150); };

    setOn(isOn());
    document.addEventListener('DOMContentLoaded', () => { mount(); schedule(); }, { once: true });
    window.addEventListener('load', schedule, { once: true });
    // MediaWiki keeps loading module styles after the page has loaded.
    document.addEventListener('load', (e) => { if (e.target.nodeName === 'LINK') schedule(); }, true);
    new MutationObserver((muts) => {
      for (const m of muts) for (const n of m.addedNodes) {
        if (n !== style && (n.nodeName === 'STYLE' || n.nodeName === 'LINK')) return schedule();
      }
    }).observe(root, { childList: true, subtree: true });

    // ---- the "Tasteful OLED" option in each Color group ----
    // Desktop has one group in the Appearance menu. The mobile site can show two (the menu and
    // the Settings page) that reuse the same ids, so every group is handled on its own.
    const GROUP = 'skin-client-pref-skin-theme-group';
    const VALUE = 'tasteful-oled';
    const inputs = new Set();
    let count = 0;
    const sync = () => { if (isOn()) for (const i of inputs) i.checked = true; };
    const addOption = (form) => {
      if (form.querySelector('input[value="' + VALUE + '"]')) return;
      const night = form.querySelector('input[name="' + GROUP + '"][value="night"]');
      const template = night && night.closest('.cdx-radio');
      if (!template) return;

      const item = template.cloneNode(true);
      const input = item.querySelector('input');
      input.id = 'skin-client-pref-skin-theme-value-' + VALUE + (count++ ? '-' + count : '');
      input.value = VALUE;
      input.removeAttribute('data-event-name');
      input.checked = false;
      const label = item.querySelector('label');
      label.htmlFor = input.id;
      (label.querySelector('.cdx-label__label__text') || label).textContent = 'Tasteful OLED';
      const radios = form.querySelectorAll('.cdx-radio');
      radios[radios.length - 1].after(item);
      inputs.add(input);

      // Picking it: only this script reacts, the wiki's handlers never see the event.
      input.addEventListener('change', (e) => {
        e.stopImmediatePropagation();
        if (!input.checked) return;
        save(true);
        setOn(true);
        sync();
      });
      input.addEventListener('click', (e) => e.stopPropagation());
      // Picking any of the wiki's own options turns it off, before the wiki applies it.
      form.addEventListener('change', (e) => {
        if (e.target === input || e.target.name !== GROUP) return;
        save(false);
        setOn(false);
        for (const i of inputs) i.checked = false;
      }, true);

      sync();
      // The wiki checks its own radio once its preferences script has run.
      setTimeout(sync, 0);
      setTimeout(sync, 500);
    };
    const scan = () => {
      for (const night of document.querySelectorAll('input[name="' + GROUP + '"][value="night"]')) {
        const form = night.closest('form') || night.closest('.cdx-radio')?.parentNode;
        if (form) addOption(form);
      }
    };
    const start = () => {
      scan();
      new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
    };
    if (document.body) start();
    else document.addEventListener('DOMContentLoaded', start, { once: true });
  },
};
