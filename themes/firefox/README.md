# Firefox OLED theme

An OLED and AMOLED friendly theme for [Firefox](https://www.firefox.com). Firefox's own dark theme brought down to black, with layered surfaces you can still tell apart.

The theme only colors Firefox itself: the tab strip, toolbar, address bar, menus, sidebar and new tab page. To theme the websites you visit, install the [Tasteful OLED userscript](../../README.md#install) too.

This folder also has an optional policy file that turns off Firefox's telemetry, sponsored content and AI features.

## Install

[Install Tasteful OLED from addons.mozilla.org](https://addons.mozilla.org/firefox/addon/tasteful-oled/) and click **Add to Firefox**. Firefox switches to the theme right away and keeps it up to date.

To go back to Firefox's own theme, open `about:addons`, go to **Themes** and enable **System theme — auto** or **Dark**.

## What it changes

- The selected tab, the address bar and menus become #000000, so those OLED pixels switch off.
- The new tab page and the sidebar become near-black, and the toolbar and tab strip stay a step above them, so you can still tell them apart.
- Firefox's violet-tinted grays, and the violet-to-orange gradient over the tab strip, become neutral gray at the same perceived lightness.
- Text, icons and accents, which Firefox also tints violet, become neutral gray at their own lightness. The violet outline around the selected tab is removed.

## What it leaves alone

- Websites aren't changed, dimmed or inverted.
- Firefox's own pages, like Settings and `about:addons`, keep Firefox's dark colors. A browser theme can't change them.

## Turn off Firefox's extras (optional)

[debloat.json](debloat.json) is a policy file that turns off:

- Telemetry, studies and the feedback commands
- Every AI feature: the sidebar chatbot, smart window, page assist, link preview summaries and the machine learning engine, all blocked and locked
- Sponsored shortcuts and stories, Pocket, weather and widgets on the new tab page, which keeps only the search box
- Firefox Suggest, including sponsored suggestions
- Mozilla's recommendations, What's New, onboarding and Firefox Labs
- The built-in VPN, visual search and the shopping assistant
- The default browser check, the default bookmarks and the first run and update pages

It doesn't change your search engine, sync, passwords or extensions.

On Linux, Firefox reads the policy file from `/etc/firefox/policies/`:

```sh
sudo curl -fLo /etc/firefox/policies/policies.json --create-dirs https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/firefox/debloat.json
```

On Windows and macOS, save it as `policies.json` in a `distribution` folder inside the Firefox install folder, for example `C:\Program Files\Mozilla Firefox\distribution\policies.json` or `/Applications/Firefox.app/Contents/Resources/distribution/policies.json`.

Restart Firefox, then open `about:policies`. Each policy should be listed under **Active**, and **Errors** should be empty. The policy applies to every profile on the computer, and Firefox shows that it's managed by your organization. To undo it, delete the file and restart Firefox.

## Known issues

- An unfocused Firefox window draws its surfaces a little lighter than the theme sets. Firefox does this on its own for inactive windows.

[Report an issue](https://github.com/TastefulOLED/Tasteful-OLED/issues/new?template=broken-theme.yml).

## Tested with

Firefox 161 on Linux.
