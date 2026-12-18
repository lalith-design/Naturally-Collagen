import json,collections
rows=[]
for f in ['res.jsonl','resd.jsonl','resd2.jsonl']:
  for l in open(f):
    try: rows.append(json.loads(l))
    except: pass
c=collections.Counter(); q=[]; near=[]
for r in rows:
  ig=r.get('ig_followers') or 0; ad=r.get('active_ads') or 0
  if r.get('status')!='ok': c[r.get('status')]+=1; continue
  if 20000<=ig<=80000 and 20<=ad<=50: q.append(r); c['QUALIFIED']+=1
  elif 15000<=ig<=100000 and 12<=ad<=70: near.append(r); c['near']+=1
  else: c['out']+=1
print(len(rows),dict(c))
for r in q: print('Q', r['brand'],'|',r.get('ig_handle'),r.get('ig_followers'),r.get('active_ads'))
for r in near: print('N', r['brand'],'|',r.get('ig_handle'),r.get('ig_followers'),r.get('active_ads'))
