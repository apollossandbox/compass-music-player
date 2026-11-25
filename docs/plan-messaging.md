# Messaging: end-to-end encrypted DMs and groups (X / Telegram style)

Owner request, 2026-11-25: "encrypted x/telegram style messaging for dms, groups".
Messaging builds on the new profiles (docs/plan-profiles.md): handles, follows and blocks.

## What people get

- **Messages tab** (desktop sidebar page, web and phone tab): a list of chats with picture, name, last message preview (decrypted on the device), time and unread dot. Search people. New message.
- **Chat screen:**
  - bubbles, day separators, delivered/read ticks
  - typing indicator
  - reply to a message, react with an emoji, edit and delete for everyone (within 24 h), copy
- **Attachments:**
  - pictures
  - voice notes
  - songs and projects from your library: they send a share card that plays inline, using the link-sharing system
  - digital albums you own (shows the album card)
- **Groups:** a name and picture, up to 100 members, admins add or remove people, leave the group, mute.
- **Message requests (like X):**
  - People you follow, or who follow you back, land in the inbox.
  - Others land in Requests: accept, delete, or block.
  - A setting "Allow messages from: Everyone / People you follow / Nobody".
- **Encryption badge:** each chat shows a lock and "End-to-end encrypted". A "Verify" screen shows a safety number (a short code to compare in person) per contact.
- **Devices:** the same account on desktop and phone sees the same chats. A new device unlocks the chat history with a PIN (X does the same).

## Sharing files in chats (owner, 2026-11-25)

- **Files sent in a chat** (pictures, voice notes, any file up to 25 MB):
  - They are end-to-end encrypted and count against nobody's cloud storage.
  - Their download link lasts **one week**. After that the link says it expired, and an hourly cleanup deletes the file.
- **Files already in your cloud** (songs, project files):
  - They are shared by reference and **don't expire** while the file stays in your cloud. If you remove it, the link says so.
  - They are not end-to-end encrypted, because cloud files are stored as uploaded. Chat members can play them, with seeking.
- **Downloading** any shared file to your computer or phone is **free**.
- **Saving** a shared file into **your** cloud counts against **your** storage. A full cloud refuses the save, and downloading still works.
- Encrypted chat files are saved by the app: it decrypts them on your device and uploads them like any file.
- Server: migration 012, `PUT /att` (sets `expires`), `POST /cloudref`, `GET /ref/:id`, `POST /save`, and the hourly cron in wrangler.toml.

## Encryption design

The server only ever stores encrypted messages it cannot read.

- **Identity and device keys:**
  - Each device makes its own ECDH P-256 key pair (WebCrypto; works in Electron and every browser) plus an ECDSA signing key.
  - The private keys never leave the device unencrypted.
  - Public keys are published to the server per device.
- **Direct messages:**
  - Each message gets a fresh random AES-256-GCM key.
  - The message is encrypted once.
  - The message key is wrapped for every device of the recipient and of the sender (ECDH + HKDF → AES-KW). The server stores the ciphertext plus one wrapped key per device.
- **Groups:** sender keys.
  - Each member has a group sending key, shared with each member device through the DM wrapping above.
  - The key rotates when someone leaves or is removed, so ex-members can't read new messages.
- **Signatures:** every message is signed with the sender's device signing key. The receiving device checks the signature against the sender's published device list.
- **Safety number:** a hash of both people's identity keys, shown as 60 digits / a QR code. A warning appears when a contact's keys change.
- **History on a new device (PIN backup):**
  - The account's identity key is encrypted with a key derived from the user's 4–6 digit PIN, combined with a random server-held secret.
  - The server releases its secret only after a correct PIN check, with a hard limit: 10 wrong tries locks the backup, and the user must reset, which loses old history but keeps the account.
  - A short PIN therefore can't be brute-forced offline.
- **Attachments:** encrypted on the device with their own key (AES-GCM). They are uploaded to R2 as an opaque blob, and the key travels inside the encrypted message.
- **Server knows only:** who talks to whom and when, message sizes, and group membership. That's needed for delivery and for blocking abuse. It never sees text, pictures or attachment names.

## Server (worker, D1, R2)

- **Tables:**
  - `devices(uid, device_id, ecdh_pub, sign_pub, name, created, last_seen)`
  - `chats(id, kind dm|group, name_enc, created_by, created)`
  - `chat_members(chat_id, uid, role, joined, muted, last_read)`
  - `messages(id, chat_id, sender_uid, sender_device, at, ciphertext, edited, deleted)`
  - `message_keys(message_id, device_id, wrapped)`
  - `key_backups(uid, blob, server_secret, tries, locked)`
  - `msg_settings(uid, allow)`
- **Routes:**
  - device register/list
  - chat create/list, members add/remove/leave
  - send (with wrapped keys)
  - fetch since cursor
  - mark read, typing
  - requests accept/delete
  - backup put/unlock
  - attachment upload/download
- **Real time:**
  - one Durable Object per chat for push over WebSocket (typing, new message)
  - fall back to polling every few seconds when WebSockets are not available
  - unread counts go to the sidebar badge
- **Abuse:**
  - per-user send rate limits
  - blocked users can't message
  - Report sends the reported messages, decrypted by the reporter's device and attached on purpose, to /admin.

## Build order

1. Profiles and follows ship first (in progress).
2. Crypto library: one shared module used by the desktop, web and phone. Unit tests: wrap and unwrap across devices, group key rotation, signature checks, PIN backup lockout.
3. Server routes and the Durable Object, with tests.
4. Web/phone Messages tab.
5. Desktop Messages page (talks to the server through the existing cloud bridge, so no new installer is needed if WebSockets work from the page; otherwise polling).
6. Requests, groups, attachments, safety numbers.
