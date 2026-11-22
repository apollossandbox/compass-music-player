# Current batch (16/30)

Items land here as they are built and tested; the batch ships at 30.

Last release: 1.29.2 (cloud badge, no target release, data folder button removed; shipped because the owner said "push when done").

1. Cloud badge fills from the bottom like something pouring in while this project's files upload; a small % next to it.
2. Upload widget, bottom right: a pill with the song going up and its bar (click for the full list with each file's bar); "All uploaded" when done, then it goes away. Toasts move up while it shows, and a hidden toast no longer blocks clicks.
3. Albums that aren't Store token albums say Local album.
4. CD Player: the toggle shows the Library icon (it takes you back).
5. CD Player: search, sort (Recent, Name, Artist, Year, Tracks) and show (All, Projects, Digital albums, Local albums, Standalone CDs); arrows step through the matching discs.
6. Turning on the cloud shows a checklist of what to upload (nothing uploads unless chosen).
7. Sync sends the library list first (projects show on other devices right away), then cover art, then songs, four at a time; the list goes up again at the end.
8. Web app: songs still uploading from a computer show greyed with "Uploading…" and fill in as they arrive; the library list can be up to 60 MB. (Server, deployed.)
9. Load disc plays the album on the click; the case opens, shows the disc, puts it back and closes.
10. CD Player has two modes: Simple (one disc at a time, with the song list island on the right) and Advanced (the full viewer with backgrounds and the rest). A button bottom left switches; it hides with the other controls (H). The player remembers the last mode.
11. The song list (viewer and CD Player) shows the playing song with bars and a bold white title, like the Library.
12. CD Creator moved into the Library: the disc button in the Library opens it; the sidebar keeps CD Player.
13. CD Creator › View models: the Case / CD switch is hidden (M still switches).
14. Tracklists: no "Time" heading (the times stay).
15. Simple CD Player: H hides the controls.
16. Uploads are chosen one by one by default (checklist, cloud badge, ··· menu); Settings › Cloud library › What syncs has Chosen or Full sync (the whole data folder).
