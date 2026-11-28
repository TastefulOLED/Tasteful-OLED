# Brave OLED theme

An OLED and AMOLED friendly theme for [Brave](https://brave.com). Brave's own dark theme brought down to black, with layered surfaces you can still tell apart.

The theme only colors Brave itself: the tab strip, toolbar, address bar and new tab page. To theme the websites you visit, install the [Tasteful OLED userscript](../../README.md#install) too.

This folder also has two optional extras: a policy file that turns off Brave's built-in extras, and the new tab settings that match the theme.

## Install

1. Download [manifest.json](https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/brave/theme/manifest.json) into a folder of its own that you'll keep, for example `tasteful-oled-brave`. Brave loads the theme from that folder, so don't delete it afterward.
2. Open `brave://extensions` and turn on **Developer mode** at the top right.
3. Click **Load unpacked** and pick the folder.

On Linux you can do step 1 in one command:

```sh
curl -fLo ~/.local/share/tasteful-oled-brave/manifest.json --create-dirs https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/brave/theme/manifest.json
```

Brave doesn't update themes loaded this way, so download it again to get a newer version, then click the reload button on the theme in `brave://extensions`.

To go back to Brave's own theme, open **Settings → Appearance** and click **Reset to default** next to **Theme**.

## What it changes

- The address bar and the new tab page become #000000, so those OLED pixels switch off.
- The tab strip becomes near-black, and the toolbar and active tab stay a step above it, so you can still tell them apart.
- Brave's blue-gray surfaces become neutral gray at the same perceived lightness.

## What it leaves alone

- Text, icon and accent colors stay the ones Brave's dark theme uses.
- Websites aren't changed, dimmed or inverted.

## New tab page

The theme makes the new tab page black, but Brave draws its own background image over it. To keep it black, open a new tab, click **Customize** at the bottom right, and in **Background Image**:

1. Pick the solid color option and set it to `#000000`.
2. Turn off **Show sponsored images**.

In **Cards**, turn off the Brave News, Rewards, VPN and Talk cards. If you install the policy file below, Brave hides those cards for you.

Brave saves these settings in each profile, so set them once per profile.

## Turn off Brave's extras (optional)

[debloat.json](debloat.json) is a policy file that turns off Brave's built-in extras:

- Leo AI, including local AI models
- Rewards and Brave Ads
- Wallet, VPN, News, Talk and Playlist
- Speedreader, the Wayback Machine prompt, Email Aliases and Private windows with Tor
- Promotions and the shopping list
- Usage pings, P3A, metrics reporting and Web Discovery

It doesn't change Shields, sync, search or your extensions.

On Linux, Brave reads policy files from `/etc/brave/policies/managed/`:

```sh
sudo curl -fLo /etc/brave/policies/managed/debloat.json --create-dirs https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/brave/debloat.json
```

Restart Brave, then open `brave://policy`. Each policy should show **OK**. The policy applies to every profile on the computer, and those settings show as managed by your organization. To undo it, delete the file and restart Brave.

On Windows and macOS, Brave doesn't read JSON policy files. Set the same policies through Group Policy on Windows or a configuration profile on macOS.

## Known issues

- Menus, settings pages and side panels keep Brave's own dark colors. A browser theme can't change them.

[Report an issue](https://github.com/TastefulOLED/Tasteful-OLED/issues/new?template=broken-theme.yml).

## Tested with

Brave 1.100.59 (Chromium 158) on Linux.
