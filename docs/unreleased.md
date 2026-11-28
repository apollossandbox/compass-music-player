# Unreleased

Finished work that has no version yet. `desktop/make-page.js` puts these lines at the top of `CHANGELOG.md`.
On release, move them into the page's `CHANGELOG` under the new version and empty this list.

- Calls: voice and video calls in one-to-one chats. Call from a chat's header; an incoming call pops up in the corner with Accept and Decline and its own ringtone (Settings › Notifications › Call ringtone turns it off).
- Calls: while you're on a call a bar stays at the top of every page with the timer, mute, camera, screen sharing, call settings and hang up. Expand it into the call window to see their camera or screen large, yourself small, and go full screen.
- Calls: share your screen or one window, picked from thumbnails. On Windows, "Include computer sound" sends what your computer plays, so producers can play their DAW for the other person in stereo.
- Calls: pick your microphone, camera and speakers in call settings, switch cameras, and turn your camera on or off mid-call.
- Calls: "Missed call", "Call declined" and "Call · 3:12" lines appear in the chat, with Call back on missed calls; a missed call also pops up in the corner.
- Calls are private: voice, video and screens go straight between the two computers, encrypted. Compass's server only rings and passes on the connection details, which are end-to-end encrypted too, and keeps only who called whom, when and for how long.
- Calls follow your message rules: only people you can message can call you, blocks stop calls both ways, and a chat or person you muted rings quietly.
- Instrumentals: every project has an Instrumentals drawer next to Undesignated. Move songs in and out from a song's menu, drag them in and out, or add audio files straight into it with Add instrumentals…. Hide it in a project's details, or everywhere in Settings.
- Link a song to its instrumental: "Link instrumental…" on a song, "Link to song…" on an instrumental, from the project or anywhere in your library. A song can have several instrumentals.
- A linked instrumental shows as "Instrumental name (Song name)". Click the song's name to play the song; click the rest of the row to play the instrumental. Songs with an instrumental get a small Instrumental label that plays it.
- The song menu has Play song / Play instrumental, Go to, and Unlink. Deleting either song removes the link. Duplicate keeps the drawer and the links.
- Export as .zip puts the instrumentals in an Instrumentals folder and keeps the links; importing that zip, or a project download, puts them back in the drawer, linked.
- Undesignated and Instrumentals play as their own lists: clicking a song there plays that drawer alone, and playing the project never includes them. This works on phones and the web too, where drawer songs can now be played and have their full menu.
- Discs can be taken out of album playback: turn off "Play with the album" in a disc's ⋯ menu. Playing the project, the CD Player, Add to queue and shuffle skip it, its header says "Not in album playback", and clicking one of its songs plays that disc alone.
- Library › Undesignated (next to All songs and Artists): every project's undesignated songs in one place, grouped by project. Click a song to play that list on its own.
- Undesignated folders: make folders in Library › Undesignated, drag songs in and out (or use Move to folder), and right-click a folder to convert it into a project. Its songs become the new project's tracklist and leave Undesignated.
- Move to Undesignated in a project's menu puts all its songs into an Undesignated folder named "Project (undesignated)" and archives the project as it was. Archive on its own still only archives.
- On phones and the web: the Instrumentals drawer, song links, Play with the album for discs, Library › All songs and Undesignated with folders, Convert to project and Move to Undesignated all work, and sync with the desktop app.
- Fixed: removing an undesignated song from a project on the phone or web didn't remove it.
- Messages on the web and on your phone: open Messages from the sidebar (computer) or the chat button at the top (phone). The same end-to-end encrypted chats as the desktop app, and you can talk between the desktop app and a browser.
- Turn messages on in a browser with your messages PIN. On a new phone or computer, enter your PIN to read your old messages; after 10 wrong PINs the backup locks and you can reset your message keys.
- In a browser: reply, react, forward, edit, delete for you or for everyone, pin messages, polls, disappearing messages, search in a chat, Seen ticks, and the people, roles and invite links of groups and channels.
- Send pictures, any file up to 25 MB, songs from your cloud library and voice messages (tap the microphone, then Send) from a browser or phone. Files are encrypted on your device.
- Chat folders, pinned and archived chats, Saved Messages and message requests (Accept, Delete or Block) work in a browser too. New messages pop up as a card when you're not in that chat.
- Invite links made in a browser open Compass Music Player on the web (…/app?join=…); the desktop app's "Join with a link" accepts them too.
- Public channels say "not end-to-end encrypted" in the browser too. Calls stay a desktop app feature.
- Admin panel: a Messages page with counts (chats, groups, channels, messages per day), open reports, the storage chat files use, public channels to read and take down, and banning an account from Messages. It never shows what people write in encrypted chats.
