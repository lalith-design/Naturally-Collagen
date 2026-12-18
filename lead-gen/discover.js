// usage: node discover.js COUNTRY kw1 kw2 ... >> pages.jsonl
const { chromium } = require('playwright');
const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
(async () => {
  const [country, ...kws] = process.argv.slice(2);
  const b = await chromium.launch(); const ctx = await b.newContext({userAgent:UA, locale:'en-US'});
  for (const kw of kws) {
    const p = await ctx.newPage(); let buf='';
    p.on('response', async r => { if (r.url().includes('graphql')) { try { buf += await r.text(); } catch{} } });
    try {
      await p.goto(`https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=${country}&q=${encodeURIComponent(kw)}&search_type=keyword_unordered&media_type=all`, {waitUntil:'domcontentloaded', timeout:45000});
      await p.waitForTimeout(5000);
      for (let i=0;i<16;i++){ await p.mouse.wheel(0, 20000); await p.waitForTimeout(1800); }
      let all = (buf + await p.content()).split('\\"').join('"').split('\\/').join('/');
      const seen = {};
      const re = /"page_id":"(\d+)","page_is_deleted":\w+,"page_profile_uri":"([^"]*)".{0,300}?"page_like_count":(\d+).{0,300}?"page_name":"([^"]+)"/g;
      for (const m of all.matchAll(re)) { if(!seen[m[1]]) seen[m[1]]={page_id:m[1], uri:m[2], likes:+m[3], name:m[4], kw, country, hits:0}; seen[m[1]].hits++; }
      // fallback when page_like_count isn't between
      const re2 = /"page_id":"(\d+)","page_is_deleted":\w+,"page_profile_uri":"([^"]*)".{0,200}?"page_name":"([^"]+)"/g;
      for (const m of all.matchAll(re2)) { if(!seen[m[1]]) seen[m[1]]={page_id:m[1], uri:m[2], likes:null, name:m[3], kw, country, hits:1}; }
      for (const v of Object.values(seen)) console.log(JSON.stringify(v));
      if (!Object.keys(seen).length) { console.error('THROTTLED?'); await new Promise(z=>setTimeout(z, 60000)); }
      console.error(kw, country, Object.keys(seen).length);
    } catch(e) { console.error(kw, 'ERR', e.message.slice(0,80)); }
    await p.close();
  }
  await b.close();
})();
