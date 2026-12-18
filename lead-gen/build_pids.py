import json,re,unicodedata,glob,os
n=lambda s:re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFKD',(s or '').lower()))
sent=set(open('sent_norm.txt').read().split('\n'))
have=set()
for f in ['all_va.tsv','all_vd.tsv','all_vd2.tsv']:
  if os.path.exists(f):
    for l in open(f):
      p=l.split('\t'); have.add(p[0]); have.add(n(p[1] if p[0].startswith('pid:') else p[0]))
new=[]
for f in glob.glob('disc2_*.jsonl'):
  for l in open(f):
    try: d=json.loads(l)
    except: continue
    if 'instagram.com' in d['uri'] or (d.get('likes') or 0)>2000000: continue
    k=n(d['name']); slug=n(d['uri'].split('facebook.com/')[-1])
    if k in sent or slug in sent or k in have or 'pid:'+d['page_id'] in have: continue
    have.add(k); have.add('pid:'+d['page_id']); new.append(f"pid:{d['page_id']}\t{d['name']}\t\n")
open('all_vd2.tsv','a').write(''.join(new)); print('new pids',len(new))
