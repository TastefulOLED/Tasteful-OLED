# Tasteful OLED

OLED and AMOLED friendly dark themes for the sites you use every day, in one userscript.

Most AMOLED themes paint every surface #000000 and stop there. Cards, menus and sidebars melt into the background, and you lose the layout along with the gray.

Tasteful OLED starts from each site's own dark theme and lowers it until the darkest surface is pure black. Every layer above it moves down by the same perceived amount, so cards, menus and hover states stay a step apart instead of being crushed into one black. Links, buttons and accent colors stay exactly as the site ships them.

## How it works

- The darkest surface on each site becomes #000000, so those OLED pixels switch off.
- The other surfaces keep their spacing. The shift is measured in perceptual lightness (OKLab), which stays even near black, so the steps between layers still read as steps.
- On most sites, the blue-gray surfaces become neutral gray at the same perceived lightness. Radarr, Sonarr and Prowlarr keep their own tint.
- Accent, link and status colors are never changed.
- Images, video and other content are never inverted or dimmed.

## Supported sites

One userscript covers every site below. Install it once, and it picks the right theme on each site.

| Site | Surfaces | Notes |
| --- | --- | --- |
| AniList | Neutral gray | Applies while AniList's dark theme is on |
| Codeberg | Neutral gray | Applies to the Codeberg Dark theme, and to Codeberg Auto with a dark system theme. The footer is pure black, and the page, boxes, menus and buttons stay a step above it. The blue navbar keeps its color |
| Claude | Neutral gray | Applies while Claude's dark theme is on, or System with a dark system theme. The page is pure black, and the sidebar, cards, composer and menus stay a step above it |
| GitHub | Neutral gray | Applies to the "Dark default" theme |
| Grok | Neutral gray | Applies while Grok's dark theme is on. Covers the chat app, the dashboard, and the Premium and offer pop-ups. The page is pure black, and the sidebar buttons, cards, the composer and menus stay a step above it |
| Google Search | Neutral gray | Applies while Google's dark theme is on. Covers the homepage and every search tab (All, Images, Videos, News, Shopping...) on www.google.com and Google's country domains |
| Letterboxd | Neutral gray | Light menus and panels are turned dark, and blue background textures are removed |
| Nyaa | Neutral gray | On by default, built from Nyaa's dark theme whatever its Dark Mode is set to. The navbar is lifted to a gray step above the black page. Use **Tasteful OLED: Toggle** in the footer to turn it off and back to Nyaa's Light or Dark theme |
| PCGamingWiki | Neutral gray | PCGamingWiki only has a light theme, so this builds a dark one from it in OKLab. The page is pure black, tables and panels stay a step above it, and the blue table heads, buttons and store colors are kept. The skin's navy icons are lifted so they stay visible |
| Reddit | Neutral gray | New Reddit, while its dark theme is on. Old Reddit isn't covered |
| SeaDex | Neutral gray | Applies while SeaDex's dark theme is on |
| Wikipedia and its sister sites | Neutral gray | On by default, shown as **Tasteful OLED** under Appearance > Color. Pick Light, Dark or Automatic there to turn it off. Covers every language, the mobile site, Wiktionary, Wikiquote, Wikibooks, Wikisource, Wikinews, Wikiversity, Wikivoyage, Wikidata, Wikifunctions, MediaWiki.org, Commons, Meta-Wiki and Wikispecies |
| YouTube | Neutral gray | Applies while YouTube's dark theme is on. The Ambient mode glow is turned off |
| Radarr, Sonarr, Prowlarr | Keeps the app's tint | Self-hosted, on their default ports (7878, 8989, 9696) on localhost or your local network |

### Apps

Apps get their own theme file, installed through the app's theme settings.

| App | Surfaces | Install |
| --- | --- | --- |
| [Brave](https://brave.com) | Black | [Brave setup](themes/brave), using Brave's own ultra dark theme |
| [Firefox](https://www.firefox.com) | Neutral gray | [Firefox theme](https://addons.mozilla.org/firefox/addon/tasteful-oled/) on addons.mozilla.org, [details](themes/firefox) |
| [Forgejo](https://forgejo.org) | Neutral gray | [Forgejo theme](themes/forgejo) |
| [GNOME apps](https://apps.gnome.org) (GTK 4, libadwaita, GTK 3) | Neutral gray | [GNOME theme](themes/gnome) |
| [KDE Plasma](https://kde.org/plasma-desktop/) and Qt apps | Neutral gray | [KDE color scheme](themes/kde) |
| [Obsidian](https://obsidian.md) | Neutral gray | [Obsidian theme](themes/obsidian) |
| [VS Code](https://code.visualstudio.com) | Neutral gray | [VS Code theme](themes/vscode) |
| [Zed](https://zed.dev) | Neutral gray | [Zed theme](themes/zed) |
| [ZapFast](https://zapfast.rocks) | Keeps the app's tint | [ZapFast theme](themes/zapfast) |

Want another site or app? [Request it](https://github.com/TastefulOLED/Tasteful-OLED/issues/new?template=theme-request.yml).

## Install

1. Install a userscript manager. [Violentmonkey](https://violentmonkey.github.io/) and [ScriptCat](https://scriptcat.org/) both work, and both are open source.
2. [Install Tasteful OLED](https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/tasteful-oled.user.js). Your userscript manager opens the script and asks you to confirm.

There's nothing to set up afterward. Your userscript manager checks this repo for new versions and updates the script on its own.

## FAQ

### Can I change how dark it is?

No. Tasteful OLED is opinionated on purpose. Each site gets one look, with no sliders, toggles or menus. If something looks wrong, [open an issue](https://github.com/TastefulOLED/Tasteful-OLED/issues/new?template=broken-theme.yml).

### Is this an AMOLED theme?

Yes. The darkest surface on every supported site is pure black. The difference from a typical AMOLED theme is that the layers above it aren't flattened into the same black.

### Why isn't everything pure black?

If every surface is #000000, a card looks the same as the page behind it and a menu looks the same as the sidebar. Keeping the layers a step apart is what keeps the site usable.

### Does it save battery?

On OLED and AMOLED screens, yes. A pure black pixel is switched off, and an OLED pixel's power draw follows how much light it gives off, so the near-black layers draw very little too. On an LCD the backlight is always on, so you get the look without the battery savings.

### Will it break when a site updates?

Sometimes. Most of the themes work by overriding the site's own color variables, which survive most redesigns. When one breaks, [report it](https://github.com/TastefulOLED/Tasteful-OLED/issues/new?template=broken-theme.yml) with the site and your browser version.

## Contributing

New sites and fixes are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). Use it, fork it, ship it in your own projects.
