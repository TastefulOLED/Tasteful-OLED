/*
 * APP_NAME
 * How it works: what the theme changes, and what it leaves alone.
 */
export default {
  name: 'APP_NAME',
  // URL patterns for the userscript header. Use match for normal sites, and include
  // for patterns @match can't express, such as ports or IP ranges.
  match: [
    'https://example.com/*',
  ],
  include: [],
  exclude: [],
  // Hosts this site's code requests with GM_xmlhttpRequest.
  connect: [],
  // GM_* functions this site's code uses.
  grant: [],
  // Runs at document-start on every page the header matches.
  // Return true only for this site's pages.
  test: (u) => u.hostname === 'example.com',
  run() {
    const style = document.createElement('style');
    style.id = 'tasteful-oled-app-slug';
    style.textContent = `
      :root {
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  },
};
