/*
 * How it works
 * - Source: Sonarr's dark theme from GitHub (v4: Sonarr/Sonarr main, frontend/src/Styles/Themes/dark.js; v5: develop, frontend/src/Styles/Themes/themes.css [data-theme=dark]).
 * - Only surfaces move: opaque, neutral (OKLCH chroma < 0.04) background colours darker than
 *   L 70%. Text, borders, brand/accent colours, coloured buttons, alerts, overlays and the
 *   scrollbar keep the exact dark-theme values the app ships.
 * - Each surface is converted to OKLCH and its lightness is lowered by the same amount, dL.
 *   The shift is done on Lr (OKLab L with Ottosson's toe, perceptually even near black, as in
 *   Okhsl); a plain L shift would crush every dark surface to #000-#020202. dL is chosen so the
 *   darkest surface lands exactly on L = 0 (pure black). Chroma and hue are kept;
 *   where a darker colour no longer fits in sRGB, only its chroma is reduced. Alpha is kept.
 * - Sonarr v4 (no data-theme attribute on <html>): dL = 14.02% Lr: the darkest colour is pageBackground #202020, which becomes black;
 *   e.g. sidebar/header #2a2a2a -> #060606, cards and inputs #333 -> #111, hover #444 -> #232323.
 * - Sonarr v5 (sets data-theme on <html>): dL = 9.91%: the darkest surface is --sidebarBackgroundColor oklch(20% 0.015 260), now black;
 *   page (--paper) -> #03050a, cards -> #0f141a, menus/hover -> #1a1e25.
 *   v5 values built from var() (e.g. --pageBackground: var(--paper)) follow the shifted surfaces.
 * - Runs on port 8989 on localhost and LAN addresses only. Before anything is applied it checks
 *   the page is Sonarr: <meta name="description" content="Sonarr"> plus the
 *   window.Sonarr bootstrap object (or its inline script). Otherwise it does nothing.
 * - The overrides are !important custom properties, so they win over the variables the app sets
 *   itself, whichever theme (dark/light/auto) is chosen in Settings > UI.
 */
