import csv, sys
# usage: compile.py hits.tsv meta.tsv out.csv
hits = [l.rstrip('\n').split('\t') for l in open(sys.argv[1], encoding='utf-8') if l.strip()]
meta = {}
for l in open(sys.argv[2], encoding='utf-8'):
    p = l.rstrip('\n').split('\t')
    if len(p) >= 4:
        meta[p[0]] = p[1:4]
rows = []
for h in hits:
    brand, handle, fol, ads, site, fb = h[:6]
    if brand not in meta:
        print('NO META', brand, file=sys.stderr); continue
    country, cat, phrase = meta[brand]
    fol, ads = int(fol), int(ads)
    tier = 'A' if 20000 <= fol <= 80000 and 20 <= ads <= 80 else 'B'
    fit = 8 if tier == 'A' else 7
    if tier == 'A' and 25 <= ads <= 60: fit = 9
    if tier == 'B' and (fol > 100000 or ads < 14): fit = 6
    hook = f"{ads} active Meta ads for your {phrase}"
    dm = (f"Hey, love what you're building at {brand}. Saw you've got {ads} ads live on Meta right now for your {phrase}. "
          "We make fresh AI ad creatives (statics + short UGC-style video) for beauty brands like Skinade, so you can test new angles fast. "
          "Open to me mocking up 3 concepts for free?")
    rows.append([tier, brand, '@' + handle, f'https://instagram.com/{handle}', fol, ads, cat, country, site, fit, hook, dm, fb])
rows.sort(key=lambda r: (r[0], -r[9], -r[5]))
with open(sys.argv[3], 'w', newline='', encoding='utf-8') as f:
    w = csv.writer(f)
    w.writerow(['#','tier','brand','ig_handle','ig_url','ig_followers','active_meta_ads','category','country','website','fit_score','hook','dm_opener','fb_ad_library'])
    for i, r in enumerate(rows, 1):
        w.writerow([i] + r)
print(len(rows), 'rows;', sum(r[0]=='A' for r in rows), 'Tier A')
