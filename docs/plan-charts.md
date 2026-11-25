# Chart tracking (Billboard / Luminate)

Owner, 2026-11-25: "save the billboard talk for later after the next update and ask if we should proceed."
**After the next update ships, ask the owner whether to start building this.**

## How it works

Billboard's charts are built from **Luminate** data. Compass Store sales only count once they reach Luminate. There are two ways to get them there:

1. **Compass becomes a Luminate reporting store.**
   - Apply as an online store. Once approved, upload a weekly sales file by their deadline (for example 1pm Eastern on the Friday after a release week).
   - Their team tests a sample file first, then sends the file format.
   - Sales from our own store count as "direct-to-consumer", the same group as Bandcamp.
2. **Go through a company that already reports.**
   - Artist-sales platforms such as EVEN send sales to Luminate for you.
   - A distributor gets the music onto Apple and Amazon, whose sales already count.
   - This is faster, but the sales don't happen in Compass.

## What the Store needs first

- **Paid checkout.** Today copies come only from free claims, redeem codes (cards) and admin grants, and free copies never count. Real payments are needed (Stripe), with US billing addresses.
- **UPC per album and ISRC per song**, registered with Luminate (about 2–3 business days). Project metadata already has `upc` and `isrc` fields; Store releases don't carry them yet.
- **Price floor:** digital albums cost at least **$7.99** (2025 rules). The admin panel currently allows $0.
- **Redemption:** since 2025, a digital album sold on an artist's or store's own site only counts once the buyer redeems it. Being built now: albums arrive sealed and the buyer taps Open album, which the server records (branch `bh-seal`).
- **Bot protection:**
  - A captcha at checkout.
  - One copy per account (already enforced).
  - A store that sends bad data 3 times in 12 months gets at least a 90-day suspension.
- **Exclusive versions:** at most 4 store-exclusive digital versions per album, ever. This matters for numbered editions and alternate CD designs.
- **Redeem-code cards** look like Billboard's "Smart Media" albums. Those count only through Luminate-approved Smart Media vendors, which is a separate application for later.

## Compliance

- **Sales tax** on digital goods varies by US state; Stripe Tax can handle it.
- **Records:** keep receipts, refunds and an audit trail for every sale. Luminate audits the data.

## Who does what

**Claude builds:**
- Stripe checkout with a captcha
- UPC/ISRC fields with checks in the admin panel
- a warning for prices under $7.99
- redemption records
- a weekly Luminate report generator, built to their exact file format after approval

**The owner:**
- applies to Luminate with business details
- gets UPCs (GS1 or a distributor)
- opens a Stripe account

## Caveats

Some figures come from news coverage of the 2025 rule changes, and sources disagree on exact start dates. Luminate's full eligibility guide requires a login, so confirm the numbers when applying.

## Sources

- https://support.luminatedata.com/portal/en/kb/articles/become-a-data-provider
- https://support.luminatedata.com/portal/en/kb/articles/how-do-brick-mortar-and-online-retailers-apply-to-become-sales-reporters
- https://support.luminatedata.com/portal/en/kb/articles/how-do-i-get-my-music-tracked-by-luminate-data
- https://support.luminatedata.com/portal/en/kb/articles/what-are-the-weekly-deadlines-for-sales-to-be-reported
- https://help.even.biz/en/articles/10008076-how-do-i-get-my-sales-reported-to-the-billboard-charts
- https://americansongwriter.com/how-billboard-aims-to-stop-chart-manipulation-with-new-rules
- https://www.hypebot.com/bandcamp-changed-default-pricing-to-match-new-chart-rules/
- https://www.billboard.com/business/business-news/billboard-smart-media-albums-chart-eligible-sales-format-1236334638/
