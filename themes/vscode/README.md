# Tasteful OLED for VS Code

An OLED and AMOLED friendly theme for [Visual Studio Code](https://code.visualstudio.com). VS Code's own default dark theme brought down to black, with layered surfaces you can still tell apart.

![VS Code with its default dark theme on the left and Tasteful OLED on the right](https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/vscode/before-after.png)

## Screenshots

Both screenshots are full 4K (3840×2160) captures of the same window at 160% scaling. Open them at full size to compare the layers pixel for pixel.

**VS Code's default dark theme (Dark 2026)**

![VS Code with its default dark theme at 4K](https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/vscode/before.png)

**Tasteful OLED**

![VS Code with Tasteful OLED at 4K](https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/vscode/after.png)

## Install

Install [Tasteful OLED from the Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=TastefulOLED.tasteful-oled), or search for `Tasteful OLED` in VS Code's Extensions view.

Then open the Command Palette, run **Preferences: Color Theme** and pick **Tasteful OLED**.

Your editor updates the theme on its own.

## What it changes

- The editor, the terminal and the active tab become #000000, so those OLED pixels switch off.
- Every other surface moves down by the same perceived amount, so each layer stays a step above the one below it. The sidebar, panel, activity bar, title bar and status bar end up at #030303, and menus, the Command Palette and editor widgets at #0a0a0a.
- Surfaces become neutral gray at the same perceived lightness. VS Code's own dark theme has a slight blue tint.

## What it leaves alone

- Syntax colors are the ones VS Code ships.
- Text, accent, focus, badge, button, error, warning, git, diff and search highlight colors stay the ones VS Code uses.

## Known issues

None yet. [Report one](https://github.com/TastefulOLED/Tasteful-OLED/issues/new?template=broken-theme.yml).

## Tested with

VS Code 1.148.0 on Linux.

## Building

[generate.py](https://github.com/TastefulOLED/Tasteful-OLED/blob/main/themes/vscode/generate.py) builds the theme from the installed VS Code's default dark theme. After a VS Code update, run `node dump-colors.js` and `./generate.py`, bump `version` in `package.json` and add a [CHANGELOG](https://github.com/TastefulOLED/Tasteful-OLED/blob/main/themes/vscode/CHANGELOG.md) entry.
