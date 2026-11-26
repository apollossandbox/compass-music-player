# Unreleased

Finished work that has no version yet. `desktop/make-page.js` puts these lines at the top of `CHANGELOG.md`.
On release, move them into the page's `CHANGELOG` under the new version and empty this list.

- New App theme editor (Settings › Appearance, or the Themes window): make your own app theme on top of any style. Pick the app font and title font from every font installed on your computer (with search and previews), and set the text colours, accent, background (with an optional gradient), panels, corner roundness, 3D buttons and cover shadow, for light and dark. Changes show live, and the editor warns when text would be hard to read.
- Save as many of your own themes as you like: name them, rename, delete, or reset to the style they're built on. They show in the Themes window and in Settings › Style.
- A project's Theme & background window has "Use as app theme": it turns the project's colours, gradient and fonts into an app theme for the whole app.
- 3D buttons and the cover shadow now follow the theme you pick: Classic and Night Shift turn them off, the others turn them on, and your own themes use what they were saved with. You can still switch them afterwards.
- A project's Text & fonts colours and fonts now show as you pick them, and they apply even while Crystal, Movie or Chrome override project themes.
- A project's text colours no longer leak into lists on other pages.
- Fixed: changing a project's Text & fonts colour or font could make its page flicker between two colours (and keep flickering after the window closed).
