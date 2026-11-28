# ZapFast OLED theme

An OLED and AMOLED friendly theme for [ZapFast](https://zapfast.rocks), the native WhatsApp client. ZapFast's own dark colors brought down to black, with layered surfaces you can still tell apart.

## Install

1. [Download Tasteful OLED.json](https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/zapfast/Tasteful%20OLED.json). If your browser opens it as text, save the page as `Tasteful OLED.json`.
2. In ZapFast, open **Settings → Appearance → Open themes folder** and move `Tasteful OLED.json` into that folder.
3. On macOS and Windows, run `zapfast reload-themes`. On Linux, ZapFast picks up the file on its own.
4. Pick **Tasteful OLED** in the Theme picker.

On Linux you can do steps 1 and 2 in one command:

```sh
curl -fLo ~/.config/zapfast/themes/"Tasteful OLED.json" https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/zapfast/Tasteful%20OLED.json
```

ZapFast doesn't update theme files, so download it again to get a newer version.

## What it changes

- The chat background and the main window become #000000, so those OLED pixels switch off.
- Sidebars, cards, incoming bubbles, menus and hover states move down by the same perceived amount, so each layer stays a step above the one below it.
- Outgoing bubbles keep their green tint, darkened to sit with the other layers.
- Surfaces keep ZapFast's blue-green tint instead of turning neutral gray.

## What it leaves alone

- Accent, link, read receipt, warning and error colors stay the ones WhatsApp uses.
- Photos, videos, stickers and wallpaper images aren't dimmed or inverted.

## Known issues

None yet. [Report one](https://github.com/TastefulOLED/Tasteful-OLED/issues/new?template=broken-theme.yml).

## Tested with

ZapFast 0.21.3 on Linux.
