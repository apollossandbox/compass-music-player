# Placeholders (fix before 1.0)

Anything the owner marks as a placeholder goes here, and in the code as a `PLACEHOLDER before 1.0` comment. 1.0 does not ship until this list is empty.

| # | Where | What's there now | What 1.0 needs |
|---|---|---|---|
| 1 | Music Store › album page › Details | Generic rows: format, copies, release date, artist | Real per-release details set on the release site (credits, label, genre, notes) |
| 2 | Project page › cloud badge › status menu | Last sync time, this project's size, Sync now, Cloud settings | Redo with subscriptions: plan, space used and left, upgrade |
| 3 | Updater and installers (`desktop/main.js` › `checkForUpdates`, `.github/workflows/build-windows.yml`) | The app checks `installer/latest.json` in the GitHub repo, downloads the whole ~85 MB unsigned NSIS installer and installs it silently, then restarts (since 2.0.13); the installer is committed to the repo | A true updater (signed, small background/delta updates, rollback) and true installers (code-signed, real release hosting, other platforms), handled by the **Compass Launcher**, which is in development |
| 4 | Sound effects (`index.html` › `SOUNDS` / `sndSynth`) | Every sound is synthesized in the app as a stand-in | The sound designer's recordings (Jesse), named as in `docs/sounds/README.md`, added to `desktop/app/sounds/`. The handoff zip is `docs/sounds/Compass Sounds for Jesse.zip` |
| 5 | Mac app (`.github/workflows/build-mac.yml`, `desktop/main.js` › `checkForUpdates`) | Ad-hoc signed, not notarized: macOS asks before the first open (right-click › Open). Hotfixes install by themselves; a new full version opens the Releases page to download the new .dmg | Signed with an Apple Developer ID and notarized, with in-place updates (the Compass Launcher) |
| 6 | Weekly Luminate sales report (`backend/token-server/src/charts.js` › `luminateReport`) | Our own CSV: a header block, one summary row per release (UPC, title, artist, units, gross USD), a detail section (sale ID, UPC, title, purchase and opened time in US Eastern, ZIP, country, price) and the excluded counts | Luminate's exact file format, which it sends after it approves Compass as a reporting store. Swap only that function |
