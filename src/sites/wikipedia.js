/*
 * Wikipedia and its sister sites
 * How it works
 * - Adds a "Tasteful OLED" option to the Color group of the Appearance menu, after Automatic,
 *   Light and Dark, on desktop and on the mobile site (menu and Settings page). The choice is
 *   kept in the userscript manager's storage, so picking it once turns it on for every
 *   language and every sister site. Picking any of Wikipedia's own options turns it off.
 * - Covers Wikipedia, Wiktionary, Wikiquote, Wikibooks, Wikisource, Wikinews, Wikiversity,
 *   Wikivoyage, Wikidata, Wikifunctions, MediaWiki.org, Wikimedia Commons, Meta-Wiki,
 *   Wikispecies, Incubator and the www.<project>.org portals.
 * - While it's on, the wiki's own Dark mode is used as the base (the html element is kept on
 *   "skin-theme-clientpref-night"), and the Codex color variables are set to the Dark mode
 *   palette below, with two changes:
 *   - Neutral surfaces (the --background-color-* grays) are darkened in OKLab lightness with
 *     Ottosson's toe, with the black point on the darkest surface (#101418), so the page is
 *     #000000 and panels, menus, inputs and hover states stay a step above it.
 *   - Blue-gray surfaces, borders and text become neutral gray at the same perceived
 *     lightness. Text, borders and dividers keep their lightness, so contrast never drops.
 * - Links, accent, status, diff and highlight colors stay exactly as Dark mode ships them,
 *   and images are left as Dark mode shows them.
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

    // ---- Dark mode (Codex night theme) palette, as the wikis ship it ----
    const NIGHT = {
      '--accent-color-base':                             '#36c',
      '--background-color-backdrop-dark':                'rgba(255,255,255,0.65)',
      '--background-color-backdrop-light':               'rgba(0,0,0,0.65)',
      '--background-color-base':                         '#101418',
      '--background-color-base-fixed':                   '#fff',
      '--background-color-button-quiet--active':         'rgba(0,24,73,0.082)',
      '--background-color-button-quiet--hover':          'rgba(0,24,73,0.027)',
      '--background-color-content-added':                '#233566',
      '--background-color-content-removed':              '#453217',
      '--background-color-destructive':                  '#bf3c2c',
      '--background-color-destructive--active':          '#612419',
      '--background-color-destructive--focus':           '#6485d1',
      '--background-color-destructive--hover':           '#9f3526',
      '--background-color-destructive-subtle':           '#3c1a13',
      '--background-color-destructive-subtle--active':   '#9f3526',
      '--background-color-destructive-subtle--hover':    '#612419',
      '--background-color-disabled':                     '#404244',
      '--background-color-disabled-subtle':              '#27292d',
      '--background-color-error':                        '#f54739',
      '--background-color-error--active':                '#bf3c2c',
      '--background-color-error--hover':                 '#d74032',
      '--background-color-error-subtle':                 '#3c1a13',
      '--background-color-error-subtle--active':         '#9f3526',
      '--background-color-error-subtle--hover':          '#612419',
      '--background-color-input-binary--checked':        '#36c',
      '--background-color-interactive':                  '#27292d',
      '--background-color-interactive--active':          '#54595d',
      '--background-color-interactive--hover':           '#404244',
      '--background-color-interactive-subtle':           '#202122',
      '--background-color-interactive-subtle--active':   '#404244',
      '--background-color-interactive-subtle--hover':    '#27292d',
      '--background-color-inverted':                     '#f8f9fa',
      '--background-color-neutral':                      '#27292d',
      '--background-color-neutral-subtle':               '#202122',
      '--background-color-notice-subtle':                '#27292d',
      '--background-color-option-blue':                  '#233566',
      '--background-color-option-green':                 '#153d31',
      '--background-color-option-lime':                  '#183f20',
      '--background-color-option-maroon':                '#512e2e',
      '--background-color-option-orange':                '#572c19',
      '--background-color-option-pink':                  '#4e2c40',
      '--background-color-option-purple':                '#353262',
      '--background-color-option-red':                   '#612419',
      '--background-color-option-yellow':                '#453217',
      '--background-color-progressive':                  '#36c',
      '--background-color-progressive--active':          '#233566',
      '--background-color-progressive--focus':           '#6485d1',
      '--background-color-progressive--hover':           '#3056a9',
      '--background-color-progressive-subtle':           '#1b223d',
      '--background-color-progressive-subtle--active':   '#3056a9',
      '--background-color-progressive-subtle--hover':    '#233566',
      '--background-color-success-subtle':               '#132821',
      '--background-color-tab-list-item-framed--active': 'rgba(255,255,255,0.65)',
      '--background-color-tab-list-item-framed--hover':  'rgba(255,255,255,0.3)',
      '--background-color-target-text':                  '#572c19',
      '--background-color-warning-subtle':               '#2d2212',
      '--border-color-base':                             '#72777d',
      '--border-color-content-added':                    '#233566',
      '--border-color-content-removed':                  '#987027',
      '--border-color-destructive':                      '#f54739',
      '--border-color-destructive--active':              '#fea898',
      '--border-color-destructive--focus':               '#6485d1',
      '--border-color-destructive--hover':               '#fd7865',
      '--border-color-disabled':                         '#54595d',
      '--border-color-divider':                          '#a2a9b1',
      '--border-color-emphasized':                       '#eaecf0',
      '--border-color-error':                            '#f54739',
      '--border-color-error--active':                    '#fea898',
      '--border-color-error--hover':                     '#fd7865',
      '--border-color-input--hover':                     '#72777d',
      '--border-color-input-binary':                     '#72777d',
      '--border-color-input-binary--active':             '#a6bbf5',
      '--border-color-input-binary--checked':            '#6485d1',
      '--border-color-input-binary--focus':              '#6485d1',
      '--border-color-input-binary--hover':              '#88a3e8',
      '--border-color-interactive':                      '#72777d',
      '--border-color-interactive--active':              '#c8ccd1',
      '--border-color-interactive--hover':               '#a2a9b1',
      '--border-color-inverted':                         '#101418',
      '--border-color-inverted-fixed':                   '#fff',
      '--border-color-muted':                            '#404244',
      '--border-color-notice':                           '#72777d',
      '--border-color-option-blue':                      '#6485d1',
      '--border-color-option-green':                     '#099979',
      '--border-color-option-lime':                      '#259948',
      '--border-color-option-maroon':                    '#b57775',
      '--border-color-option-orange':                    '#d46926',
      '--border-color-option-pink':                      '#b5739e',
      '--border-color-option-purple':                    '#8d7ebd',
      '--border-color-option-red':                       '#f54739',
      '--border-color-option-yellow':                    '#ab7f2a',
      '--border-color-progressive':                      '#6485d1',
      '--border-color-progressive--active':              '#a6bbf5',
      '--border-color-progressive--focus':               '#6485d1',
      '--border-color-progressive--hover':               '#88a3e8',
      '--border-color-subtle':                           '#54595d',
      '--border-color-success':                          '#099979',
      '--border-color-warning':                          '#ab7f2a',
      '--border-color-warning--active':                  '#edb537',
      '--border-color-warning--hover':                   '#ca982e',
      '--box-shadow-color-alpha-base':                   'rgba(0,0,0,0.87)',
      '--box-shadow-color-base':                         '#72777d',
      '--box-shadow-color-destructive--focus':           '#6485d1',
      '--box-shadow-color-inverted':                     '#000',
      '--box-shadow-color-progressive--active':          '#233566',
      '--box-shadow-color-progressive--focus':           '#6485d1',
      '--box-shadow-color-progressive-selected':         '#88a3e8',
      '--box-shadow-color-progressive-selected--active': '#b6d4fb',
      '--box-shadow-color-progressive-selected--hover':  '#a6bbf5',
      '--color-base':                                    '#eaecf0',
      '--color-base--hover':                             '#f8f9fa',
      '--color-base--subtle':                            '#a2a9b1',
      '--color-base-fixed':                              '#202122',
      '--color-content-added':                           '#80cdb3',
      '--color-content-removed':                         '#fd7865',
      '--color-destructive':                             '#fd7865',
      '--color-destructive--active':                     '#ffc8bd',
      '--color-destructive--focus':                      '#36c',
      '--color-destructive--hover':                      '#fea898',
      '--color-destructive--visited':                    '#c99391',
      '--color-destructive--visited--active':            '#e8cecd',
      '--color-destructive--visited--hover':             '#dcb5b3',
      '--color-disabled':                                '#54595d',
      '--color-disabled-emphasized':                     '#72777d',
      '--color-emphasized':                              '#f8f9fa',
      '--color-error':                                   '#fd7865',
      '--color-error--active':                           '#ffc8bd',
      '--color-error--hover':                            '#fea898',
      '--color-icon-error':                              '#f54739',
      '--color-icon-notice':                             '#72777d',
      '--color-icon-progressive':                        '#6485d1',
      '--color-icon-success':                            '#099979',
      '--color-icon-warning':                            '#ab7f2a',
      '--color-inverted':                                '#101418',
      '--color-inverted-fixed':                          '#fff',
      '--color-link':                                    '#88a3e8',
      '--color-link--active':                            '#b6d4fb',
      '--color-link--focus':                             '#36c',
      '--color-link--hover':                             '#a6bbf5',
      '--color-link--visited':                           '#a799cd',
      '--color-link--visited--active':                   '#d9d0e9',
      '--color-link--visited--hover':                    '#c5b9dd',
      '--color-link-red':                                '#fd7865',
      '--color-link-red--active':                        '#ffc8bd',
      '--color-link-red--focus':                         '#36c',
      '--color-link-red--hover':                         '#fea898',
      '--color-link-red--visited':                       '#c99391',
      '--color-link-red--visited--active':               '#e8cecd',
      '--color-link-red--visited--hover':                '#dcb5b3',
      '--color-neutral':                                 '#c8ccd1',
      '--color-notice':                                  '#a2a9b1',
      '--color-option-blue':                             '#88a3e8',
      '--color-option-green':                            '#2cb491',
      '--color-option-lime':                             '#5db26c',
      '--color-option-maroon':                           '#c99391',
      '--color-option-orange':                           '#f97f26',
      '--color-option-pink':                             '#c690b4',
      '--color-option-purple':                           '#a799cd',
      '--color-option-red':                              '#fd7865',
      '--color-option-yellow':                           '#ca982e',
      '--color-placeholder':                             '#72777d',
      '--color-progressive':                             '#88a3e8',
      '--color-progressive--active':                     '#b6d4fb',
      '--color-progressive--focus':                      '#36c',
      '--color-progressive--hover':                      '#a6bbf5',
      '--color-subtle':                                  '#a2a9b1',
      '--color-success':                                 '#2cb491',
      '--color-visited':                                 '#a799cd',
      '--color-visited--active':                         '#d9d0e9',
      '--color-visited--hover':                          '#c5b9dd',
      '--color-warning':                                 '#ca982e',
      '--outline-color-progressive--focus':              '#36c',
    };

    // ---- settings ----
    const KEY = 'wikipedia';                 // storage key, shared by every site above
    const CLASS = 'tasteful-oled';
    const KNEE = 0.02;                       // shoulder width of the soft clip (in Lr units)
    const isSurfaceVar = (k) =>
      (k.startsWith('--background-color-') && k !== '--background-color-inverted') ||
      k === '--border-color-inverted' || k === '--color-inverted';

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
    const isNeutral = (o) => o.C < 0.004 || (o.C < 0.035 && o.h > 215 && o.h < 275);
    const rgb = (hex) => {
      let h = hex.slice(1);
      if (h.length === 3) h = [...h].map((c) => c + c).join('');
      return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    };
    const gray = (g) => '#' + g.toString(16).padStart(2, '0').repeat(3);

    const BLACK_POINT = toe(oklab(...rgb(NIGHT['--background-color-base'])).L);
    function mapColor(name, value) {
      if (!/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(value)) return value;   // rgba overlays stay
      const o = oklab(...rgb(value));
      if (!isNeutral(o) || grayFromL(o.L) >= 250) return value;         // accents and whites stay
      let L = o.L;
      if (isSurfaceVar(name)) L = toeInv(knee(toe(L) - BLACK_POINT) / knee(1 - BLACK_POINT));
      return gray(grayFromL(L));
    }

    // ---- css ----
    const ON = 'html.' + CLASS;
    const buildCss = () => {
      let vars = '';
      for (const k in NIGHT) vars += '\n    ' + k + ': ' + mapColor(k, NIGHT[k]) + ' !important;';
      return `
  ${ON}, ${ON} body {${vars}
    color-scheme: dark;
  }
  ${ON}, ${ON} body { background-color: #000 !important; }
  ${ON} #mp-topbanner { background-color: var(--background-color-neutral-subtle) !important; }`;
    };

    // ---- the choice ----
    // Kept by the userscript manager, so it is shared by every domain above. A cookie on the
    // current domain is the fallback for managers without GM_getValue.
    const domain = location.hostname.split('.').slice(-2).join('.');
    const hasGM = typeof GM_getValue === 'function' && typeof GM_setValue === 'function';
    const isOn = () => hasGM
      ? GM_getValue(KEY, false) === true
      : document.cookie.split('; ').includes('tastefulOled=1');
    const save = (on) => {
      if (hasGM) GM_setValue(KEY, on);
      else document.cookie = 'tastefulOled=' + (on ? '1; max-age=31536000' : '; max-age=0') + '; domain=.' + domain + '; path=/; samesite=lax; secure';
    };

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
      if (THEME.test(root.className)) root.className = root.className.replace(THEME, 'skin-theme-clientpref-night');
    };
    new MutationObserver(enforce).observe(root, { attributes: true, attributeFilter: ['class'] });
    const setOn = (on) => {
      active = on;
      root.classList.toggle(CLASS, on);
      enforce();
    };

    // ---- inject ----
    const style = document.createElement('style');
    style.id = 'tasteful-oled-wikipedia';
    style.textContent = buildCss();
    const mount = () => {
      const parent = document.head || root;
      if (style.parentNode !== parent || parent.lastElementChild !== style) parent.appendChild(style);
    };
    mount();
    document.addEventListener('DOMContentLoaded', mount, { once: true });
    setOn(isOn());

    // ---- the "Tasteful OLED" option in each Color group ----
    // Desktop has one group in the Appearance menu. The mobile site can show two (the menu and
    // the Settings page) that reuse the same ids, so every group is handled on its own.
    const GROUP = 'skin-client-pref-skin-theme-group';
    const VALUE = 'tasteful-oled';
    const inputs = new Set();
    let count = 0;
    const sync = () => { const on = isOn(); for (const i of inputs) if (on) i.checked = true; };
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
