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
- Songs from other people are tagged with who sent them. Add a song from a chat (a direct message, group or channel) or a song post, reply or thread in the Feed to your Library, and it shows a small tag with their artist name (or @username) and picture: in All songs, in project tracklists, in Details and at the top of the song's menu. Songs you made yourself never get one.
- Click the tag to go where it came from: Messages opens at that chat, scrolled to the message it came in and lit up, or the Feed opens the post or thread. Right-click the tag (or its arrow) for View profile, Message them and Remove tag. Remove tag is also in the song's menu.
- If the message or post is gone (deleted, disappeared, a chat you left), Compass Music Player says so and offers their profile instead. If you blocked them or they blocked you, the name still shows but their profile and chats don't open.
- The tag stays when you move, duplicate or add the song to a project, and your phone and the web show it too (tap it for their profile or Remove tag). A project exported as a release zip writes it into each song's comment tag.
- The tag is only in your own library, like the song itself: it keeps who sent it and where, never what the message said.
- The player bar's waveform shows for songs playing from the cloud or another device too, and for a song that was already in the bar when the app opened.
- Crystal starts with flat buttons again: switching to another style and back no longer leaves 3D buttons on (Crystal, Classic and Night Shift are flat by default; you can still turn 3D buttons on).
