# Tasteful OLED for Zed

An OLED and AMOLED friendly theme for [Zed](https://zed.dev). Zed's own default dark theme, One Dark, brought down to black, with layered surfaces you can still tell apart.

## Install

1. Save [tasteful-oled.json](https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/zed/themes/tasteful-oled.json) into Zed's `themes` folder:

   | System | Themes folder |
   | --- | --- |
   | Linux and macOS | `~/.config/zed/themes/` |
   | Windows | `%APPDATA%\Zed\themes\` |

   On Linux and macOS you can do it in one command:

   ```sh
   curl -fLo ~/.config/zed/themes/tasteful-oled.json --create-dirs https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/zed/themes/tasteful-oled.json
   ```

## Apply the theme

**From the theme selector**

1. Open the theme selector with **Ctrl+K Ctrl+T** (**Cmd+K Cmd+T** on macOS), or run **theme selector: toggle** from the Command Palette (**Ctrl+Shift+P**, or **Cmd+Shift+P** on macOS).
2. Type `Tasteful` and press **Enter** on **Tasteful OLED**.

Zed saves your pick in `settings.json`.

**From settings.json**

Open your settings with **zed: open settings file** in the Command Palette and set:

```json
"theme": {
  "mode": "dark",
  "light": "One Light",
  "dark": "Tasteful OLED"
}
```

With `"mode": "system"` instead, Zed uses Tasteful OLED while your system is in dark mode and One Light while it's in light mode.

**If Tasteful OLED isn't in the list**, check that the file is named `tasteful-oled.json` and sits directly in the `themes` folder, not in a subfolder. Then restart Zed.

## Update

Zed doesn't update theme files on its own. To get a newer version, download `tasteful-oled.json` again over the old one.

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

[generate.py](https://github.com/TastefulOLED/Tasteful-OLED/blob/main/themes/zed/generate.py) builds the theme from One Dark in Zed's source, at the release tag of the installed Zed. After a Zed update, run `./generate.py`, or `./generate.py --install` to also copy it into `~/.config/zed/themes`. Then bump `version` in [extension.toml](extension.toml), since Zed's extension registry only ships a new version when that number goes up.

## License

`themes/tasteful-oled.json` is built from Zed's One Dark, which is MIT licensed (Copyright (c) 2014 GitHub Inc.), so it keeps that [LICENSE](LICENSE). The generator is [MIT](../../LICENSE) like the rest of the repo.
