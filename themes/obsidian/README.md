# Tasteful OLED for Obsidian

An OLED and AMOLED friendly theme for [Obsidian](https://obsidian.md). Obsidian's own default dark theme brought down to black, with layered surfaces you can still tell apart.

![Obsidian with its default dark theme on the left and Tasteful OLED on the right](https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/obsidian/before-after.png)

Part of [Tasteful OLED](https://github.com/TastefulOLED/Tasteful-OLED), dark themes for the sites and apps you use every day.

## Install

**From Obsidian**

1. Open **Settings → Appearance** and select **Manage** next to **Themes**.
2. Search for `Tasteful OLED` and select **Install and use**.

Tasteful OLED only changes the dark theme, so set **Base color scheme** to **Dark**, or to **Adapt to system** with your system in dark mode.

**By hand**

Save [theme.css](https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/obsidian/theme.css) and [manifest.json](https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/obsidian/manifest.json) into `.obsidian/themes/Tasteful OLED/` inside your vault, then pick **Tasteful OLED** under **Settings → Appearance → Themes**. On Linux and macOS you can do it in one command from the vault folder:

```sh
for f in theme.css manifest.json; do curl -fLo ".obsidian/themes/Tasteful OLED/$f" --create-dirs "https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/obsidian/$f"; done
```

## Update

Installed from Obsidian, it updates with **Check for updates** in **Settings → Appearance**. Installed by hand, download both files again over the old ones.

## What it changes

- The editor background becomes #000000, so those OLED pixels switch off.
- The other surfaces stay a step above it. Lowering them all by the same amount would merge the lowest steps into black, so they're spread out again in perceptual lightness (OKLab): the sidebars end up at #060606, form fields at #0a0a0a, borders and buttons at #0d0d0d, and hover borders at #131313.

## What it leaves alone

- Text, the purple accent, links, tags, callouts, syntax highlighting and other status colors stay the ones Obsidian ships.
- The light theme isn't changed.
- Images and other content aren't dimmed or inverted.

## Known issues

None yet. [Report one](https://github.com/TastefulOLED/Tasteful-OLED/issues/new?template=broken-theme.yml).

## Tested with

Obsidian 1.15.1 on Linux.

## Building

[generate.py](https://github.com/TastefulOLED/Tasteful-OLED/blob/main/themes/obsidian/generate.py) builds the theme from the dark theme in the installed Obsidian's `obsidian.asar`. After an Obsidian update, run `./generate.py`, or `./generate.py --install` to also copy it into every vault you've opened. To ship a change, bump `VERSION` in `generate.py`, run it, push the folder to [obsidian-tasteful-oled](https://github.com/TastefulOLED/obsidian-tasteful-oled) with `git subtree push --prefix=themes/obsidian obsidian main` and create a release tagged with the new version, with `theme.css` and `manifest.json` attached.

## License

[MIT](https://github.com/TastefulOLED/Tasteful-OLED/blob/main/LICENSE), like the rest of Tasteful OLED.
