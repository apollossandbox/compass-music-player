# Unreleased

Finished work that has no version yet. `desktop/make-page.js` puts these lines at the top of `CHANGELOG.md`.
On release, move them into the page's `CHANGELOG` under the new version and empty this list.

- The Feed page looks like X: a sidebar on its right with Home, Explore, Notifications, Messages, Profile, More, a big Post button and your account at the bottom. Feed and Messages are panels you can swap by dragging a header onto the other, put side by side or one above the other, or let one fill the page. Compass Music Player remembers how you arranged them.
- Explore shows the latest posts, people to follow and the most played songs of the week. Notifications shows likes, replies, new followers and follow requests.
- Artists can post songs in the feed: from a project (its current version) or a file, with their own player in your current theme, the project's theme or your own colours. Anyone can play them, add them to their Library (they stream from the post) and see how many plays they have. Artists see plays, listeners, library adds and likes per song, from the post and from the Artist profile tab.
- A Message button floats above the player bar on every other page: it opens your messages in a small window.
- Cover art in the CD Creator: next to CD and Vinyl there is now Cover art, a square album cover (3000 × 3000 px) in its own tab. It starts from your project's cover and has the same layers, text, shapes, photos and backgrounds.
- Cover art has its own panel in Simple and Advanced: cover layouts, title and artist at the top, middle or bottom, a Parental Advisory label, and no CD-only parts (case, song list, spines, 3D).
- Use as cover art makes your design the project's cover (the old cover stays in its covers). Export it as PNG or JPEG at 3000 or 1500 px.
- Make one from the + next to the CD Creator's tabs (New cover art), or with CD | Vinyl | Cover art. It saves with the project, travels in the editable design file and opens again after a restart.
- One song menu everywhere (desktop, web and phone), laid out like Untitled's: the project name on top, then Play, Open in your DAW, Add to queue · Details…, Rename, Edit · Export, Move, Duplicate, Add to, Song folder, Status, Versions · Move to undesignated, Remove from project, Delete. The ⋯ on a song and right-click both open it.
- New Versions › in the song menu: see every version with the active one ticked, click one to switch to it, or Add new version… and Manage versions….
- Replace audio now keeps the old audio: the new file becomes a new version and the active one, so you can switch back under Versions. It works on the web and phone too.
- The song's Details sheet is grouped like Untitled's: Share · Insights, Notes, Replace audio, Add to queue · Export, Move, Duplicate · DAW and more tools · Remove, Delete.
- A version's ⋯ on the versions screen now has Make active, Rename, Export and Delete.
- Web: Status › and Add to › in the song menu, and Duplicate makes a real copy of the song (like the desktop app). Phones can switch, add and manage versions.
- New App theme editor (Settings › Appearance, or the Themes window): make your own app theme on top of any style. Pick the app font and title font from every font installed on your computer (with search and previews), and set the text colours, accent, background (with an optional gradient), panels, corner roundness, 3D buttons and cover shadow, for light and dark. Changes show live, and the editor warns when text would be hard to read.
- Save as many of your own themes as you like: name them, rename, delete, or reset to the style they're built on. They show in the Themes window and in Settings › Style.
- A project's Theme & background window has "Use as app theme": it turns the project's colours, gradient and fonts into an app theme for the whole app.
- 3D buttons and the cover shadow now follow the theme you pick: Classic and Night Shift turn them off, the others turn them on, and your own themes use what they were saved with. You can still switch them afterwards.
- A project's Text & fonts colours and fonts now show as you pick them, and they apply even while Crystal, Movie or Chrome override project themes.
- A project's text colours no longer leak into lists on other pages.
- Fixed: changing a project's Text & fonts colour or font could make its page flicker between two colours (and keep flickering after the window closed).
- Your own Text & fonts colours show exactly as you picked them: the app no longer adjusts them for contrast on that project's page.
