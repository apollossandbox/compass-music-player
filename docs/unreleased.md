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

Needs the next installer (desktop widgets change the app's shell, so they can't arrive as a quick fix):

- Desktop widgets: Now Playing, Launcher, Library, Feed, Messages, and Feed & Messages in one card, as small rounded glass cards on your desktop. Add them in Settings › Desktop widgets › Widgets…, from a gallery with live previews.
- Now Playing widget: the small card has the cover, the song, play/pause and next. Click it and it opens into the big Now Playing card: the cover, a progress bar in the song's colours, previous/play/next, volume and Compass Connect.
- Launcher widget: open your DAWs and your recent FL Studio projects in one click. Library widget: your recent or pinned projects and albums; click to play one or open it, and search in the large size.
- Feed and Messages widgets: the latest posts (For you or Following) with likes, and your unread chats with a quick reply. Tap one to open it in the app. Signed out, they ask you to sign in.
- Widgets wear your theme: every style, your own themes from the theme editor, light and dark, and Crystal's colours from what's playing. You can also give one widget a style of its own.
- Put widgets on the desktop (under your windows), floating, or always on top. They line up with each other and the screen edges as you drag, with guides. Lock widgets stops dragging. Alt and the arrow keys move a selected widget.
- Ctrl+Alt+W brings every widget to the front and sends them back; you can change it in Settings. Save layouts of your widgets and switch between them.
- With widgets out, closing the window keeps Compass Music Player running in the tray, and the music keeps playing. Quit from the tray closes everything. "Start with the computer" brings your widgets back when you sign in to your computer.
