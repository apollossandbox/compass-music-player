# Third-party code in Compass Music Player

Code that Compass Music Player adapts or ships from other projects, and on what terms. `desktop/make-page.js` copies this file
into the app (`app/THIRD-PARTY.md`), so it ships with every installer and update.

## PC Widgets, by Walid Mahmud (MIT)

<https://github.com/walidm232007-prog/PC-Widgets>

The desktop widgets (Now Playing, Launcher, Library, Feed, Messages, and Feed & Messages) are adapted from PC Widgets, a
Python/Qt widget board for Windows. Nothing of its Python runs in Compass Music Player: its design, behaviour and maths were
rewritten for Electron, and each adapted file says so in its header. What came from where:

| PC Widgets | Compass Music Player | What was adapted |
|---|---|---|
| `widgets/core/board.py` | `desktop/widgets-main.js` | the board: widgets parked on the desktop or peeked to the front with a hotkey (Ctrl+Alt+W), the three layers, placing a new widget in the first free spot, spotlighting it, presets (layouts), settling after display changes |
| `widgets/core/card.py` | `desktop/widgets-main.js`, `page/widgets.js` | sizes on a 78 px cell grid with 12 px gaps (small 2×2, medium 4×2, large 4×4), the transparent gutter, the 26 px continuous-curve corner (`squircle`), the drop outline and the glide into it |
| `widgets/core/magnet.py` | `desktop/widgets-main.js` | snapping: edges lined up or a gap apart, centres when stacked, an inset from the screen edges, each axis on its own, never onto another widget, a target that holds a little longer once caught |
| `widgets/core/displays.py` | `desktop/widgets-main.js` | each widget belongs to a display and comes back to it, inside its work area, when displays change |
| `widgets/core/store.py` | `desktop/widgets-main.js` | the saved layout with one step of backup, and never writing over a layout that failed to load |
| `widgets/core/glass.py` | `desktop/widgets-main.js`, `page/widgets.js` | frosted glass from the wallpaper: a 1/14 downscale, box-blur passes at that size (none, light and more), each widget showing its slice |
| `widgets/core/winapi.py`, `widgets/core/behind.py` | `desktop/widgets-desk.js` | the Windows desktop layer: finding Explorer's desktop windows (`Progman`, `WorkerW`, `SHELLDLL_DefView`), `HWND_BOTTOM`, bringing to the front |
| `widgets/core/startup.py`, `widgets/tray.py` | `desktop/widgets-main.js` | Start with the computer, and the tray icon that keeps the app running with Quit |
| `widgets/tiles/media.py` | `page/widgets.js` | the Now Playing tile: artwork, title, a slim progress bar with elapsed and remaining time, round transport buttons |
| `widgets/tiles/comms.py`, `widgets/tiles/headlines.py` | `page/widgets.js` | the list tiles (rows with an avatar or picture, a title and a line under it) used by Feed and Messages |
| `widgets/ui` (Gallery, On your desktop, Settings) | `page/widgets.js` | Settings › Widgets: the gallery of live previews at their real size with Add, the widgets you have with their settings |

His weather, clock, calendar, stocks, system, notes, files, timer and news tiles are not included: the Compass widgets are about
music only.

```
MIT License

Copyright (c) 2026 WALID MAHMUD

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## koffi, by Niels Martignène (MIT)

<https://koffi.dev/> · npm `koffi` 3.3.6 and its prebuilt `@koromix/koffi-win32-x64`

A foreign function interface for Node.js. On Windows, `desktop/widgets-desk.js` uses it to call `user32.dll` for the desktop
layer. Its MIT licence ships inside the installer with the package (`node_modules/koffi/LICENSE.txt`).
