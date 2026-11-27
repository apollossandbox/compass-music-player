# Pricing and subscriptions

Source: "Compass Music Player: Subscription Tiers, Monetization Architecture & Competitive Ecosystem" (owner's PDF), plus the answers below.

## Tiers
| Tier | Price | Cloud storage | Catalog album streaming | Self-hosted server | Seats | Fees and discounts |
|---|---|---|---|---|---|---|
| Free | $0 | None after the 1-week, 5 GB trial | Purchase or token only | Same Wi-Fi only | 1 | 25% marketplace fee, 10% store fee |
| Listener | $2.99/mo, ~$29/yr | 100 GB | Unlimited (day 1 and after 45 days) | None (cloud locker and stream only) | 1 | Subscribe on mobile and web (usable on desktop) |
| Artist | $4.99/mo, ~$49/yr | 500 GB | Unlimited | Anywhere (cellular + Wi-Fi) | 1 | 15% marketplace fee (annual); buyers get 10% off in the store |
| Producer | $6.99/mo, ~$69/yr | 1 TB | Unlimited | Anywhere | 1 | 15% marketplace fee (annual); 15% off in the store |
| Collective | $12.99/mo, ~$129/yr | 3 TB | Unlimited, all 6 seats | Anywhere | up to 6, with per-user storage caps | 15% marketplace fee (annual); 15% off in the store |
| Label | $49.99/mo, ~$499/yr | 10 TB | Unlimited, all 25 seats | Anywhere | up to 25, with per-user storage caps | Verified fast-track and takedown portal; 20% off in the store |

Any paid plan can add +500 GB for $2.99/mo. Permanent storage costs $25 per TB.

## iPad app (owner, 2026-11-27)
- **Compass Music Player for iPadOS** is a paid app: **$6.99**, one-time purchase.
- It has **every desktop feature** (unlike the phone app), including the Launcher's and the CD Creator's tools where iPadOS allows.
- **Bonus:** buying it includes **2 months of a subscription plan**. Which tier is still to be decided.
- The phone app stays free and lighter. 3D CD editing and the Launcher stay desktop and web only on phones; they may become a separate app.

## Rules
- **Free app:** everything Untitled does, plus more, is free out of the box. Only cloud storage and sync are paid.
- **Trial:** one week with 5 GB of cloud storage. To keep cloud files after the week, upgrade ($2.99 Listener or any higher tier). Otherwise Compass prompts the user to move their cloud files to local files on their computer, then deletes them from the cloud.
- **Payment fees:** Compass covers Stripe's processing fees; they come out of Compass's share, not the buyer's or seller's.
- **Business:** payments run through the owner's company, Keep Getting Bigger, on its existing Stripe account.
- **"X% off store"** is a discount for the subscriber as a **buyer**, not a seller fee.
- **Release windows:** for each Store album the artist chooses subscriber streaming from day 1, after a 45-day purchase-only window, or never (purchase only).
- **Streaming royalties:** a **royalty pool**. Part of subscription revenue is shared among artists in proportion to subscriber streams of their catalog albums. The share and the counting rules are still to be set.
- **Phone:** Apple and Google take 15–30% of in-app subscriptions. Known and accepted. Subscribing on the web avoids it, within the stores' rules.
- **Remote streaming from your own PC** may need a relay server for some networks. The small cost is accepted.
- **Competitors:** the owner has checked; Compass beats them on price.
- **Approvals and copyright:** see `plan-store-and-tokens.md`.

## Decided since
- **Storage provider:** Cloudflare R2. Downloads are free, the first 10 GB are free, and it is in the same Cloudflare account as the server. Revisit Backblaze B2 (cheaper per TB) only if stored data grows past tens of TB.
- **Free users after the trial:** no grace period. They move their files to local storage, and the cloud copies are deleted.

## Open
- **Store seller fee for paid tiers.** The table only gives the Free tier's 10%.
- **Royalty pool share** and how streams are counted.
