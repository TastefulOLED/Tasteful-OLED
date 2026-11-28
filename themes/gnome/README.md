# GNOME OLED theme

An OLED and AMOLED friendly theme for GNOME apps: GTK 4 and libadwaita apps, and GTK 3 apps with [adw-gtk3](https://github.com/lassekongo83/adw-gtk3). libadwaita's own dark style brought down to black, with layered surfaces you can still tell apart.

It's a user stylesheet, so it works on any desktop, not only GNOME.

## Install

### GTK 4 and libadwaita apps

Add [gtk-4.0/gtk.css](https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/gnome/gtk-4.0/gtk.css) to `~/.config/gtk-4.0/gtk.css`. This appends it, so anything already in your file stays:

```sh
mkdir -p ~/.config/gtk-4.0 && curl -fL https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/gnome/gtk-4.0/gtk.css >> ~/.config/gtk-4.0/gtk.css
```

It only applies while apps use the dark style, so turn on dark mode (**Settings → Appearance → Dark** on GNOME). Light mode stays as libadwaita ships it.

### GTK 3 apps

1. Install adw-gtk3 and set the **adw-gtk3-dark** theme, for example with `gsettings set org.gnome.desktop.interface gtk-theme adw-gtk3-dark`.
2. Add [gtk-3.0/gtk.css](https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/gnome/gtk-3.0/gtk.css) to `~/.config/gtk-3.0/gtk.css`:

   ```sh
   mkdir -p ~/.config/gtk-3.0 && curl -fL https://raw.githubusercontent.com/TastefulOLED/Tasteful-OLED/main/themes/gnome/gtk-3.0/gtk.css >> ~/.config/gtk-3.0/gtk.css
   ```

GTK 3 has no dark mode switch for stylesheets, so remove these lines again if you go back to a light theme.

### Then

Restart your apps, since GTK only reads the stylesheet at start. Flatpak apps can't see `~/.config` by default. To let them read it:

```sh
flatpak override --user --filesystem=xdg-config/gtk-4.0:ro --filesystem=xdg-config/gtk-3.0:ro
```

The files don't update themselves, so download them again to get a newer version.

## What it changes

- The view, the surface behind lists, text and content, becomes #000000, so those OLED pixels switch off.
- Every other surface moves down by the same perceived amount, so each layer stays a step above the one below it. Windows end up at #020202, header bars and sidebars at #0f0f0f, and dialogs and popovers at #181818.
- libadwaita's slightly blue surfaces become neutral gray at the same perceived lightness.

## What it leaves alone

- Text, the accent color you picked, and the destructive, success, warning and error colors are libadwaita's.
- Cards, buttons and other controls drawn as a translucent layer over their surface keep libadwaita's transparency, so they follow the darker surfaces on their own.

## Known issues

- It doesn't theme GNOME Shell itself (the top bar, the overview, notifications), only apps.

[Report one](https://github.com/TastefulOLED/Tasteful-OLED/issues/new?template=broken-theme.yml).

## Tested with

libadwaita 1.10.0, GTK 4.24.2, and GTK 3.24.52 with adw-gtk3 6.5 on Linux, with the Adwaita and GTK widget demos and pavucontrol.

## Building

[generate.py](https://github.com/TastefulOLED/Tasteful-OLED/blob/main/themes/gnome/generate.py) reads the dark surface colors from the installed libadwaita, using `gresource` from glib2's dev tools. After a libadwaita update, run `./generate.py`, or `./generate.py --install` to also copy both files into `~/.config` (this replaces your `gtk.css` files).
