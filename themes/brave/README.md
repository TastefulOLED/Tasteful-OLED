# Brave OLED setup

Brave has its own OLED dark mode, so there's no theme to install. Turn it on in Brave's settings:

1. Open `brave://settings/appearance` and open the **Themes and colors** page.
2. Select the base color.
3. Turn on **Ultra dark theme**.

Brave's ultra dark mode only colors Brave itself. To theme the websites you visit, install the [Tasteful OLED userscript](../../README.md#install) too.

This folder also has two optional extras: a policy file that turns off Brave's built-in extras, and new tab settings that keep the new tab page black.

## New tab page

Brave draws its own background image on the new tab page. To keep it black, open a new tab, click **Customize** at the bottom right, and in **Background Image**:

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

[Report an issue](https://github.com/TastefulOLED/Tasteful-OLED/issues/new?template=broken-theme.yml).

## Tested with

Brave 1.100.59 (Chromium 158) on Linux.
