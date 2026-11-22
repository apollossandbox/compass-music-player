# Current batch (5/30)

Items land here as they are built and tested; the batch ships at 30.

Last release: 1.29.0 (export options and CD kit for the Store, families for deluxe and sequels, sidebar clicks, Store pose; shipped because the owner said "push everything").

1. Tempo/key analysis runs in a background worker, so the app never freezes while songs are analysed; it saves and redraws in batches.
2. Songs that failed analysis no longer get re-read on every launch (missing files are skipped; other errors retry once a day).
3. Background colour blobs stay still (moving them under glass panels kept the GPU busy); the logo turns only while music plays.
4. 3D views draw only when something moves; the idle sway in the Store and CD Player draws at 30 fps.
5. Local albums: no lending, selling or ownership history; they can still be shared by link.
