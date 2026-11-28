/*
 * How it works
 * - Source: Radarr's dark theme from GitHub (Radarr/Radarr develop, frontend/src/Styles/Themes/dark.js).
 * - Only surfaces move: opaque, neutral (OKLCH chroma < 0.04) background colours darker than
 *   L 70%. Text, borders, brand/accent colours, coloured buttons, alerts, overlays and the
 *   scrollbar keep the exact dark-theme values the app ships.
 * - Each surface is converted to OKLCH and its lightness is lowered by the same amount, dL.
 *   The shift is done on Lr (OKLab L with Ottosson's toe, perceptually even near black, as in
 *   Okhsl); a plain L shift would crush every dark surface to #000-#020202. dL is chosen so the
 *   darkest surface lands exactly on L = 0 (pure black). Chroma and hue are kept;
 *   where a darker colour no longer fits in sRGB, only its chroma is reduced. Alpha is kept.
 * - dL = 14.02% Lr: the darkest colour is pageBackground #202020, which becomes black;
 *   e.g. sidebar/header #2a2a2a -> #060606, cards and inputs #333 -> #111, hover #444 -> #232323.
 * - Runs on port 7878 on localhost and LAN addresses only. Before anything is applied it checks
 *   the page is Radarr: <meta name="description" content="Radarr"> plus the
 *   window.Radarr bootstrap object (or its inline script). Otherwise it does nothing.
 * - The overrides are !important custom properties, so they win over the variables the app sets
 *   itself, whichever theme (dark/light/auto) is chosen in Settings > UI.
 */
