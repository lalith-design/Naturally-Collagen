# SmokeBag lead pipeline (Instagram outreach)

Finds beauty brands shaped like Skinade, our converted client: an independent brand with
20K–80K Instagram followers and 20–50 active Meta ads. Every number comes from Meta's
own Ad Library, not from a guess.

## Why these constraints
- **20–50 active Meta ads** means the brand buys ads and tests creative every month, but isn't a
  mega-advertiser with an in-house studio or agency. Skinade runs 41.
- **20K–80K IG followers** means big enough to have budget, small enough that the founder or a
  small team reads the DMs. Skinade has 48K.
- Earlier outreach (about 2,800 sends) mostly went to household names (Olaplex, Sol de Janeiro,
  Medik8...), which is why it didn't convert.

## How it works
1. **Candidate research** (Claude sub-agents, web search). They build brand lists by segment and
   market. Every brand already in the "All Leads" sheet is excluded by name and by IG handle.
2. **Ad Library discovery** (`discover.js`). Keyword searches in the Meta Ad Library
   (GB/US/AU/IE/CA) surface pages that are advertising right now.
3. **Verification** (`verify.js`), run in a headless browser (Higgsfield sandbox):
   - finds the brand's Facebook page in the Ad Library and reads the **exact active-ad count**;
   - when the count is 12–80, opens one ad's "About the advertiser" panel and reads the
     **linked Instagram handle, follower count and verified badge** (Meta's `page_info`).
4. **QA + personalisation** (Claude sub-agent). Drops resellers, clinics, influencers,
   corporate-owned brands and wrong-page matches, scores fit 1–10, and writes a hook and a DM opener.

## Running it
Inside a sandbox with Playwright + Chromium (Higgsfield sandbox works):
```
mkdir ~/leads && cp lead-gen/* ~/leads/
# inputs: all_va.tsv (brand<TAB>website<TAB>ig_guess), all_vd.tsv (pid:<page_id><TAB>name),
#         sent_norm.txt (normalised names/handles already contacted)
~/leads/master.sh          # resumable; each run works ~14 min, rerun to continue
python3 ~/leads/summ.py    # tally of QUALIFIED / near-miss
```
Facebook rate-limits a single IP after roughly 150–300 lookups. The verifier backs off and
retries automatically. If it keeps throttling, restart the sandbox to get a fresh IP (back up
`~/leads` first).

## Output

`output/smokebag_leads.csv` has 100 brand Instagram handles, none of them on the "All Leads" sent list. Every follower and ad count comes from Meta Ad Library data at the time of the run.

- **Tier A (33):** 20–80K IG followers and 20–50 active Meta ads.
- **Tier B (56):** close miss, 12–110K followers and 12–80 ads.
- **Tier C (11):** a strong fit for the brand profile but further outside the bands.

Each row has the brand, IG handle and URL, followers, active ads, category, country, website, a 1–10 fit score, a hook and a DM opener.

## Daily batch (Dec 20, 2026)

`output/leads_2026-12-20.csv` holds 104 leads (53 Tier A, 51 Tier B) under the loosened brief:
US/UK/CA/AU plus Europe. Tier A = 20-80K IG followers and 20-80 active Meta ads; Tier B = 12-110K followers and 12-80 ads.
It is also in the "Leads Dec 20" tab of the outreach sheet.

How it ran:
1. Research agents build candidate lists (brand, domain, IG guess, country, category), deduped against everything already sent or delivered.
2. `verify.js` checks each brand in the Meta Ad Library (active ad count, IG followers and handle from the ad's page info).
   It runs a "Saint Jane" canary when a streak of misses looks like Facebook throttling.
3. Hits are filtered by hand: wrong-page matches, distributors and non-beauty brands are dropped.
4. `compile.py hits.tsv meta.tsv out.csv` turns hits plus a per-brand meta file (country, category, product phrase) into sheet rows with tier, fit score, hook and DM opener.

Facebook throttles one IP after roughly 100-160 lookups. When the canary fails, back up the state, restart the sandbox for a fresh IP, and resume; results resume by brand key.
Europe (especially Poland, France, Italy, Spain, Germany, Greece) gives far more hits than US lists, where most mid-size brands run either 0 ads or 80+.
