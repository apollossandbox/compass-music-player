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
- Feed: the X-style sidebar is gone. Home, Explore and Notifications are a switch at the top of the Feed panel (like Projects | Albums in the Library), next to the search box and small buttons for writing a post, Bookmarks, Messages, your profile and More. The feed gets the width back, and your account button sits in the top-right corner as on other pages.
- Feed: For you and Following (and its Everyone and Friends) are small links at the top of the feed, like "All songs  Artists"; posts show the name with its badge, then @username and time under it; Reply, Like, Repost and Bookmark are small buttons.
- Badges: the founder (red) and verified (green) badges now come from Compass's server and show everywhere a person is named: posts, quoted posts, profiles, search, chats and group members, notifications, Explore and artist pages, on the desktop, the web and phones. Click or tap a badge (or hold it on a phone) to see what it means. Both are darker in light themes so they read on white.
- Songs in posts: a song over 20 MB is made into an MP3 for the post (320 kbps, or 256 or 192 kbps when needed), with progress, and the untouched file is kept with the post (up to 500 MB).
- Songs in posts: tick "Let people download this song" when you post it. People then get a Download button; for a big song they choose "Original (lossless)" or "Compressed (MP3)", with the size of each. Blocks and private profiles apply as everywhere else; you can always download your own.
- Songs in posts: uploading a big song no longer stops with "The cloud said 503": the server reads each part with far less work, a part the server couldn't take is sent again, and if it still fails the message says which part and that nothing was posted.
- Notification cards (likes, follows, messages) are solid enough to read on any theme and go by themselves after a few seconds (message cards a little later), even if the mouse passed over them.
- Sidebar: counts are small badges. The Feed's count (unread messages and new notifications) is a bright badge that stays until you've seen them; Library's count is a quiet one.
