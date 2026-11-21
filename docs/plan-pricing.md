# Pricing and subscriptions

Source: "Compass Music Player: Subscription Tiers, Monetization Architecture & Competitive Ecosystem" (owner's PDF), plus the answers below.

## Tiers
| Tier | Price | Cloud storage | Catalog album streaming | Self-hosted server | Seats | Fees and discounts |
|---|---|---|---|---|---|---|
| Free (after trial) | $0 | 5 GB (locked over 5 GB) | Purchase or token only | Same Wi-Fi only | 1 | 25% marketplace fee, 10% store fee |
| Listener | $2.99/mo, ~$29/yr | 100 GB | Unlimited (day 1 and after 45 days) | None (cloud locker and stream only) | 1 | Subscribe on mobile and web (usable on desktop) |
| Artist | $4.99/mo, ~$49/yr | 500 GB | Unlimited | Anywhere (cellular + Wi-Fi) | 1 | 15% marketplace fee (annual); buyers get 10% off in the store |
| Producer | $6.99/mo, ~$69/yr | 1 TB | Unlimited | Anywhere | 1 | 15% marketplace fee (annual); 15% off in the store |
| Collective | $12.99/mo, ~$129/yr | 3 TB | Unlimited, all 6 seats | Anywhere | up to 6, with per-user storage caps | 15% marketplace fee (annual); 15% off in the store |
| Label | $49.99/mo, ~$499/yr | 10 TB | Unlimited, all 25 seats | Anywhere | up to 25, with per-user storage caps | Verified fast-track and takedown portal; 20% off in the store |

Any paid plan can add +500 GB for $2.99/mo. Permanent storage costs $25 per TB.

## Rules
- **Trial:** 14 days of Artist (500 GB). Afterwards, files stay playable, but uploading and downloading lock until the user subscribes.
- **"X% off store"** is a discount for the subscriber as a **buyer**, not a seller fee.
- **Release windows:** for each Store album the artist chooses subscriber streaming from day 1, after a 45-day purchase-only window, or never (purchase only).
- **Streaming royalties:** a **royalty pool**. Part of subscription revenue is shared among artists in proportion to subscriber streams of their catalog albums. The share and the counting rules are still to be set.
- **Phone:** Apple and Google take 15–30% of in-app subscriptions. Known and accepted. Subscribing on the web avoids it, within the stores' rules.
- **Remote streaming from your own PC** may need a relay server for some networks. The small cost is accepted.
- **Competitors:** the owner has checked; Compass beats them on price.
- **Approvals and copyright:** see `plan-store-and-tokens.md`.

## Open
- **Storage cost vs price.** Cloudflare R2 costs about $15 per TB per month. A full Artist plan costs $7.50 against $4.99, Producer $15 against $6.99, Label $150 against $49.99, and the +500 GB add-on $7.50 against $2.99. This only works if average use stays low (about 25%), or with cheaper storage such as Backblaze B2 (about $6 per TB, free downloads through Cloudflare).
- **Free users over 5 GB after the trial** keep costing storage. Proposed: delete anything over 5 GB after a 90-day grace period, with email warnings.
- **Store seller fee for paid tiers.** The table only gives the Free tier's 10%.
- **Royalty pool share** and how streams are counted.