export default {
  name: 'Sonarr',
  match: [],
  include: [
    '*://localhost:8989/*',
    '*://127.0.0.1:8989/*',
    '*://[::1]:8989/*',
    '*://*.localhost:8989/*',
    '*://10.*:8989/*',
    '*://172.*:8989/*',
    '*://192.168.*:8989/*',
    '*://169.254.*:8989/*',
    '*://[fd*:8989/*',
    '*://[fe80*:8989/*',
    '*://*.local:8989/*',
    '*://*.lan:8989/*',
    '*://*.home.arpa:8989/*',
    '*://*.internal:8989/*',
  ],
  exclude: [],
  connect: [],
  grant: [
    'unsafeWindow',
  ],
  test: (u) => u.port === '8989',
  run() {

    const SERVICE = 'Sonarr';
    const PORT = '8989';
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
    :root:not([data-theme]) {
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
      --purple: #7a43b6 !important;
      --pink: #ff69b4 !important;
      --sonarrBlue: #35c5f4 !important;
      --helpTextColor: #909293 !important;
      --darkGray: #888 !important;
      --gray: #adadad !important;
      --lightGray: #ddd !important;
      --mediumGray: #999 !important;
      --themeBlue: #35c5f4 !important;
      --themeAlternateBlue: #2193b5 !important;
      --themeRed: #c4273c !important;
      --themeDarkColor: #494949 !important;
      --themeLightColor: #595959 !important;
      --pageBackground: oklch(0% 0 0) !important; /* #202020 (surface, lowered) */
      --pageFooterBackground: rgba(0, 0, 0, .25) !important;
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
      --toolbarMenuItemBackgroundColor: oklch(17.86% 0 0) !important; /* #333 (surface, lowered) */
      --toolbarMenuItemHoverBackgroundColor: oklch(24.36% 0 0) !important; /* #414141 (surface, lowered) */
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
      --menuItemHoverColor: #35c5f4 !important;
      --menuItemHoverBackgroundColor: oklch(36.45% 0 0) !important; /* #606060 (surface, lowered) */
      --toobarButtonHoverColor: #35c5f4 !important;
      --toobarButtonSelectedColor: #35c5f4 !important;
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
      --addSeriesBackgroundColor: oklch(12.42% 0 0) !important; /* #2a2a2a (surface, lowered) */
      --seriesBackgroundColor: oklch(12.42% 0 0) !important; /* #2a2a2a (surface, lowered) */
      --searchIconContainerBackgroundColor: oklch(13.13% 0 0) !important; /* #2b2b2b (surface, lowered) */
      --collapseButtonBackgroundColor: oklch(12.42% 0 0) !important; /* #2a2a2a (surface, lowered) */
      --seasonBackgroundColor: oklch(24.79% 0 0) !important; /* #424242 (surface, lowered) */
      --episodesBackgroundColor: oklch(12.42% 0 0) !important; /* #2a2a2a (surface, lowered) */
      --progressBarFrontTextColor: #fff !important;
      --progressBarBackTextColor: #fff !important;
      --progressBarBackgroundColor: oklch(42.38% 0.0025 17.23) !important; /* #727070 (surface, lowered) */
      --logEventsBackgroundColor: oklch(12.42% 0 0) !important; /* #2a2a2a (surface, lowered) */
      color-scheme: dark !important;
    }

    :root[data-theme] {
      --pageBackground: var(--paper) !important;
      --paper: oklch(11.57% 0.014 260) !important; /* oklch(24% 0.014 260) (surface, lowered) */
      --paperWarm: oklch(16.22% 0.014 260) !important; /* oklch(27% 0.014 260) (surface, lowered) */
      --paperCard: oklch(18.81% 0.015 260) !important; /* oklch(29% 0.015 260) (surface, lowered) */
      --hairline: oklch(36% 0.016 260) !important;
      --hairlineStrong: oklch(45% 0.017 260) !important;
      --ink: oklch(90% 0.007 260) !important;
      --inkSoft: oklch(82% 0.009 260) !important;
      --inkMuted: oklch(68% 0.011 260) !important;
      --inkFaint: oklch(53% 0.011 260) !important;
      --accent: oklch(82% 0.115 215) !important;
      --accentDeep: oklch(70% 0.130 215) !important;
      --accentGlow: oklch(85% 0.100 215) !important;
      --statusAiring: oklch(66% 0.105 195) !important;
      --statusUpcoming: oklch(82% 0.150 80) !important;
      --statusFinished: oklch(60% 0.008 260) !important;
      --statusHiatus: oklch(58% 0.008 260) !important;
      --statusMissing: oklch(62% 0.150 28) !important;
      --textColor: oklch(90% 0.007 260) !important;
      --defaultColor: oklch(90% 0.007 260) !important;
      --disabledColor: oklch(53% 0.011 260) !important;
      --dimColor: oklch(66% 0.011 260) !important;
      --black: oklch(18% 0.014 260) !important;
      --white: oklch(90% 0.007 260) !important;
      --offWhite: oklch(24% 0.014 260) !important;
      --primaryColor: oklch(82% 0.115 215) !important;
      --selectedColor: oklch(82% 0.115 215) !important;
      --successColor: oklch(66% 0.115 148) !important;
      --dangerColor: oklch(62% 0.150 28) !important;
      --warningColor: oklch(82% 0.150 80) !important;
      --infoColor: oklch(82% 0.115 215) !important;
      --purple: oklch(58% 0.190 305) !important;
      --pink: oklch(74% 0.180 0) !important;
      --sonarrBlue: oklch(82% 0.115 215) !important;
      --helpTextColor: oklch(66% 0.011 260) !important;
      --darkGray: oklch(53% 0.011 260) !important;
      --gray: oklch(66% 0.011 260) !important;
      --lightGray: oklch(36% 0.016 260) !important;
      --mediumGray: oklch(66% 0.011 260) !important;
      --themeBlue: oklch(82% 0.115 215) !important;
      --themeAlternateBlue: oklch(70% 0.130 215) !important;
      --themeRed: oklch(62% 0.150 28) !important;
      --themeDarkColor: oklch(27% 0.014 260) !important;
      --pageFooterBackground: oklch(0% 0 0 / 0.25) !important;
      --torrentColor: oklch(74% 0.135 175) !important;
      --usenetColor: oklch(70% 0.150 265) !important;
      --inverseLabelColor: oklch(36% 0.016 260) !important;
      --inverseLabelTextColor: oklch(90% 0.007 260) !important;
      --disabledLabelColor: oklch(53% 0.011 260) !important;
      --infoTextColor: oklch(90% 0.007 260) !important;
      --defaultLinkHoverColor: oklch(90% 0.007 260) !important;
      --linkColor: oklch(74% 0.125 215) !important;
      --linkHoverColor: oklch(88% 0.095 215) !important;
      --pageHeaderAccentColor: oklch(42% 0.085 228) !important;
      --pageHeaderBackgroundColor: var(--pageHeaderAccentColor) !important;
      --pageHeaderBackgroundImage: none !important;
      --pageHeaderBrandColor: oklch(97% 0.005 228) !important;
      --pageHeaderBorderColor: oklch(36% 0.075 228) !important;
      --pageHeaderColor: oklch(97% 0.005 228) !important;
      --pageHeaderMutedColor: oklch(97% 0.005 228 / 0.85) !important;
      --pageHeaderHoverBackgroundColor: oklch(100% 0 0 / 0.12) !important;
      --pageHeaderDonateColor: oklch(97% 0.005 228) !important;
      --pageHeaderSearchBorderColor: transparent !important;
      --pageHeaderSearchBackgroundColor: oklch(20% 0.015 260 / 0.4) !important;
      --pageHeaderSearchHoverBackgroundColor: oklch(20% 0.015 260 / 0.55) !important;
      --pageHeaderSearchFocusBackgroundColor: var(--searchInputFocusBackgroundColor) !important;
      --pageHeaderSearchFocusBorderColor: transparent !important;
      --pageHeaderSearchFocusPlaceholderColor: var(--inkFaint) !important;
      --sidebarColor: oklch(90% 0.007 260) !important;
      --sidebarBackgroundColor: oklch(0% 0 0) !important; /* oklch(20% 0.015 260) (surface, lowered) */
      --sidebarActiveBackgroundColor: oklch(18.81% 0.015 260) !important; /* oklch(29% 0.015 260) (surface, lowered) */
      --toolbarColor: oklch(90% 0.007 260) !important;
      --toolbarBackgroundColor: oklch(16.22% 0.014 260) !important; /* oklch(27% 0.014 260) (surface, lowered) */
      --toolbarMenuItemBackgroundColor: oklch(18.81% 0.015 260) !important; /* oklch(29% 0.015 260) (surface, lowered) */
      --toolbarMenuItemHoverBackgroundColor: oklch(23.48% 0.015 260) !important; /* oklch(33% 0.015 260) (surface, lowered) */
      --toolbarLabelColor: oklch(76% 0.011 260) !important;
      --borderColor: oklch(36% 0.016 260) !important;
      --inputBorderColor: oklch(45% 0.017 260) !important;
      --inputBoxShadowColor: oklch(0% 0 0 / 0.18) !important;
      --inputFocusBorderColor: oklch(82% 0.115 215) !important;
      --inputFocusBoxShadowColor: color-mix(in oklch, var(--accent) 18%, transparent) !important;
      --inputErrorBorderColor: oklch(62% 0.150 28) !important;
      --inputErrorBoxShadowColor: oklch(62% 0.150 28 / 0.18) !important;
      --inputWarningBorderColor: oklch(76% 0.120 65) !important;
      --inputWarningBoxShadowColor: oklch(76% 0.120 65 / 0.18) !important;
      --defaultButtonTextColor: oklch(90% 0.007 260) !important;
      --defaultBackgroundColor: oklch(18.81% 0.015 260) !important; /* oklch(29% 0.015 260) (surface, lowered) */
      --defaultBorderColor: oklch(45% 0.017 260) !important;
      --defaultHoverBackgroundColor: oklch(23.48% 0.015 260) !important; /* oklch(33% 0.015 260) (surface, lowered) */
      --defaultHoverBorderColor: oklch(82% 0.115 215) !important;
      --primaryBackgroundColor: oklch(30.98% 0.022 260) !important; /* oklch(40% 0.022 260) (surface, lowered) */
      --primaryBorderColor: oklch(40% 0.022 260) !important;
      --primaryButtonColor: oklch(96% 0.006 260) !important;
      --primaryHoverBackgroundColor: oklch(37.18% 0.022 260) !important; /* oklch(46% 0.022 260) (surface, lowered) */
      --primaryHoverBorderColor: oklch(46% 0.022 260) !important;
      --successBackgroundColor: oklch(66% 0.115 148) !important;
      --successBorderColor: oklch(66% 0.115 148) !important;
      --successHoverBackgroundColor: oklch(59% 0.100 148) !important;
      --successHoverBorderColor: oklch(54% 0.090 148) !important;
      --warningBackgroundColor: oklch(76% 0.120 65) !important;
      --warningBorderColor: oklch(76% 0.120 65) !important;
      --warningHoverBackgroundColor: oklch(70% 0.115 65) !important;
      --warningHoverBorderColor: oklch(64% 0.105 65) !important;
      --dangerBackgroundColor: oklch(62% 0.150 28) !important;
      --dangerBorderColor: oklch(62% 0.150 28) !important;
      --dangerHoverBackgroundColor: oklch(56% 0.135 28) !important;
      --dangerHoverBorderColor: oklch(52% 0.120 28) !important;
      --iconButtonDisabledColor: oklch(53% 0.011 260) !important;
      --iconButtonHoverColor: oklch(66% 0.011 260) !important;
      --iconButtonHoverLightColor: oklch(90% 0.007 260) !important;
      --modalBackdropBackgroundColor: oklch(0% 0 0 / 0.65) !important;
      --modalBackgroundColor: oklch(18.81% 0.015 260) !important; /* oklch(29% 0.015 260) (surface, lowered) */
      --modalCloseButtonHoverColor: oklch(66% 0.011 260) !important;
      --menuItemColor: oklch(90% 0.007 260) !important;
      --menuItemHoverColor: oklch(82% 0.115 215) !important;
      --menuItemHoverBackgroundColor: oklch(23.48% 0.015 260) !important; /* oklch(33% 0.015 260) (surface, lowered) */
      --toolbarButtonHoverColor: oklch(82% 0.115 215) !important;
      --scrollbarBackgroundColor: oklch(45% 0.017 260) !important;
      --scrollbarHoverBackgroundColor: oklch(53% 0.011 260) !important;
      --cardBackgroundColor: oklch(18.81% 0.015 260) !important; /* oklch(29% 0.015 260) (surface, lowered) */
      --cardShadowColor: oklch(0% 0 0 / 0.45) !important;
      --cardAlternateBackgroundColor: oklch(18.81% 0.015 260) !important; /* oklch(29% 0.015 260) (surface, lowered) */
      --cardCenterBackgroundColor: oklch(16.22% 0.014 260) !important; /* oklch(27% 0.014 260) (surface, lowered) */
      --alertDangerBorderColor: oklch(62% 0.150 28) !important;
      --alertDangerBackgroundColor: oklch(62% 0.150 28 / 0.10) !important;
      --alertDangerColor: oklch(90% 0.007 260) !important;
      --alertInfoBorderColor: oklch(82% 0.115 215) !important;
      --alertInfoBackgroundColor: color-mix(in oklch, var(--accent) 10%, transparent) !important;
      --alertInfoColor: oklch(90% 0.007 260) !important;
      --alertSuccessBorderColor: oklch(66% 0.115 148) !important;
      --alertSuccessBackgroundColor: oklch(66% 0.115 148 / 0.10) !important;
      --alertSuccessColor: oklch(90% 0.007 260) !important;
      --alertWarningBorderColor: oklch(76% 0.120 65) !important;
      --alertWarningBackgroundColor: oklch(76% 0.120 65 / 0.10) !important;
      --alertWarningColor: oklch(90% 0.007 260) !important;
      --sliderAccentColor: oklch(58% 0.105 218) !important;
      --inputBackgroundColor: oklch(16.22% 0.014 260) !important; /* oklch(27% 0.014 260) (surface, lowered) */
      --inputReadOnlyBackgroundColor: oklch(11.57% 0.014 260) !important; /* oklch(24% 0.014 260) (surface, lowered) */
      --inputHoverBackgroundColor: oklch(18.81% 0.015 260) !important; /* oklch(29% 0.015 260) (surface, lowered) */
      --searchInputBackgroundColor: oklch(16.22% 0.014 260) !important; /* oklch(27% 0.014 260) (surface, lowered) */
      --searchInputFocusBackgroundColor: oklch(22.35% 0.015 260) !important; /* oklch(32% 0.015 260) (surface, lowered) */
      --inputSelectedBackgroundColor: color-mix(in oklch, var(--accent) 6%, transparent) !important;
      --advancedFormLabelColor: oklch(76% 0.120 65) !important;
      --disabledCheckInputColor: oklch(45% 0.017 260) !important;
      --disabledInputColor: oklch(53% 0.011 260) !important;
      --popoverTitleBackgroundColor: oklch(23.48% 0.015 260) !important; /* oklch(33% 0.015 260) (surface, lowered) */
      --popoverTitleBorderColor: oklch(36% 0.016 260) !important;
      --popoverBodyBackgroundColor: oklch(18.81% 0.015 260) !important; /* oklch(29% 0.015 260) (surface, lowered) */
      --popoverShadowColor: oklch(0% 0 0 / 0.32) !important;
      --popoverTitleBackgroundInverseColor: oklch(90% 0.007 260) !important;
      --popoverTitleBorderInverseColor: oklch(66% 0.011 260) !important;
      --popoverShadowInverseColor: oklch(0% 0 0 / 0.32) !important;
      --calendarTodayBackgroundColor: var(--paperWarm) !important;
      --calendarTodayColor: var(--accent) !important;
      --calendarDownloadedColor: oklch(66% 0.115 148) !important;
      --calendarOnAirColor: oklch(78% 0.135 86) !important;
      --calendarMissingColor: oklch(60% 0.165 22) !important;
      --calendarUnairedColor: oklch(66% 0.085 255) !important;
      --calendarBackgroundColor: oklch(16.22% 0.014 260) !important; /* oklch(27% 0.014 260) (surface, lowered) */
      --calendarBorderColor: oklch(36% 0.016 260) !important;
      --calendarTextDim: oklch(66% 0.011 260) !important;
      --calendarTextDimAlternate: oklch(90% 0.007 260) !important;
      --calendarFullColorFilter: saturate(0.9) contrast(1.05) brightness(0.92) !important;
      --colorImpairedGradient: oklch(33% 0.015 260) !important;
      --calendarColorImpairedFullColorGradient: oklch(97% 0.002 247 / 0.07) !important;
      --tableRowHoverBackgroundColor: oklch(100% 0 0 / 0.04) !important;
      --addSeriesBackgroundColor: oklch(16.22% 0.014 260) !important; /* oklch(27% 0.014 260) (surface, lowered) */
      --seriesBackgroundColor: oklch(16.22% 0.014 260) !important; /* oklch(27% 0.014 260) (surface, lowered) */
      --searchIconContainerBackgroundColor: oklch(16.22% 0.014 260) !important; /* oklch(27% 0.014 260) (surface, lowered) */
      --collapseButtonBackgroundColor: oklch(16.22% 0.014 260) !important; /* oklch(27% 0.014 260) (surface, lowered) */
      --seasonBackgroundColor: oklch(18.81% 0.015 260) !important; /* oklch(29% 0.015 260) (surface, lowered) */
      --episodesBackgroundColor: oklch(16.22% 0.014 260) !important; /* oklch(27% 0.014 260) (surface, lowered) */
      --progressBarFrontTextColor: oklch(90% 0.007 260) !important;
      --progressBarBackTextColor: oklch(90% 0.007 260) !important;
      --progressBarBackgroundColor: oklch(26.76% 0.016 260) !important; /* oklch(36% 0.016 260) (surface, lowered) */
      --progressBarPrimaryColor: color-mix(in oklab, var(--accent) 80%, oklch(0% 0 0)) !important;
      --progressBarSuccessColor: color-mix(in oklab, var(--successColor) 80%, oklch(0% 0 0)) !important;
      --progressBarDangerColor: color-mix(in oklab, var(--dangerColor) 80%, oklch(0% 0 0)) !important;
      --progressBarWarningColor: color-mix(in oklab, var(--warningColor) 80%, oklch(0% 0 0)) !important;
      --logEventsBackgroundColor: oklch(16.22% 0.014 260) !important; /* oklch(27% 0.014 260) (surface, lowered) */
      --shadowChip: 0 1px 4px oklch(0% 0 0 / 0.45) !important;
      --shadowDropdown: 0 12px 32px -12px oklch(0% 0 0 / 0.65), 0 2px 8px -2px oklch(0% 0 0 / 0.35) !important;
      --shadowSidebar: 0 24px 60px -16px oklch(0% 0 0 / 0.65) !important;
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
