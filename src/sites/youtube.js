/*
 * How it works
 * - Every neutral dark surface in YouTube's dark theme is darkened by the same amount, so the
 *   base background lands on #000 and menus and cards stay a bit lighter (depth is kept).
 * - Translucent white overlays (chips, buttons, hover states, dividers) are dimmed to match.
 * - The "Ambient mode" glow behind the player is hidden.
 * - Only active while YouTube's dark theme is on.
 */
export default {
  name: 'YouTube',
  match: [
    'https://www.youtube.com/*',
    'https://m.youtube.com/*',
  ],
  include: [],
  exclude: [],
  connect: [],
  grant: [],
  test: (u) => u.hostname === 'www.youtube.com' || u.hostname === 'm.youtube.com',
  run() {

    // ---------- settings ----------
    const EXTRA = 8;            // extra darkening on top of "base -> black"

    const MAX_SURFACE = 0x50;   // only grays darker than this count as surfaces
    const GRAY_SPREAD = 12;     // max R/G/B difference to count as a neutral gray

    // Known YouTube dark-theme values, used right away at document-start so there
    // is no gray flash. The live values are re-read from the page afterwards.
    const KNOWN = {
      '--yt-spec-base-background': '#0f0f0f',
      '--yt-spec-raised-background': '#212121',
      '--yt-spec-menu-background': '#282828',
      '--yt-spec-general-background-a': '#181818',
      '--yt-spec-general-background-b': '#0f0f0f',
      '--yt-spec-general-background-c': '#030303',
      '--yt-spec-brand-background-solid': '#212121',
      '--yt-spec-brand-background-primary': 'rgba(33,33,33,0.98)',
      '--yt-spec-brand-background-secondary': 'rgba(33,33,33,0.95)',
      '--yt-sys-color-baseline--base-background': '#0f0f0f',
      '--yt-sys-color-baseline--raised-background': '#212121',
      '--yt-sys-color-baseline--menu-background': '#282828',
      '--yt-sys-color-baseline--surface-container': '#181818',
      '--yt-sys-color-baseline--general-background-a': '#181818',
      '--yt-sys-color-baseline--general-background-b': '#0f0f0f',
      '--yt-sys-color-baseline--brand-background-solid': '#212121',
      '--yt-live-chat-background-color': '#0f0f0f',
      '--yt-live-chat-header-background-color': '#282828',
      '--yt-live-chat-action-panel-background-color': '#282828',
    };

    const DARK = ['html[dark]', 'html[darker-dark-theme]'];
    const SCOPE = DARK.flatMap(d => [d, d + ' [dark]']).join(',\n');
    const on = sel => DARK.map(d => d + ' ' + sel).join(',\n');

    // ---------- colour helpers ----------
    function parseColor(v) {
      v = v.trim().toLowerCase();
      let m = v.match(/^#([0-9a-f]{3,8})$/);
      if (m) {
        let h = m[1];
        if (h.length === 3 || h.length === 4) h = [...h].map(c => c + c).join('');
        if (h.length !== 6 && h.length !== 8) return null;
        const n = i => parseInt(h.slice(i, i + 2), 16);
        return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) / 255 : 1 };
      }
      m = v.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/);
      if (m) {
        let a = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
        return { r: +m[1], g: +m[2], b: +m[3], a };
      }
      m = v.match(/^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%(?:[\s,/]+([\d.]+%?))?\s*\)$/);
      if (m) {
        const h = +m[1] / 360, s = +m[2] / 100, l = +m[3] / 100;
        const a = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
        const k = n => (n + h * 12) % 12, q = s * Math.min(l, 1 - l);
        const ch = n => Math.round(255 * (l - q * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
        return { r: ch(0), g: ch(8), b: ch(4), a };
      }
      return null;
    }

    const isSurface = c =>
      Math.max(c.r, c.g, c.b) <= MAX_SURFACE &&
      Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b) <= GRAY_SPREAD;

    function darken(c, offset) {
      const f = x => Math.max(0, Math.round(x - offset));
      return { r: f(c.r), g: f(c.g), b: f(c.b), a: c.a };
    }

    // translucent white layers YouTube puts over the background (chips, buttons,
    // description box, hover states, dividers) - dim them by the same amount
    const isOverlay = c =>
      Math.min(c.r, c.g, c.b) >= 0xd0 &&
      Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b) <= GRAY_SPREAD &&
      c.a > 0 && c.a <= 0.3;

    function dimOverlay(c, offset) {
      const level = 255 * c.a;  // how bright it looks on black
      const next = Math.max(level - offset, level * 0.45);
      return { r: c.r, g: c.g, b: c.b, a: next / 255 };
    }

    const fmt = c => c.a >= 1 ? 'rgb(' + c.r + ',' + c.g + ',' + c.b + ')'
                              : 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + +c.a.toFixed(3) + ')';

    // ---------- style elements ----------
    function makeStyle(id) {
      const s = document.createElement('style');
      s.id = id;
      (document.head || document.documentElement).appendChild(s);
      return s;
    }
    const varStyle = makeStyle('oled-black-vars');
    const fixStyle = makeStyle('oled-black-fixes');

    function buildVarCss(values) {
      // how far the base background is from black, plus a fixed extra darkening
      const offset = Math.max(...['r', 'g', 'b'].map(k => (values.base || { r: 15, g: 15, b: 15 })[k])) + EXTRA;
      const lines = [];
      for (const [name, raw] of values.map) {
        const c = parseColor(raw);
        if (!c) continue;
        if (isSurface(c)) lines.push('  ' + name + ': ' + fmt(darken(c, offset)) + ' !important;');
        else if (isOverlay(c)) lines.push('  ' + name + ': ' + fmt(dimOverlay(c, offset)) + ' !important;');
      }
      return SCOPE + ' {\n' + lines.join('\n') + '\n}';
    }

    function fixCss() {
      return [
        DARK.join(',\n') + ',\n' + on('body') + ',\n' + on('ytd-app') + ',\n' + on('ytd-browse') + ',\n' + on('ytd-watch-flexy') +
          ' { background-color: var(--yt-spec-base-background) !important; }',
        // frosted masthead / chip bar: keep the blur but tint it black
        on('#frosted-glass') + ',\n' + on('ytd-masthead #background') +
          ' { background: rgba(0,0,0,.85) !important; }',
        // Ambient mode glow behind the player
        on('#cinematics') + ',\n' + on('#cinematics-container') +
          ' { display: none !important; }',
      ].join('\n');
    }

    // ---------- reading the page's own variables ----------
    function scanRules(rules, names) {
      for (const rule of rules) {
        if (rule.style) {
          for (let i = 0; i < rule.style.length; i++) {
            const p = rule.style[i];
            if (p.startsWith('--')) names.add(p);
          }
        }
        if (rule.cssRules) scanRules(rule.cssRules, names);
      }
    }

    function readValues() {
      const names = new Set(Object.keys(KNOWN));
      const roots = [document.documentElement, document.querySelector('ytd-app')].filter(Boolean);
      const styles = roots.map(el => getComputedStyle(el));
      for (const cs of styles) for (let i = 0; i < cs.length; i++) if (cs[i].startsWith('--')) names.add(cs[i]);
      for (const sheet of document.styleSheets) {
        if (sheet.ownerNode === varStyle || sheet.ownerNode === fixStyle) continue;
        let rules;
        try { rules = sheet.cssRules; } catch (e) { continue; } // cross-origin sheet
        scanRules(rules, names);
      }
      const map = new Map();
      for (const n of names) {
        for (const cs of styles) {
          const v = cs.getPropertyValue(n).trim();
          if (v) { map.set(n, v); break; }
        }
      }
      const base = parseColor(map.get('--yt-spec-base-background') || map.get('--yt-sys-color-baseline--base-background') || '');
      return { map, base: base && isSurface(base) ? base : null };
    }

    // ---------- apply ----------
    let lastCss = '';
    function apply() {
      if (!varStyle.isConnected) (document.head || document.documentElement).appendChild(varStyle);
      if (!fixStyle.isConnected) (document.head || document.documentElement).appendChild(fixStyle);
      fixStyle.textContent = fixCss();

      // read the original values with our override switched off (no repaint happens in between)
      varStyle.media = 'not all';
      let values = readValues();
      varStyle.media = '';
      if (values.map.size === Object.keys(KNOWN).length && !document.querySelector('ytd-app, ytm-app')) {
        values = { map: new Map(Object.entries(KNOWN)), base: parseColor(KNOWN['--yt-spec-base-background']) };
      }
      // fill in anything the page did not define yet with the known defaults
      for (const [k, v] of Object.entries(KNOWN)) if (!values.map.has(k)) values.map.set(k, v);

      const css = buildVarCss(values);
      if (css !== lastCss) { varStyle.textContent = css; lastCss = css; }
    }

    let timer = 0;
    const schedule = () => { clearTimeout(timer); timer = setTimeout(apply, 150); };

    // immediate pass with known values (prevents a flash of gray)
    varStyle.textContent = lastCss = buildVarCss({
      map: new Map(Object.entries(KNOWN)),
      base: parseColor(KNOWN['--yt-spec-base-background']),
    });
    fixStyle.textContent = fixCss();

    // re-run when YouTube adds styles, toggles the theme, or navigates
    new MutationObserver(muts => {
      for (const m of muts) {
        if (m.type === 'attributes') return schedule();
        for (const n of m.addedNodes) if (n.nodeName === 'STYLE' || n.nodeName === 'LINK' || n.nodeName === 'HEAD') return schedule();
      }
    }).observe(document.documentElement, {
      attributes: true, attributeFilter: ['dark', 'darker-dark-theme'], childList: true, subtree: true,
    });
    schedule();
    // YouTube keeps loading styles after "load"; re-check a few times early on
    [1000, 3000, 6000, 12000].forEach(ms => setTimeout(apply, ms));
    document.addEventListener('DOMContentLoaded', schedule);
    window.addEventListener('load', schedule);
    window.addEventListener('yt-navigate-finish', schedule);
  },
};
