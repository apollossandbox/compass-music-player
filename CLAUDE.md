# Working on Compass Music Player

## Releasing (batch mode is off)
- Build and test each of the owner's fixes and features in the real Electron app, then ship it when it's done: changelog entry, commit, push, and run the Windows build (Actions › Build Windows installer). Several requests finished together can share one version.
- The owner turned batch mode off on 2026-11-22. If they turn it back on, go back to collecting 30 items in `docs/batch.md` before pushing.

## Building
- The Windows installer is built on GitHub Actions (`.github/workflows/build-windows.yml`); Wine doesn't work in the cloud container. Never ship an installer under 20 MB.
- `desktop/online.json` (sign-in config) is never committed; the build gets it from the `ONLINE_JSON` secret.

## Placeholders
- When the owner says "mark as placeholder", add it to `docs/placeholders.md` and put a `PLACEHOLDER before 1.0` comment at that spot in the code. Everything on that list must be fixed before 1.0.
