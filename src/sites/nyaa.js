/*
 * Nyaa
 * How it works
 * - Nyaa's own dark theme isn't used as a base. The theme always keeps Nyaa's plain
 *   Bootstrap sheet loaded (the "Dark Mode" toggle swaps in bootstrap-dark.min.css and adds
 *   body.dark, both are undone) and paints every component with its own palette on top.
 * - The accents come from the Nyaa favicon: its blue (#116ce2) is used as-is for buttons,
 *   the active page and focus rings. Links are a softer blue on the same hue, so they don't
 *   glow on black. Its navy (#08376f) marks text selection, search-term highlights and
 *   info notices.
 * - Every color is written in OKLCH. Grays have zero chroma and step evenly in OK
 *   lightness; each status color (blue, green, red, amber) keeps one hue for its
 *   background, border and text.
 * - The page is #000000. Navbar, panels, table header and menus are neutral grays a few
 *   steps above it, so the layout stays readable. Only accents and status colors have hue.
 * - Trusted (green) and remake (red) rows keep their meaning as dark, saturated green and
 *   red. Seeders stay green and leechers red, at brightness that reads on black.
 * - Category icons, avatars, and images in descriptions and comments are left alone.
 * - On by default. A "Tasteful OLED: Toggle" line next to Nyaa's own "Dark Mode: Toggle" in
 *   the footer turns it off and on; turning it off brings back the Light or Dark theme the
 *   site had. The Dark Mode line is hidden while the theme is on.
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
    const css = `
      :root {
        color-scheme: dark;
        --ny-bg: oklch(0 0 0);          /* page */
        --ny-sunken: oklch(0.13 0 0);      /* striped rows, inputs, code */
        --ny-surface: oklch(0.17 0 0);     /* navbar, panels, table header */
        --ny-raised: oklch(0.21 0 0);      /* menus, buttons, panel headings */
        --ny-hover: oklch(0.25 0 0);       /* hovered rows and menu items */
        --ny-active: oklch(0.30 0 0);      /* selected menu item */
        --ny-border: oklch(0.22 0 0);
        --ny-border-strong: oklch(0.28 0 0);
        --ny-text: oklch(0.89 0 0);
        --ny-text-strong: oklch(0.97 0 0);
        --ny-muted: oklch(0.65 0 0);
        --ny-link: oklch(0.74 0.09 258);
        --ny-link-hover: oklch(0.87 0.05 258);
        --ny-visited: oklch(0.64 0.05 270);
        --ny-accent: oklch(0.55 0.2 258);      /* favicon blue */
        --ny-accent-hover: oklch(0.61 0.19 258);
        --ny-navy: oklch(0.34 0.11 256);        /* favicon navy */
        --ny-green: oklch(0.8 0.2 150);
        --ny-red: oklch(0.7 0.19 24);
        --ny-amber: oklch(0.84 0.16 84);
        --ny-purple: oklch(0.72 0.18 306);
      }

      html, body, body.dark { background: var(--ny-bg) !important; color: var(--ny-text) !important; }
      ::selection { background: var(--ny-navy); color: oklch(1 0 0); }
      h1, h2, h3, h4, h5, h6, .h1, .h2, .h3, .h4, .h5, .h6, strong, b, dt, legend { color: var(--ny-text-strong) !important; }
      hr { border-top-color: var(--ny-border) !important; }
      legend { border-bottom-color: var(--ny-border) !important; }
      .text-muted, .help-block, small, .small { color: var(--ny-muted) !important; }
      .text-success { color: var(--ny-green) !important; }
      .text-danger { color: var(--ny-red) !important; }
      .text-warning { color: var(--ny-amber) !important; }
      .text-info { color: var(--ny-link) !important; }
      .text-primary { color: var(--ny-link) !important; }
      .text-purple, a.text-purple, a.text-purple:visited { color: var(--ny-purple) !important; }

      /* links */
      a, body.dark a, .btn-link { color: var(--ny-link) !important; }
      a:hover, a:focus, .btn-link:hover { color: var(--ny-link-hover) !important; }
      table.torrent-list tbody tr td a:visited, body.dark .torrent-list tbody tr td a:visited { color: var(--ny-visited) !important; }
      table.torrent-list tbody tr td a:visited:hover { color: var(--ny-link-hover) !important; }

      /* navbar */
      .navbar, .navbar-inverse, .navbar-default {
        background: var(--ny-surface) !important;
        border-color: var(--ny-border) !important;
        border-width: 0 0 1px !important;
      }
      .navbar .navbar-brand { color: var(--ny-text-strong) !important; }
      .navbar .navbar-brand:hover { color: var(--ny-link-hover) !important; }
      .navbar .navbar-nav > li > a, body.dark .navbar a { color: var(--ny-text) !important; }
      .navbar .navbar-nav > li > a:hover, .navbar .navbar-nav > li > a:focus { color: var(--ny-link-hover) !important; background: transparent !important; }
      .navbar .navbar-nav > .open > a, .navbar .navbar-nav > .open > a:hover, .navbar .navbar-nav > .open > a:focus,
      .navbar .navbar-nav > .active > a, .navbar .navbar-nav > .active > a:hover {
        background: var(--ny-raised) !important; color: var(--ny-text-strong) !important;
      }
      .navbar .navbar-toggle { border-color: var(--ny-border-strong) !important; background: transparent !important; }
      .navbar .navbar-toggle:hover, .navbar .navbar-toggle:focus { background: var(--ny-raised) !important; }
      .navbar .navbar-toggle .icon-bar { background: var(--ny-text) !important; }
      .navbar .navbar-collapse, .navbar .navbar-form { border-color: var(--ny-border) !important; box-shadow: none !important; }
      .navbar .caret { color: var(--ny-muted); }

      /* dropdown menus (navbar menus and bootstrap-select) */
      .dropdown-menu, .navbar .navbar-nav .open .dropdown-menu {
        background: var(--ny-raised) !important;
        border: 1px solid var(--ny-border-strong) !important;
        box-shadow: 0 8px 24px oklch(0 0 0 / 0.8) !important;
      }
      .dropdown-menu > li > a, .navbar .navbar-nav .open .dropdown-menu > li > a,
      .bootstrap-select .dropdown-menu li a, .dropdown-menu > li > a span.text { color: var(--ny-text) !important; }
      .dropdown-menu > li > a:hover, .dropdown-menu > li > a:focus,
      .bootstrap-select .dropdown-menu li a:hover, .bootstrap-select .dropdown-menu li a:focus {
        background: var(--ny-hover) !important; color: var(--ny-text-strong) !important;
      }
      .dropdown-menu > .active > a, .dropdown-menu > .active > a:hover, .dropdown-menu > .active > a:focus,
      .bootstrap-select .dropdown-menu li.selected a, .bootstrap-select .dropdown-menu li.active a {
        background: var(--ny-active) !important; color: oklch(1 0 0) !important;
      }
      .dropdown-menu .divider { background: var(--ny-border) !important; }
      .dropdown-header { color: var(--ny-muted) !important; }
      .bootstrap-select .dropdown-menu li.disabled a, .dropdown-menu > .disabled > a { color: var(--ny-muted) !important; background: transparent !important; }

      /* forms */
      .form-control, input[type="text"], input[type="password"], input[type="email"], input[type="search"],
      input[type="url"], input[type="number"], input[type="file"], textarea, select {
        background: var(--ny-sunken) !important;
        color: var(--ny-text) !important;
        border-color: var(--ny-border-strong) !important;
        box-shadow: none !important;
      }
      .form-control:focus, input:focus, textarea:focus, select:focus {
        border-color: var(--ny-accent) !important;
        box-shadow: 0 0 0 2px oklch(0.55 0.2 258 / 0.35) !important;
        outline: none !important;
      }
      .form-control::placeholder, input::placeholder, textarea::placeholder { color: oklch(0.52 0 0) !important; opacity: 1; }
      .form-control[disabled], .form-control[readonly], fieldset[disabled] .form-control { background: var(--ny-surface) !important; color: var(--ny-muted) !important; }
      select option { background: var(--ny-raised); color: var(--ny-text); }
      .input-group-addon { background: var(--ny-raised) !important; color: var(--ny-muted) !important; border-color: var(--ny-border-strong) !important; }
      #navFilter-criteria > .bootstrap-select:first-child { border-right-color: var(--ny-border-strong) !important; }
      .has-error .form-control { border-color: var(--ny-red) !important; }
      .has-error .help-block, .has-error .control-label { color: var(--ny-red) !important; }
      .has-success .form-control { border-color: var(--ny-green) !important; }

      /* buttons */
      .btn-default, .btn-grey, .bootstrap-select > .btn, .bootstrap-select > .dropdown-toggle,
      body.dark .btn.edit-comment {
        background: var(--ny-raised) !important;
        color: var(--ny-text) !important;
        border-color: var(--ny-border-strong) !important;
        background-image: none !important;
        text-shadow: none !important;
      }
      .btn-default:hover, .btn-default:focus, .btn-default.active, .btn-default:active, .open > .dropdown-toggle.btn-default,
      .btn-grey:hover, .btn-grey:focus, .btn-grey.active, .btn-grey:active,
      .bootstrap-select > .btn:hover, .bootstrap-select > .btn:focus {
        background: var(--ny-hover) !important; color: var(--ny-text-strong) !important; border-color: var(--ny-border-strong) !important;
      }
      .bootstrap-select > .btn .filter-option, .bootstrap-select > .btn .caret { color: var(--ny-text) !important; }
      .btn-primary, .btn-info {
        background: var(--ny-accent) !important; border-color: var(--ny-accent) !important; color: oklch(1 0 0) !important; background-image: none !important;
      }
      .btn-primary:hover, .btn-primary:focus, .btn-primary:active, .btn-primary.active,
      .btn-info:hover, .btn-info:focus, .btn-info:active, .btn-info.active {
        background: var(--ny-accent-hover) !important; border-color: var(--ny-accent-hover) !important; color: oklch(1 0 0) !important;
      }
      .btn-success { background: oklch(0.53 0.14 150) !important; border-color: oklch(0.53 0.14 150) !important; color: oklch(1 0 0) !important; }
      .btn-success:hover, .btn-success:focus { background: oklch(0.63 0.17 149) !important; border-color: oklch(0.63 0.17 149) !important; }
      .btn-danger { background: oklch(0.51 0.19 28) !important; border-color: oklch(0.51 0.19 28) !important; color: oklch(1 0 0) !important; }
      .btn-danger:hover, .btn-danger:focus { background: oklch(0.58 0.22 27) !important; border-color: oklch(0.58 0.22 27) !important; }
      .btn-warning { background: oklch(0.56 0.15 49) !important; border-color: oklch(0.56 0.15 49) !important; color: oklch(1 0 0) !important; }
      .btn-warning:hover, .btn-warning:focus { background: oklch(0.67 0.16 58) !important; border-color: oklch(0.67 0.16 58) !important; }
      .btn:focus, .btn:active:focus { outline-color: var(--ny-accent) !important; }
      .btn.disabled, .btn[disabled] { opacity: 0.45; }
      .close { color: var(--ny-text) !important; text-shadow: none !important; opacity: 0.6; }

      /* tables */
      .table, .table > thead > tr > th, .table > tbody > tr > td, .table > tbody > tr > th,
      .table > tfoot > tr > td, .table > thead > tr > td,
      .table-bordered, .table-bordered > thead > tr > th, .table-bordered > tbody > tr > td, .table-bordered > tbody > tr > th,
      .table-bordered > thead > tr > td, .table-bordered > tfoot > tr > td,
      body.dark .table-bordered > thead:first-child > tr:first-child > th, body.dark .table-bordered > tbody > tr > td {
        border-color: var(--ny-border) !important;
      }
      .table { background: transparent !important; color: var(--ny-text) !important; }
      .table > thead > tr > th, .table > thead > tr > td {
        background: var(--ny-surface) !important; color: var(--ny-text-strong) !important; border-bottom-width: 1px !important;
      }
      body.dark thead > tr, body.dark tbody > tr { color: var(--ny-text) !important; }
      .table > tbody > tr, .table > tbody > tr > td { background-color: var(--ny-bg) !important; }
      .table-striped > tbody > tr:nth-of-type(odd), .table-striped > tbody > tr:nth-of-type(odd) > td { background-color: var(--ny-sunken) !important; }
      .table-hover > tbody > tr:hover, .table-hover > tbody > tr:hover > td { background-color: var(--ny-hover) !important; }
      table.torrent-list thead th.sorting:after { color: var(--ny-muted) !important; }
      table.torrent-list thead th.sorting_asc:after, table.torrent-list thead th.sorting_desc:after { color: var(--ny-link) !important; }
      table.torrent-list thead th:hover { color: var(--ny-link-hover) !important; }
      .table > table, body.dark .table > table { background: var(--ny-surface) !important; }

      /* torrent list: trusted, remake, deleted */
      .table > tbody > tr.success > td, .torrent-list > tbody > tr.success > td, body.dark .torrent-list > tbody > tr.success > td {
        background-color: oklch(0.21 0.055 150) !important; color: inherit !important;
      }
      .table-hover > tbody > tr.success:hover > td, body.dark .torrent-list > tbody > tr.success:hover > td {
        background-color: oklch(0.25 0.065 150) !important;
      }
      .table > tbody > tr.danger > td, .torrent-list > tbody > tr.danger > td, body.dark .torrent-list > tbody > tr.danger > td {
        background-color: oklch(0.2 0.065 25) !important; color: inherit !important;
      }
      .table-hover > tbody > tr.danger:hover > td, body.dark .torrent-list > tbody > tr.danger:hover > td {
        background-color: oklch(0.24 0.08 25) !important;
      }
      .table > tbody > tr.warning > td { background-color: oklch(0.84 0.16 84 / 0.08) !important; }
      .table > tbody > tr.info > td, .table > tbody > tr.active > td { background-color: oklch(0.55 0.2 258 / 0.12) !important; }
      .table > tbody > tr.deleted > td, .torrent-list > tbody > tr.deleted > td, body.dark .torrent-list > tbody > tr.deleted > td {
        background-color: oklch(0.19 0 0) !important; color: var(--ny-muted) !important;
      }
      .table-hover > tbody > tr.deleted:hover > td, body.dark .torrent-list > tbody > tr.deleted:hover > td { background-color: oklch(0.23 0 0) !important; }
      table.torrent-list td:nth-child(6), body.dark table.torrent-list > tbody > tr.success > td:nth-child(6),
      body.dark table.torrent-list > tbody > tr.danger > td:nth-child(6) { color: var(--ny-green) !important; }
      table.torrent-list td:nth-child(7), body.dark table.torrent-list > tbody > tr.success > td:nth-child(7),
      body.dark table.torrent-list > tbody > tr.danger > td:nth-child(7) { color: var(--ny-red) !important; }
      table.torrent-list > tbody > tr > td:nth-child(6) { color: var(--ny-green) !important; }
      table.torrent-list > tbody > tr > td:nth-child(7) { color: var(--ny-red) !important; }
      [style*="color: green"], [style*="color:green"] { color: var(--ny-green) !important; }
      [style*="color: red"], [style*="color:red"] { color: var(--ny-red) !important; }
      table.torrent-list tbody .comments, body.dark table.torrent-list tbody .comments {
        background: var(--ny-raised) !important; border-color: var(--ny-border-strong) !important; color: var(--ny-link) !important;
      }

      /* panels (torrent page, comments, profile, upload) */
      .panel { background: var(--ny-surface) !important; border-color: var(--ny-border) !important; box-shadow: none !important; }
      .panel-body { color: var(--ny-text) !important; }
      .panel > .panel-heading, .panel-default > .panel-heading, body.dark .panel > .panel-heading {
        background: var(--ny-raised) !important; border-color: var(--ny-border) !important; color: var(--ny-text-strong) !important;
      }
      .panel-footer { background: var(--ny-raised) !important; border-color: var(--ny-border) !important; color: var(--ny-text) !important; }
      .panel-heading-collapse a:after { color: var(--ny-muted) !important; }
      .panel > .panel-heading + .panel-collapse > .panel-body, .panel-group .panel-heading + .panel-collapse > .panel-body { border-top-color: var(--ny-border) !important; }
      .panel-primary, .panel-info { border-color: oklch(0.29 0.08 256) !important; }
      .panel-primary > .panel-heading, .panel-info > .panel-heading { background: oklch(0.22 0.06 256) !important; border-color: oklch(0.29 0.08 256) !important; color: oklch(0.88 0.05 256) !important; }
      .panel-success, div.panel-success, body.dark div.panel-success, body.dark div.panel-success > .panel-heading { border-color: oklch(0.3 0.06 152) !important; }
      .panel-success > .panel-heading, body.dark div.panel-success > .panel-heading { background: oklch(0.21 0.055 150) !important; color: oklch(0.92 0.08 156) !important; border-color: oklch(0.3 0.06 152) !important; }
      .panel-danger, div.panel-danger, body.dark div.panel-danger, body.dark div.panel-danger > .panel-heading { border-color: oklch(0.26 0.07 23) !important; }
      .panel-danger > .panel-heading, body.dark div.panel-danger > .panel-heading { background: oklch(0.2 0.065 25) !important; color: oklch(0.89 0.05 18) !important; border-color: oklch(0.26 0.07 23) !important; }
      .panel-warning { border-color: oklch(0.3 0.05 83) !important; }
      .panel-warning > .panel-heading { background: oklch(0.21 0.04 84) !important; color: oklch(0.93 0.09 92) !important; border-color: oklch(0.3 0.05 83) !important; }
      .panel-deleted { border-color: oklch(0.25 0 0) !important; }
      .panel-deleted > .panel-heading, body.dark .panel-deleted > .panel-heading { background: oklch(0.23 0 0) !important; color: var(--ny-muted) !important; border-color: oklch(0.25 0 0) !important; }
      .panel-heading .panel-title, .panel-heading .panel-title a { color: inherit !important; }
      .comment-panel:target, body.dark .comment-panel:target { border-color: var(--ny-accent) !important; }
      .comment-panel .panel-body { background: var(--ny-surface) !important; }
      .thumbnail, .img-thumbnail { background: var(--ny-raised) !important; border-color: var(--ny-border-strong) !important; }

      /* torrent file list */
      .torrent-file-list a.folder, .torrent-file-list a.folder:visited { color: var(--ny-text-strong) !important; }
      .torrent-file-list i.fa-folder, .torrent-file-list i.fa-folder-open { color: var(--ny-link) !important; }
      .torrent-file-list .file-size { color: var(--ny-muted) !important; }

      /* pagination */
      .pagination > li > a, .pagination > li > span {
        background: var(--ny-surface) !important; border-color: var(--ny-border) !important; color: var(--ny-link) !important;
      }
      .pagination > li > a:hover, .pagination > li > a:focus, .pagination > li > span:hover {
        background: var(--ny-hover) !important; color: var(--ny-link-hover) !important;
      }
      .pagination > .active > a, .pagination > .active > span, .pagination > .active > a:hover, .pagination > .active > span:hover {
        background: var(--ny-accent) !important; border-color: var(--ny-accent) !important; color: oklch(1 0 0) !important;
      }
      .pagination > .disabled > a, .pagination > .disabled > span, .pagination > .disabled > a:hover {
        background: var(--ny-bg) !important; color: oklch(0.45 0 0) !important; border-color: var(--ny-border) !important;
      }
      .pager li > a, .pager li > span { background: var(--ny-surface) !important; border-color: var(--ny-border) !important; }

      /* alerts */
      .alert-info, body.dark .alert-info { background: oklch(0.22 0.06 256) !important; border-color: oklch(0.29 0.08 256) !important; color: oklch(0.88 0.05 256) !important; }
      .alert-success { background: oklch(0.22 0.04 155) !important; border-color: oklch(0.3 0.06 152) !important; color: oklch(0.92 0.08 156) !important; }
      .alert-warning { background: oklch(0.21 0.04 84) !important; border-color: oklch(0.3 0.05 83) !important; color: oklch(0.93 0.09 92) !important; }
      .alert-danger { background: oklch(0.2 0.05 23) !important; border-color: oklch(0.26 0.07 23) !important; color: oklch(0.89 0.05 18) !important; }
      .alert a, .alert .alert-link { color: inherit !important; }
      .alert a:hover, body.dark .alert-info a:hover { color: var(--ny-text-strong) !important; }

      /* labels and badges */
      .label-default { background: oklch(0.33 0 0) !important; color: var(--ny-text) !important; }
      .label-primary, .label-info { background: var(--ny-accent) !important; color: oklch(1 0 0) !important; }
      .label-success { background: oklch(0.53 0.14 150) !important; color: oklch(1 0 0) !important; }
      .label-danger { background: oklch(0.51 0.19 28) !important; color: oklch(1 0 0) !important; }
      .label-warning { background: oklch(0.56 0.15 49) !important; color: oklch(1 0 0) !important; }
      .badge { background: var(--ny-hover) !important; color: var(--ny-text) !important; }
      .panel-deleted > .panel-heading .badge { background: oklch(0 0 0) !important; color: var(--ny-muted) !important; }

      /* tabs, pills, list groups (profile, upload, markdown editor) */
      .nav-tabs { border-bottom-color: var(--ny-border) !important; }
      .nav-tabs > li > a { color: var(--ny-muted) !important; border-color: transparent !important; }
      .nav-tabs > li > a:hover, .nav-tabs > li > a:focus { background: var(--ny-surface) !important; color: var(--ny-text-strong) !important; border-color: var(--ny-border) var(--ny-border) transparent !important; }
      .nav-tabs > li.active > a, .nav-tabs > li.active > a:hover, .nav-tabs > li.active > a:focus {
        background: var(--ny-bg) !important; color: var(--ny-text-strong) !important;
        border-color: var(--ny-border) var(--ny-border) var(--ny-bg) !important; box-shadow: inset 0 2px 0 var(--ny-accent);
      }
      .nav-pills > li > a:hover { background: var(--ny-surface) !important; }
      .nav-pills > li.active > a, .nav-pills > li.active > a:hover, .nav-pills > li.active > a:focus { background: var(--ny-accent) !important; color: oklch(1 0 0) !important; }
      .nav > li > a:hover, .nav > li > a:focus { background-color: var(--ny-surface); }
      .tab-content { color: var(--ny-text); }
      .list-group-item { background: var(--ny-surface) !important; border-color: var(--ny-border) !important; color: var(--ny-text) !important; }
      a.list-group-item:hover, a.list-group-item:focus { background: var(--ny-hover) !important; }
      .list-group-item.active, .list-group-item.active:hover { background: var(--ny-accent) !important; border-color: var(--ny-accent) !important; color: oklch(1 0 0) !important; }

      /* wells, code, quotes, markdown */
      .well { background: var(--ny-surface) !important; border-color: var(--ny-border) !important; box-shadow: none !important; }
      pre { background: var(--ny-sunken) !important; border-color: var(--ny-border) !important; color: var(--ny-text) !important; }
      code { background: var(--ny-raised) !important; color: var(--ny-text-strong) !important; }
      pre code { background: transparent !important; color: inherit !important; }
      kbd, body.dark kbd { background: var(--ny-raised) !important; color: var(--ny-text-strong) !important; box-shadow: inset 0 -1px 0 var(--ny-border-strong) !important; }
      blockquote { border-left-color: var(--ny-border-strong) !important; color: var(--ny-text) !important; }
      blockquote footer, blockquote small { color: var(--ny-muted) !important; }
      mark, .mark { background: oklch(0.34 0.11 256 / 0.6) !important; color: var(--ny-text-strong) !important; }
      .hlt1 { background: oklch(0.34 0.11 256 / 0.6) !important; border-color: oklch(0.45 0.13 258) !important; color: var(--ny-text-strong) !important; }
      #torrent-description table, .comment-content table { color: var(--ny-text); }
      #torrent-description table td, #torrent-description table th, .comment-content table td, .comment-content table th { border-color: var(--ny-border) !important; }

      /* modals, popovers, tooltips, progress */
      .modal-content { background: var(--ny-surface) !important; border-color: var(--ny-border-strong) !important; box-shadow: 0 12px 40px oklch(0 0 0 / 0.9) !important; }
      .modal-header, .modal-footer { border-color: var(--ny-border) !important; }
      .modal-backdrop.in { opacity: 0.75 !important; background: oklch(0 0 0) !important; }
      .popover { background: var(--ny-raised) !important; border-color: var(--ny-border-strong) !important; color: var(--ny-text) !important; }
      .popover-title { background: var(--ny-surface) !important; border-color: var(--ny-border) !important; }
      .popover.bottom > .arrow:after { border-bottom-color: var(--ny-raised) !important; }
      .popover.top > .arrow:after { border-top-color: var(--ny-raised) !important; }
      .tooltip-inner { background: var(--ny-raised) !important; color: var(--ny-text-strong) !important; border: 1px solid var(--ny-border-strong); }
      .progress { background: var(--ny-raised) !important; box-shadow: none !important; }
      .progress-bar { background-color: var(--ny-accent) !important; }
      #upload-drop-zone { background: oklch(0 0 0 / 0.8) !important; color: var(--ny-text-strong) !important; }

      /* footer: Nyaa's Dark Mode toggle has no visible effect while this theme is on */
      footer, .footer { color: var(--ny-muted) !important; }
      p:has(> #themeToggle) { display: none !important; }

      /* scrollbars */
      html { scrollbar-color: var(--ny-border-strong) var(--ny-bg); }
    `;

    // ---- on/off switch, next to Nyaa's own Dark Mode toggle in the footer ----
    // On by default. The choice is kept in the userscript manager's storage, so every Nyaa
    // site shares it; localStorage is the fallback for managers without GM_*.
    const KEY = 'nyaa.enabled';
    const hasGM = typeof GM_getValue === 'function' && typeof GM_setValue === 'function';
    const load = () => {
      try { return hasGM ? GM_getValue(KEY, true) !== false : localStorage.getItem('tasteful-oled.' + KEY) !== 'false'; } catch (_) { return true; }
    };
    const save = (on) => {
      try { if (hasGM) GM_setValue(KEY, on); else localStorage.setItem('tasteful-oled.' + KEY, String(on)); } catch (_) {}
    };
    let enabled = load();

    // While on, keep Nyaa's plain Bootstrap sheet as the base, whatever its Dark Mode says.
    const pin = () => {
      if (!enabled) return;
      const link = document.getElementById('bsThemeLink');
      if (link && /bootstrap-dark/.test(link.getAttribute('href') || '')) {
        link.setAttribute('href', link.getAttribute('href').replace('bootstrap-dark', 'bootstrap'));
      }
      if (document.body && document.body.classList.contains('dark')) document.body.classList.remove('dark');
    };
    // When turned off, put back the theme Nyaa's own Dark Mode toggle picked.
    const restore = () => {
      let dark = false;
      try { dark = localStorage.getItem('theme') === 'dark'; } catch (_) {}
      const link = document.getElementById('bsThemeLink');
      if (link) {
        const href = link.getAttribute('href') || '';
        const want = href.replace(/bootstrap(-dark)?\.min\.css/, dark ? 'bootstrap-dark.min.css' : 'bootstrap.min.css');
        if (want !== href) link.setAttribute('href', want);
      }
      if (document.body) document.body.classList.toggle('dark', dark);
    };
    new MutationObserver(pin).observe(document.documentElement, {
      childList: true, subtree: true, attributes: true, attributeFilter: ['href', 'class'],
    });
    pin();

    const style = document.createElement('style');
    style.id = 'tasteful-oled-nyaa';
    style.textContent = css;
    const mount = () => {
      if (!enabled) return;
      const parent = document.head || document.documentElement;
      if (style.parentNode !== parent || parent.lastElementChild !== style) parent.appendChild(style);
    };
    mount();

    const setEnabled = (on) => {
      enabled = on;
      save(on);
      if (on) { mount(); pin(); } else { style.remove(); restore(); }
    };
    // Same wording and markup as Nyaa's "Dark Mode: Toggle" line. While Tasteful OLED is on,
    // the Dark Mode line is hidden by the stylesheet, since it has no visible effect.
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
      // Placed above the Dark Mode line, so it stays put when that line is shown or hidden.
      (darkToggle.closest('p') || darkToggle).before(p);
    };
    document.addEventListener('DOMContentLoaded', () => { mount(); pin(); addSwitch(); }, { once: true });
  },
};
