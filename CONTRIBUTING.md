# Contributing

Thanks for helping. Every site follows [the approach in the README](README.md#how-it-works), and pull requests get reviewed against it.

## How the userscript is built

People install one file, `tasteful-oled.user.js`. It's generated from:

- `src/sites/`, with one file per site
- `src/meta.json`, which holds the script's name, version and update URL
- `build.mjs`, which combines them and writes the userscript header

Don't edit `tasteful-oled.user.js` by hand. Edit the files in `src/`, then run `node build.mjs`. It needs Node.js 22 or newer and nothing else.

## Adding a site

1. Copy [templates/site.js](templates/site.js) to `src/sites/<slug>.js`, using a lowercase slug with hyphens: `youtube`, `google-calendar`.
2. Fill in the URL patterns, the `test` function and the theme code in `run()`. The comments in the template explain each field.
3. Run `node build.mjs`.
4. Add the site to the "Supported sites" table in the [README](README.md).
5. Commit the site file and the rebuilt `tasteful-oled.user.js` together.

## Changing a site

Bump `version` in `src/meta.json` on every change, then run `node build.mjs`. Violentmonkey and ScriptCat only install an update when the version number goes up. Use `MAJOR.MINOR.PATCH`: patch for fixes after a site update, minor for a new site, major for a redesign.

## No settings

The script has no options, sliders, toggles or menu commands, and pull requests that add them won't be merged. Pick the value that looks right and hard-code it.

## Before you open a pull request

- Run `node build.mjs --check`. It fails if `tasteful-oled.user.js` doesn't match `src/`.
- Install your build in Violentmonkey or ScriptCat and check the site with the theme off, then on.
- Check text contrast with a tool like [WebAIM's contrast checker](https://webaim.org/resources/contrastchecker/). Body text needs 4.5:1 or more.

## Commit messages

Start with the site slug, then say what changed: `youtube: fix sidebar color after November update`. Use `repo:` for changes that aren't about one site.
