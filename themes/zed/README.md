# Tasteful OLED for Zed

An OLED and AMOLED friendly theme for [Zed](https://zed.dev). Zed's own default dark theme, One Dark, brought down to black, with layered surfaces you can still tell apart.

## Install

1. Download [tasteful-oled.json](https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/zed/themes/tasteful-oled.json) into `~/.config/zed/themes/`:

   ```sh
   curl -fLo ~/.config/zed/themes/tasteful-oled.json --create-dirs https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/zed/themes/tasteful-oled.json
   ```

2. In Zed, open the theme selector (**Ctrl+K Ctrl+T**, or **Cmd+K Cmd+T** on macOS) and pick **Tasteful OLED**. Or set it in `settings.json`:

   ```json
   "theme": {
     "mode": "dark",
     "light": "One Light",
     "dark": "Tasteful OLED"
   }
   ```

Zed picks up the file on its own. It doesn't update theme files, so download it again to get a newer version.

## What it changes

- The editor, the gutter, the toolbar, the active tab and the terminal become #000000, so those OLED pixels switch off.
- Every other surface moves down by the same perceived amount, so each layer stays a step above the one below it. Panels, the tab bar, inactive tabs, popovers and buttons end up at #040404, and the title bar, the status bar and the window background at #141414. Hover states are #0e0e0e and selected items #1d1d1d.
- One Dark's blue-gray surfaces and borders become neutral gray at the same perceived lightness.

## What it leaves alone

- Syntax colors are the ones One Dark ships.
- Text, icon, accent, focus and selection border, cursor and selection (players), search highlight, version control, diff, terminal ANSI, error, warning and other status colors stay the ones One Dark uses.

## Known issues

None yet. [Report one](https://github.com/TastefulOLED/Tasteful-OLED/issues/new?template=broken-theme.yml).

## Tested with

Zed 1.30.2 on Linux.

## Building

[generate.py](https://github.com/TastefulOLED/Tasteful-OLED/blob/main/themes/zed/generate.py) builds the theme from One Dark in Zed's source, at the release tag of the installed Zed. After a Zed update, run `./generate.py`, or `./generate.py --install` to also copy it into `~/.config/zed/themes`, and bump `version` in `extension.toml`.

## License

`themes/tasteful-oled.json` is built from Zed's One Dark, which is MIT licensed (Copyright (c) 2014 GitHub Inc.), so it keeps that [LICENSE](LICENSE). The generator is [MIT](../../LICENSE) like the rest of the repo.
