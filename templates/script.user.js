// ==UserScript==
// @name         APP_NAME OLED (Tasteful OLED)
// @namespace    https://github.com/TastefulOLED/Tasteful-OLED
// @version      0.1.0
// @description  OLED friendly APP_NAME theme. APP_NAME's own colors, brought close to black, with layered surfaces and soft contrast.
// @author       Tasteful OLED
// @license      MIT
// @match        https://example.com/*
// @run-at       document-start
// @grant        GM_addStyle
// @homepageURL  https://github.com/TastefulOLED/Tasteful-OLED/tree/main/scripts/app-slug
// @supportURL   https://github.com/TastefulOLED/Tasteful-OLED/issues
// @updateURL    https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/scripts/app-slug/app-slug.user.js
// @downloadURL  https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/scripts/app-slug/app-slug.user.js
// ==/UserScript==

(function () {
  'use strict';

  // Tasteful OLED scale
  const css = `
    :root {
      /* The hue and saturation of the app's own dark background.
         Read them from the app's dark theme in DevTools. 0 and 0% give a neutral near-black. */
      --to-hue: 0;
      --to-sat: 0%;

      --to-bg: hsl(var(--to-hue) var(--to-sat) 3%);
      --to-surface-1: hsl(var(--to-hue) var(--to-sat) 6%);
      --to-surface-2: hsl(var(--to-hue) var(--to-sat) 9%);
      --to-surface-3: hsl(var(--to-hue) var(--to-sat) 12%);
      --to-surface-4: hsl(var(--to-hue) var(--to-sat) 15%);
      --to-border: rgba(255, 255, 255, 0.08);
      --to-text: #e6e6e6;
      --to-text-muted: #a3a3a3;
      --to-text-faint: #737373;
    }
  `;

  GM_addStyle(css);

  // Put JavaScript here only for what CSS can't do,
  // such as forcing the app's dark mode on before the page renders.
})();