export default {
  name: 'Radarr',
  match: [],
  include: [
    '*://localhost:7878/*',
    '*://127.0.0.1:7878/*',
    '*://[::1]:7878/*',
    '*://*.localhost:7878/*',
    '*://10.*:7878/*',
    '*://172.*:7878/*',
    '*://192.168.*:7878/*',
    '*://169.254.*:7878/*',
    '*://[fd*:7878/*',
    '*://[fe80*:7878/*',
    '*://*.local:7878/*',
    '*://*.lan:7878/*',
    '*://*.home.arpa:7878/*',
    '*://*.internal:7878/*',
  ],
  exclude: [],
  connect: [],
  grant: [
    'unsafeWindow',
  ],
  test: (u) => u.port === '7878',
  run() {

    const SERVICE = 'Radarr';
    const PORT = '7878';
    const THEME_COLOR = '#060606'; // browser UI colour (page header)

    // ---- 1. host/port gate (mirrors the @include list) ----
    const isLocalOrLan = (h) => {
      h = h.replace(/^\[|\]$/g, '').toLowerCase();
      if (h === 'localhost' || h.endsWith('.localhost') || h === '::1') return true;
      if (/\.(local|lan|home\.arpa|internal)$/.test(h)) return true;
      if (/^f[cd][0-9a-f]{0,2}:/.test(h) || /^fe[89ab][0-9a-f]?:/.test(h)) return true; // IPv6 ULA / link-local
      const m = /^(\d{1,3})\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/.exec(h);
      if (!m) return false;
      const a = +m[1], b = +m[2];
      return a === 127 || a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31) || (a === 169 && b === 254);
    };
    if (location.port !== PORT || !isLocalOrLan(location.hostname)) return;

    // ---- 2. theme ----
    const CSS = `
    :root {
      --textColor: #ccc !important;
      --defaultColor: #ccc !important;
      --disabledColor: #999 !important;
      --dimColor: #555 !important;
      --black: #000 !important;
      --white: #fff !important;
      --offWhite: #f5f7fa !important;
      --primaryColor: #5d9cec !important;
      --selectedColor: #f9be03 !important;
      --successColor: #00853d !important;
      --dangerColor: #f05050 !important;
      --warningColor: #ffa500 !important;
      --infoColor: #5d9cec !important;
      --queueColor: #7a43b6 !important;
      --purple: #7a43b6 !important;
      --pink: #ff69b4 !important;
      --radarrYellow: #ffc230 !important;
      --helpTextColor: #909293 !important;
      --darkGray: #888 !important;
      --gray: #adadad !important;
      --lightGray: #ddd !important;
      --mediumGray: #999 !important;
      --themeBlue: #ffc230 !important;
      --themeAlternateYellow: #2193b5 !important;
      --themeRed: #c4273c !important;
      --themeDarkColor: #494949 !important;
      --themeLightColor: #595959 !important;
      --pageBackground: oklch(0% 0 0) !important; /* #202020 (surface, lowered) */
      --pageFooterBackgroud: rgba(0, 0, 0, .25) !important;
      --torrentColor: #00853d !important;
      --usenetColor: #17b1d9 !important;
      --inverseLabelColor: #ddd !important;
      --inverseLabelTextColor: #333 !important;
      --disabledLabelColor: #838383 !important;
      --infoTextColor: #fff !important;
      --defaultLinkHoverColor: #fff !important;
      --linkColor: #5d9cec !important;
      --linkHoverColor: #1b72e2 !important;
      --pageHeaderBackgroundColor: oklch(12.42% 0 0) !important; /* #2a2a2a (surface, lowered) */
      --sidebarColor: #e1e2e3 !important;
      --sidebarBackgroundColor: oklch(12.42% 0 0) !important; /* #2a2a2a (surface, lowered) */
      --sidebarActiveBackgroundColor: oklch(17.86% 0 0) !important; /* #333333 (surface, lowered) */
      --toolbarColor: #e1e2e3 !important;
      --toolbarBackgroundColor: oklch(9.05% 0 0) !important; /* #262626 (surface, lowered) */
      --toolbarMenuItemBackgroundColor: oklch(16.24% 0 0) !important; /* #303030 (surface, lowered) */
      --toolbarMenuItemHoverBackgroundColor: oklch(30.82% 0 0) !important; /* #515151 (surface, lowered) */
      --toolbarLabelColor: #e1e2e3 !important;
      --borderColor: #858585 !important;
      --inputBorderColor: #dde6e9 !important;
      --inputBoxShadowColor: rgba(0, 0, 0, 0.075) !important;
      --inputFocusBorderColor: #66afe9 !important;
      --inputFocusBoxShadowColor: rgba(102, 175, 233, 0.6) !important;
      --inputErrorBorderColor: #f05050 !important;
      --inputErrorBoxShadowColor: rgba(240, 80, 80, 0.6) !important;
      --inputWarningBorderColor: #ffa500 !important;
      --inputWarningBoxShadowColor: rgba(255, 165, 0, 0.6) !important;
      --colorImpairedGradient: #707070 !important;
      --colorImpairedGradientDark: #424242 !important;
      --colorImpairedDangerGradient: #d84848 !important;
      --colorImpairedWarningGradient: #e59400 !important;
      --colorImpairedPrimaryGradient: #538cd4 !important;
      --colorImpairedGrayGradient: #9b9b9b !important;
      --defaultButtonTextColor: #eee !important;
      --defaultBackgroundColor: oklch(17.86% 0 0) !important; /* #333 (surface, lowered) */
      --defaultBorderColor: #393f45 !important;
      --defaultHoverBackgroundColor: oklch(25.62% 0 0) !important; /* #444 (surface, lowered) */
      --defaultHoverBorderColor: #5a6265 !important;
      --primaryBackgroundColor: #5d9cec !important;
      --primaryBorderColor: #5899eb !important;
      --primaryHoverBackgroundColor: #4b91ea !important;
      --primaryHoverBorderColor: #3483e7 !important;
      --successBackgroundColor: #27c24c !important;
      --successBorderColor: #26be4a !important;
      --successHoverBackgroundColor: #24b145 !important;
      --successHoverBorderColor: #1f9c3d !important;
      --warningBackgroundColor: #ff902b !important;
      --warningBorderColor: #ff8d26 !important;
      --warningHoverBackgroundColor: #ff8517 !important;
      --warningHoverBorderColor: #fc7800 !important;
      --dangerBackgroundColor: #f05050 !important;
      --dangerBorderColor: #f04b4b !important;
      --dangerHoverBackgroundColor: #ee3d3d !important;
      --dangerHoverBorderColor: #ec2626 !important;
      --iconButtonDisabledColor: #7a7a7a !important;
      --iconButtonHoverColor: #666 !important;
      --iconButtonHoverLightColor: #ccc !important;
      --modalBackdropBackgroundColor: rgba(0, 0, 0, 0.6) !important;
      --modalBackgroundColor: oklch(12.42% 0 0) !important; /* #2a2a2a (surface, lowered) */
      --modalCloseButtonHoverColor: #888 !important;
      --menuItemColor: #e1e2e3 !important;
      --menuItemHoverColor: #ffc230 !important;
      --menuItemHoverBackgroundColor: oklch(36.45% 0 0) !important; /* #606060 (surface, lowered) */
      --toobarButtonHoverColor: #ffc230 !important;
      --toobarButtonSelectedColor: #ffc230 !important;
      --scrollbarBackgroundColor: #707070 !important;
      --scrollbarHoverBackgroundColor: #606060 !important;
      --cardBackgroundColor: oklch(17.86% 0 0) !important; /* #333333 (surface, lowered) */
      --cardShadowColor: #111 !important;
      --cardAlternateBackgroundColor: oklch(17.86% 0 0) !important; /* #333333 (surface, lowered) */
      --cardCenterBackgroundColor: oklch(12.42% 0 0) !important; /* #2a2a2a (surface, lowered) */
      --alertDangerBorderColor: #a94442 !important;
      --alertDangerBackgroundColor: rgba(255,0,0,0.1) !important;
      --alertDangerColor: #ccc !important;
      --alertInfoBorderColor: #31708f !important;
      --alertInfoBackgroundColor: rgba(0,0,255,0.1) !important;
      --alertInfoColor: #ccc !important;
      --alertSuccessBorderColor: #3c763d !important;
      --alertSuccessBackgroundColor: rgba(0,255,0,0.1) !important;
      --alertSuccessColor: #ccc !important;
      --alertWarningBorderColor: #8a6d3b !important;
      --alertWarningBackgroundColor: rgba(255,255,0,0.1) !important;
      --alertWarningColor: #ccc !important;
      --sliderAccentColor: #5d9cec !important;
      --inputBackgroundColor: oklch(17.86% 0 0) !important; /* #333 (surface, lowered) */
      --inputReadOnlyBackgroundColor: oklch(4.01% 0 0) !important; /* #222 (surface, lowered) */
      --inputHoverBackgroundColor: rgba(255, 255, 255, 0.20) !important;
      --inputSelectedBackgroundColor: rgba(255, 255, 255, 0.05) !important;
      --advancedFormLabelColor: #ff902b !important;
      --disabledCheckInputColor: #ddd !important;
      --disabledInputColor: #808080 !important;
      --popoverTitleBackgroundColor: oklch(24.79% 0 0) !important; /* #424242 (surface, lowered) */
      --popoverTitleBorderColor: #2a2a2a !important;
      --popoverBodyBackgroundColor: oklch(12.42% 0 0) !important; /* #2a2a2a (surface, lowered) */
      --popoverShadowColor: rgba(0, 0, 0, 0.2) !important;
      --popoverArrowBorderColor: #2a2a2a !important;
      --popoverTitleBackgroundInverseColor: oklch(33.86% 0 0) !important; /* #595959 (surface, lowered) */
      --popoverTitleBorderInverseColor: #707070 !important;
      --popoverShadowInverseColor: rgba(0, 0, 0, 0.2) !important;
      --popoverArrowBorderInverseColor: rgba(58, 63, 81, 0.75) !important;
      --calendarTodayBackgroundColor: oklch(23.07% 0 0) !important; /* #3e3e3e (surface, lowered) */
      --calendarBackgroundColor: oklch(12.42% 0 0) !important; /* #2a2a2a (surface, lowered) */
      --calendarBorderColor: #393f45 !important;
      --calendarTextDim: #eee !important;
      --calendarTextDimAlternate: #fff !important;
      --calendarFullColorFilter: grayscale(90%) contrast(200%) saturate(50%) !important;
      --tableRowHoverBackgroundColor: rgba(255, 255, 255, 0.08) !important;
      --addMovieBackgroundColor: oklch(12.42% 0 0) !important; /* #2a2a2a (surface, lowered) */
      --movieBackgroundColor: oklch(12.42% 0 0) !important; /* #2a2a2a (surface, lowered) */
      --searchIconContainerBackgroundColor: oklch(13.13% 0 0) !important; /* #2b2b2b (surface, lowered) */
      --progressBarFrontTextColor: #fff !important;
      --progressBarBackTextColor: #fff !important;
      --progressBarBackgroundColor: oklch(42.38% 0.0025 17.23) !important; /* #727070 (surface, lowered) */
      --logEventsBackgroundColor: oklch(12.42% 0 0) !important; /* #2a2a2a (surface, lowered) */
      color-scheme: dark !important;
    }
  `;

    // ---- 3. identity check, then apply ----
    const pageWin = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
    const isService = () => {
      const desc = document.querySelector('meta[name="description"]');
      if (!desc || desc.getAttribute('content') !== SERVICE) return false;
      const boot = pageWin[SERVICE];
      if (boot && typeof boot === 'object' && 'urlBase' in boot) return true;
      const needle = 'window.' + SERVICE + ' =';
      return [...document.querySelectorAll('head script:not([src])')].some((s) => s.textContent.includes(needle));
    };

    const apply = () => {
      if (document.getElementById('oled-arr-theme')) return;
      const style = document.createElement('style');
      style.id = 'oled-arr-theme';
      style.textContent = CSS;
      (document.head || document.documentElement).appendChild(style);
      for (const name of ['theme-color', 'msapplication-navbutton-color']) {
        const m = document.querySelector('meta[name="' + name + '"]');
        if (m) m.setAttribute('content', THEME_COLOR);
      }
    };

    // <title> comes right after the bootstrap script in <head>, so once it exists the
    // check can run, before <body> (and the app) is parsed: no flash of the old theme.
    let done = false;
    const check = () => {
      if (done) return;
      if (!document.querySelector('head > title') && document.readyState === 'loading') return;
      done = true;
      obs.disconnect();
      if (isService()) apply();
    };
    const obs = new MutationObserver(check);
    obs.observe(document, { childList: true, subtree: true });
    document.addEventListener('DOMContentLoaded', check, { once: true });
    check();
  },
};
