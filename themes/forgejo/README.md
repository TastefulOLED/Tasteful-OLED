# Forgejo OLED theme

An OLED and AMOLED friendly theme for [Forgejo](https://forgejo.org). Forgejo's own dark theme brought down to black, with layered surfaces you can still tell apart.

Forgejo themes are installed on the server, so you need admin access to the Forgejo instance. Once it's installed, every user on the instance can pick it.

## Install

1. Find your instance's custom folder. It's shown as **Custom file root path** in **Site administration → Configuration**. On the Arch Linux package it's `/var/lib/forgejo/custom`, and in the official Docker image it's `/data/gitea`.
2. Download [theme-tasteful-oled.css](https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/forgejo/theme-tasteful-oled.css) into `public/assets/css/` inside that folder. Keep the file name: Forgejo takes the theme's name from it.
3. In `app.ini`, add `tasteful-oled` to `THEMES` in the `[ui]` section. Keep the themes that are already listed:

   ```ini
   [ui]
   THEMES = forgejo-auto,forgejo-light,forgejo-dark,tasteful-oled
   ```

   To make it the default for new users and signed-out visitors, also set `DEFAULT_THEME = tasteful-oled`.
4. Restart Forgejo.
5. Pick **tasteful-oled** in **Settings → Appearance**.

On the Arch Linux package you can do step 2 in one command:

```sh
sudo curl -fLo /var/lib/forgejo/custom/public/assets/css/theme-tasteful-oled.css --create-dirs https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/forgejo/theme-tasteful-oled.css
```

Forgejo doesn't update theme files, so download it again to get a newer version.

## What it changes

- The navigation bar and footer become #000000, so those OLED pixels switch off.
- The page, boxes, cards, menus, inputs and hover states move down by the same perceived amount, so each layer stays a step above the one below it.
- Forgejo's blue-gray surfaces become neutral gray at the same perceived lightness.
- The Actions log, code blocks and console colors are darkened to match.

## What it leaves alone

- Forgejo's orange accent, links, labels, and status, diff and badge colors stay the ones Forgejo ships.
- Avatars, images and other content aren't dimmed or inverted.

## Known issues

None yet. [Report one](https://github.com/TastefulOLED/Tasteful-OLED/issues/new?template=broken-theme.yml).

## Tested with

Forgejo 17.0.2 on Linux.
