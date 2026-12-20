// usage: node verify.js input.tsv out.jsonl CONC
// input lines: brand \t website \t ig_handle_guess   OR   pid:<page_id> \t name
const { chromium } = require('playwright');
const fs = require('fs');
const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const norm = s => (s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'');
const unesc = s => s.split('\\"').join('"').split('\\/').join('/');
const [inp, out, concS] = process.argv.slice(2); const CONC = +concS || 3;
const done = new Set(fs.existsSync(out) ? fs.readFileSync(out,'utf8').trim().split('\n').filter(Boolean).map(l=>{try{return JSON.parse(l).key}catch{return null}}) : []);
const rows = fs.readFileSync(inp,'utf8').split('\n').map(l=>l.split('\t')).filter(r=>r[0] && !done.has(r[0]));
async function grab(ctx, url, fn) { const p = await ctx.newPage(); let buf=''; p.on('response', async r => { if (r.url().includes('graphql')) { try { buf += await r.text(); } catch{} } });
  try { await p.goto(url, {waitUntil:'domcontentloaded', timeout:40000}); await p.waitForTimeout(5500); if (fn) await fn(p); const html = await p.content(); const text = await p.evaluate(()=>document.body.innerText); return {all: unesc(buf+html), text}; } finally { await p.close(); } }
async function one(ctx, r) {
  const key = r[0]; let pid=null, pname=null, puri=null; const res = {key, brand: r[0].startsWith('pid:')? r[1] : r[0], website: r[1]||'', guess: r[2]||''};
  if (key.startsWith('pid:')) { pid = key.slice(4); }
  else {
    const q = r[0];
    const {all, text: stext} = await grab(ctx, `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&q=${encodeURIComponent(q)}&search_type=keyword_unordered&media_type=all`);
    const pages = {}; const re = /"page_id":"(\d+)","page_is_deleted":\w+,"page_profile_uri":"([^"]*)".{0,250}?"page_name":"([^"]+)"/g;
    for (const m of all.matchAll(re)) { pages[m[1]] = pages[m[1]] || {name:m[3], uri:m[2], n:0}; pages[m[1]].n++; }
    const nb = norm(q), ng = norm(r[2]), dom = norm((r[1]||'').replace(/^https?:\/\/(www\.)?/,'').split('/')[0].split('.')[0]);
    let best=null, bs=0;
    for (const [id,v] of Object.entries(pages)) { const nn = norm(v.name), nu = norm(v.uri.split('facebook.com/')[1]||'');
      let s = 0; if (nn===nb) s=100; else if (nn.startsWith(nb)||nb.startsWith(nn)&&nn.length>3) s=60; else if (nn.includes(nb)) s=40;
      if (ng && (nu===ng||nn===ng)) s=Math.max(s,90); if (dom && dom.length>3 && (nu.includes(dom)||nn.includes(dom))) s=Math.max(s,70);
      s += Math.min(v.n,20); if (s>bs && s>=40) { bs=s; best=id; } }
    res.candidates = Object.keys(pages).length; res.search_ok = /results?\b|No ads match/i.test(stext||'');
    if (!best) { res.status='no_page_found'; return res; }
    pid = best; pname = pages[best].name; puri = pages[best].uri; res.match_score = bs;
  }
  const {all, text} = await grab(ctx, `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&view_all_page_id=${pid}&search_type=page&media_type=all`);
  const mc = text.match(/~?([\d,]+)\s+results?/); res.active_ads = mc ? +mc[1].replace(/,/g,'') : 0;
  res.page_id = pid; res.fb_url = puri; res.fb_page_name = pname;
  const pm = all.match(/"page_like_count":(\d+)/); if (pm) res.fb_likes = +pm[1];
  const nm = all.match(/"page_name":"([^"]+)"/); if (nm && !res.fb_page_name) res.fb_page_name = nm[1];
  const um = all.match(/"page_profile_uri":"([^"]*)"/); if (um && !res.fb_url) res.fb_url = um[1];
  if (res.active_ads < 12 || res.active_ads > 80) { res.status='ok'; res.skipped_ig=true; return res; }
  const ad = all.match(/"ad_archive_id":"(\d+)"/); const sd = [...all.matchAll(/"start_date":(\d+)/g)].map(m=>+m[1]);
  if (sd.length) { res.oldest_active_ad = new Date(Math.min(...sd)*1000).toISOString().slice(0,10); res.newest_ad = new Date(Math.max(...sd)*1000).toISOString().slice(0,10); }
  const lk = all.match(/"link_url":"(https?:[^"]+)"/); if (lk) res.ad_link = lk[1].slice(0,120);
  if (ad) {
    const d = await grab(ctx, `https://www.facebook.com/ads/library/?id=${ad[1]}`, async p => { try { await p.getByText('See ad details').last().click({timeout:5000}); await p.waitForTimeout(3500); } catch{} });
    const pi = d.all.match(/"page_info":\{[^{}]*?"ig_followers":(\d+|null)[^{}]*?"ig_username":(?:"([^"]*)"|null)[^{}]*?"ig_verification":(\w+)[^{}]*?"likes":(\d+|null)/);
    if (pi) { res.ig_followers = pi[1]==='null'?null:+pi[1]; res.ig_handle = pi[2]||null; res.ig_verified = pi[3]==='true'; if (pi[4]!=='null') res.fb_likes = +pi[4]; }
    else { const t = d.text.replace(/\n+/g,' | '); const m2 = t.match(/@([\w.]+) \| ([\d.,]+[KM]?) followers \| More info/); if (m2) { res.ig_handle=m2[1]; res.ig_followers_text=m2[2]; } }
    const cat = d.text.match(/followers •\s*\|?\s*([^|]+)\|/); if (cat) res.fb_category = cat[1].trim();
  }
  res.status = 'ok'; return res;
}
(async () => { const b = await chromium.launch(); let i = 0;
  const worker = async () => { const ctx = await b.newContext({userAgent:UA, locale:'en-US'}); while (i < rows.length) { const r = rows[i++]; let res;
    let tries=0; while (true) { if (typeof global.nfStreak==='undefined') global.nfStreak=0; try { res = await one(ctx, r); } catch(e) { res = {key:r[0], brand:r[0], status:'error', err:e.message.slice(0,100)}; }
      const throttled = res.status==='error' || (res.status==='ok' && !res.fb_page_name && !res.fb_url) || (res.status==='no_page_found' && !res.candidates && !res.search_ok) || (res.status==='no_page_found' && global.nfStreak>=6 && !(await (async()=>{ try { const c=await one(ctx,['Saint Jane','saintjanebeauty.com','saintjanebeauty']); const ok=c.status==='ok' && c.active_ads>0; console.log('CANARY', ok); if(ok) global.nfStreak=0; return ok; } catch(e){ return false; } })()));
      if (!throttled) { global.nfStreak = res.status==='no_page_found' ? global.nfStreak+1 : 0; break; } if (++tries>=3) { res.status='throttled_skip'; break; } console.log('THROTTLED, backing off', r[0]); global.nfStreak=0; await new Promise(z=>setTimeout(z, 120000)); }
    if (res.status==='throttled_skip') continue;
    if (res.status==='no_page_found' && !res.candidates && !res.search_ok) { await new Promise(z=>setTimeout(z, 1000)); continue; }
    fs.appendFileSync(out, JSON.stringify(res)+'\n'); await new Promise(z=>setTimeout(z, 1500+Math.random()*2500)); console.log(res.brand, res.status, res.active_ads, res.ig_handle, res.ig_followers); } await ctx.close(); };
  await Promise.all(Array.from({length:CONC}, worker)); await b.close(); })();
