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
