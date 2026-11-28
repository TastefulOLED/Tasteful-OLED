# KDE OLED color scheme

An OLED and AMOLED friendly color scheme for [KDE Plasma](https://kde.org/plasma-desktop/) and Qt apps. KDE's own Breeze Dark brought down to black, with layered surfaces you can still tell apart.

## Install

1. Download [TastefulOLED.colors](https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/kde/TastefulOLED.colors) into `~/.local/share/color-schemes/`:

   ```sh
   curl -fLo ~/.local/share/color-schemes/TastefulOLED.colors --create-dirs https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/kde/TastefulOLED.colors
   ```

2. Pick **Tasteful OLED** in **System Settings → Colors & Themes → Colors**, or run:

   ```sh
   plasma-apply-colorscheme TastefulOLED
   ```

KDE apps switch right away. Outside Plasma, Qt apps follow it too when `QT_QPA_PLATFORMTHEME=kde` is set and `plasma-integration` is installed.

Color schemes don't update themselves, so download it again to get a newer version.

## What it changes

- Views, the surface behind file lists, editors, lists and text fields, become #000000, so those OLED pixels switch off. Alternate rows are #050505.
- Windows, buttons, headers, tooltips and title bars move down by the same perceived amount, so each layer stays a step above the one below it. Windows end up at #090909, and buttons, headers, tooltips and the active title bar at #141414.
- Breeze Dark's blue-gray surfaces become neutral gray at the same perceived lightness. That includes the alternate background of buttons, which Breeze Dark tints blue.

## What it leaves alone

- Text colors, the blue selection highlight, focus and hover colors, links, and positive, neutral and negative colors are the ones Breeze Dark ships.
- The disabled and inactive color effects are Breeze Dark's.

## Known issues

None yet. [Report one](https://github.com/TastefulOLED/Tasteful-OLED/issues/new?template=broken-theme.yml).

## Tested with

Breeze 6.8.3 and plasma-integration 6.8.3 on Linux, with Dolphin, Kate and Ark.

## Building

[generate.py](https://github.com/TastefulOLED/Tasteful-OLED/blob/main/themes/kde/generate.py) builds the scheme from the installed Breeze Dark (`/usr/share/color-schemes/BreezeDark.colors`). After a Breeze update, run `./generate.py`, or `./generate.py --install` to also install and apply it.

## License

`TastefulOLED.colors` is built from Breeze Dark, so it keeps Breeze's license, LGPL-2.0-or-later, and its copyright lines. The generator is [MIT](../../LICENSE) like the rest of the repo.
