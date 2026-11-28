# Tasteful OLED for Obsidian

An OLED and AMOLED friendly theme for [Obsidian](https://obsidian.md). Obsidian's own default dark theme brought down to black, with layered surfaces you can still tell apart.

![Obsidian with its default dark theme on the left and Tasteful OLED on the right](before-after.png)

## Install

Obsidian keeps themes per vault, in the vault's `.obsidian/themes` folder. Each theme is a folder holding a `theme.css` and a `manifest.json`.

1. Open the vault in Obsidian, then open **Settings → Appearance** and select the folder icon next to **Themes** (**Open themes folder**). It opens `.obsidian/themes` inside your vault, and creates it if it isn't there yet.
2. In that folder, make a folder named exactly `Tasteful OLED`.
3. Save [theme.css](https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/obsidian/theme.css) and [manifest.json](https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/obsidian/manifest.json) into it.

On Linux and macOS you can do steps 2 and 3 in one command. Run it from the vault folder, the one that holds `.obsidian`:

```sh
for f in theme.css manifest.json; do curl -fLo ".obsidian/themes/Tasteful OLED/$f" --create-dirs "https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/obsidian/$f"; done
```

On Windows, run this in PowerShell from the vault folder:

```powershell
New-Item -ItemType Directory -Force ".obsidian\themes\Tasteful OLED" | Out-Null
foreach ($f in "theme.css", "manifest.json") { Invoke-WebRequest "https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/obsidian/$f" -OutFile ".obsidian\themes\Tasteful OLED\$f" }
```

The folder should end up like this:

```
Your vault/
└── .obsidian/
    └── themes/
        └── Tasteful OLED/
            ├── manifest.json
            └── theme.css
```

## Apply the theme

1. Open **Settings → Appearance**.
2. Set **Base color scheme** to **Dark**. Tasteful OLED only changes the dark theme, so with **Light** you won't see a difference. **Adapt to system** works too, while your system is in dark mode.
3. Under **Themes**, pick **Tasteful OLED** from the list.

Obsidian saves your pick in the vault's `.obsidian/appearance.json`, so each vault is set up on its own. To use it in another vault, install it there too.

**If Tasteful OLED isn't in the list**, check that the folder is named `Tasteful OLED`, sits directly in `.obsidian/themes`, and holds both files. Then close and reopen Settings, or restart Obsidian.

To go back, pick **Default** under **Themes**.

## Update

Obsidian doesn't update themes installed by hand. To get a newer version, download `theme.css` and `manifest.json` again over the old ones, then restart Obsidian or reload the vault.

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

[generate.py](generate.py) builds the theme from the dark theme in the installed Obsidian's `obsidian.asar`. After an Obsidian update, run `./generate.py`, or `./generate.py --install` to also copy it into every vault you've opened. Bump `VERSION` in `generate.py` when the theme changes.

## License

[MIT](../../LICENSE), like the rest of the repo.
