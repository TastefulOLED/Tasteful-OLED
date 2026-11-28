# Tasteful OLED

OLED and AMOLED friendly themes, userstyles and userscripts that keep each app's own colors.

Most AMOLED themes paint everything #000000, make the text pure white, and stop there. The app loses its character along with its layout. A blue-gray app turns into the same flat black as every other app, panels blend into each other, and the white text glares at night.

Tasteful OLED takes each app's own dark theme and brings it as close to black as it can go without losing the app's color. A blue-gray app stays blue-gray, only much darker. Panels, menus and inputs sit a few steps above the background, so you can still see the layout. Accent colors, links and status colors stay the ones the app's designers picked, and text is a soft off-white.

## The rules

Every theme here follows the same rules:

- The background sits just above black, tinted with the app's own background color.
- Raised surfaces step up in small, even increments.
- The app's accent, brand and status colors stay. A color only changes if it fails contrast, and then only its lightness changes.
- Body text is off-white, never #ffffff.
- Thin borders separate surfaces, because shadows barely show this close to black.
- Images, video and user content are never inverted or dimmed.

## Supported sites

One userscript covers every site below. Install it once, and it picks the right theme on each site.

| Site | Notes |
| --- | --- |
| AniList | Applies while AniList's dark theme is on |
| GitHub | Applies to the "Dark default" theme |
| Letterboxd | |
| Reddit | New Reddit, while its dark theme is on. Old Reddit isn't covered |
| YouTube | Applies while YouTube's dark theme is on. The Ambient mode glow is turned off |
| Radarr, Sonarr, Prowlarr | Self-hosted, on their default ports (7878, 8989, 9696) on localhost or your local network |

Want another site? [Request it](https://github.com/TastefulOLED/Tasteful-OLED/issues/new?template=theme-request.yml).

## Install

1. Install a userscript manager. [Violentmonkey](https://violentmonkey.github.io/) and [ScriptCat](https://scriptcat.org/) both work, and both are open source.
2. [Install Tasteful OLED](https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/tasteful-oled.user.js). Your userscript manager opens the script and asks you to confirm.

There's nothing to set up afterward. Your userscript manager checks this repo for new versions and updates the script on its own.

## FAQ

### Can I change how dark it is?

No. Tasteful OLED is opinionated on purpose. Each site gets one look, with no sliders, toggles or menus. If something looks wrong, [open an issue](https://github.com/TastefulOLED/Tasteful-OLED/issues/new?template=broken-theme.yml).

### Is this an AMOLED theme?

Close to one. "AMOLED theme" usually means a pure #000000 background. Tasteful OLED backgrounds sit just above that, at about 3% lightness, and keep the app's own tint. They're built for OLED and AMOLED screens, and they still look like the app you know.

### Why not pure black?

Pure black erases the app's own color, so every app ends up looking the same. Near-black keeps the app's tint, so it still looks like itself.

### Does a near-black theme save battery?

On OLED and AMOLED screens, nearly as much as pure black. An OLED pixel's power draw follows how much light it gives off, and a pixel at #080808 gives off about 0.2% of the light of a white one. On an LCD the backlight is always on, so you get the look without the battery savings.

### Why isn't the text pure white?

Pure white on a near-black background is about as much contrast as a screen can show. At night the letters can look like they're glowing or bleeding, and many people find it tiring to read. Off-white text (#e6e6e6) on #080808 still has a contrast ratio of about 16.1:1, well above the 4.5:1 that WCAG asks for.

### Will a theme break when the app updates?

Sometimes. Themes build on the app's own color variables where possible, which survive most redesigns. When one breaks, [report it](https://github.com/TastefulOLED/Tasteful-OLED/issues/new?template=broken-theme.yml) with the app version.

## Contributing

New sites and fixes are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). Use the themes, fork them, ship them in your own projects.
