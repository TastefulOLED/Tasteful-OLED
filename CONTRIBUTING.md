# Contributing

Thanks for helping. Every theme follows [the rules in the README](README.md#the-rules), and pull requests get reviewed against them.

## Adding a theme

1. Pick a slug for the app, in lowercase with hyphens: `youtube`, `google-calendar`.
2. Create `themes/<slug>/` for a userstyle or app theme file, or `scripts/<slug>/` for a userscript.
3. Copy the matching files from [templates/](templates/) into that folder and rename them:
   - `templates/app-readme.md` becomes `README.md`
   - `templates/theme.user.css` becomes `<slug>.user.css`
   - `templates/script.user.js` becomes `<slug>.user.js`
4. Replace every `APP_NAME`, `app-slug` and `example.com` placeholder.
5. Add a before and after screenshot named `before-after.png` or `before-after.webp`, about 1600px wide, with the default app theme on the left and the Tasteful OLED theme on the right.
6. Add a row for the app to the themes table in the main [README](README.md).

## Updating a theme

Bump `@version` in the file header on every change. Stylus and userscript managers only install an update when the version number goes up. Use `MAJOR.MINOR.PATCH`: patch for fixes after an app update, minor for new coverage, major for a redesign.

Update the "Tested with" line in the app's README too.

## Before you open a pull request

- Check text contrast with a tool like [WebAIM's contrast checker](https://webaim.org/resources/contrastchecker/). Body text needs 4.5:1 or more.
- Test in one Firefox-based and one Chromium-based browser if the theme is a userstyle or userscript.
- Load the page with the theme off, then on. Nothing should move or change size.

## Commit messages

Start with the app slug, then say what changed: `youtube: fix sidebar color after November update`. Use `repo:` for changes that aren't about one app.
