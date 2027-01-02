import {writeFile} from 'node:fs/promises';
const C=`mma https://www.bjpenn.com/
mma https://www.mmafighting.com/ https://www.mmafighting.com/rss/index.xml
mma https://mmajunkie.usatoday.com/
mma https://www.mmamania.com/ https://www.mmamania.com/rss/index.xml
mma https://bloodyelbow.com/
mma https://www.mmaweekly.com/
mma https://mmasucka.com/
mma https://mymmanews.com/
mma https://combatpress.com/
mma https://www.middleeasy.com/
mma https://thebodylockmma.com/
mma https://fightbookmma.com/
mma https://www.asianmma.com/
mma https://www.cbssports.com/mma/ https://www.cbssports.com/rss/headlines/mma/
mma https://www.espn.com/mma/ https://www.espn.com/espn/rss/mma/news
mma https://www.yardbarker.com/mma https://www.yardbarker.com/rss/sport/mma
mma https://www.fightful.com/mma
mma https://www.severemma.com/
mma https://www.invictafc.com/
mma https://cagewarriors.com/
mma https://www.lfa.com/
mma https://www.australianmma.com.au/
wrestling https://www.theopenmat.com/
wrestling https://hermat.com/
wrestling https://intermatwrestle.com/ https://intermatwrestle.com/rss/1-intermat-articles.xml/
wrestling https://uww.org/
wrestling https://www.usawrestling.org/
wrestling https://www.themat.com/
wrestling https://www.flowrestling.org/ https://www.flowrestling.org/rss
wrestling https://www.pin2win.com/
wrestling https://www.amateurwrestlingnews.com/
wrestling https://wrestling.ca/
wrestling https://www.britishwrestling.org/
wrestling https://nwhof.org/
wrestling https://www.nwcaonline.com/
wrestling https://www.theguillotine.com/
wrestling https://www.iawrestle.com/
wrestling https://mattalkonline.com/
judo https://www.ijf.org/ https://www.ijf.org/rss
judo https://www.eju.net/
judo https://www.judoinside.com/
judo https://judocanada.org/
judo https://www.usajudo.com/
judo https://www.usjf.com/
judo https://www.judoscotland.com/
judo https://www.ausjudo.com.au/
judo https://irishjudoassociation.ie/
judo https://www.welshjudo.com/
judo https://judocrazy.com/
judo https://www.oceaniajudo.org/
taekwondo http://www.worldtaekwondo.org/
taekwondo https://www.usatkd.org/
taekwondo https://taekwondo-canada.com/
taekwondo https://www.austaekwondo.com.au/
taekwondo https://taekwondotimes.com/
taekwondo https://www.worldtaekwondoeurope.org/
taekwondo https://www.totallytkd.com/
taekwondo https://www.gbtaekwondo.co.uk/
taekwondo https://www.itftkd.sport/
taekwondo https://scottishtaekwondo.org/
taekwondo https://www.taekwondowales.com/
taekwondo https://www.irishtaekwondo.ie/
taekwondo https://taekwondonewzealand.org.nz/
taekwondo https://www.thesportsexaminer.com/`.split('\n').map(l=>l.split(' '));
const H={'user-agent':'MatAndCage/1.0 (+https://matandcage.com)'};
const get=async u=>{try{const r=await fetch(u,{headers:H,signal:AbortSignal.timeout(20000)});return{s:r.status,u:r.url,b:await r.text()}}catch(e){return{s:String(e.cause?.code||e.name),u,b:''}}};
const clean=s=>s.replace(/<!\[CDATA\[|\]\]>/g,'').replace(/<[^>]+>/g,' ').replace(/&#8217;|&#039;|&rsquo;/g,"'").replace(/\s+/g,' ').trim();
const text=h=>clean(h.replace(/<(script|style)[\s\S]*?<\/\1>/gi,' '));
const isFeed=b=>/<(rss|feed|rdf:RDF)[\s>]/i.test(b.slice(0,3000));
const res=await Promise.all(C.map(async([sp,home,...f])=>{
  const o={sp,home},h=await get(home);o.home_s=h.s;
  const alt=[...h.b.matchAll(/<link[^>]+application\/(?:rss|atom)\+xml[^>]*>/gi)].map(m=>m[0].match(/href=["']([^"']+)/i)?.[1]).filter(x=>x&&!/comments/.test(x)).slice(0,2);
  o.tried=[];const seen=new Set();
  for(const u of [...f,...alt,'/feed/']){let a;try{a=new URL(u.replace(/&amp;/g,'&'),h.u||home).href}catch{continue}
    if(seen.has(a))continue;seen.add(a);
    const r=await get(a);o.tried.push([a,r.s]);if(r.s===200&&isFeed(r.b)){
      const it=[...r.b.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/g)].map(m=>({t:clean(m[0].match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1]||''),d:new Date(m[0].match(/<(?:pubDate|published|updated|dc:date)[^>]*>([^<]+)/)?.[1]||0)})).filter(i=>!isNaN(i.d)).sort((a,b)=>b.d-a.d);
      if(!it.length)continue;const n=d=>it.filter(i=>Date.now()-i.d<d*864e5).length;
      o.feed=a;o.n=it.length;o.d7=n(7);o.d30=n(30);o.new=it[0].d.toISOString().slice(0,10);o.old=it.at(-1).d.toISOString().slice(0,10);o.titles=it.slice(0,8).map(i=>i.t.slice(0,110));break}}
  if(o.feed){const ls=[...new Set([...h.b.matchAll(/<a[^>]+href=["']([^"'#]+)["'][^>]*>([\s\S]{0,200}?)<\/a>/gi)].filter(m=>/terms|legal|copyright|conditions|disclaimer/i.test(m[1]+clean(m[2]))&&!/\/20\d\d\//.test(m[1])).map(m=>{try{return new URL(m[1],h.u).href}catch{}}).filter(Boolean))].slice(0,3);
    o.terms=[];for(const u of ls){const r=await get(u),t=text(r.b),S=t.split(/(?<=[.;])\s+/).filter(x=>/\brss\b|syndicat|aggregat|scrap|spider|robot|crawl|automated|non-?commercial|commercial (use|purpose)|personal use|deep.?link|hyperlink|link to (our|the|this)|reproduc/i.test(x)).map(x=>x.slice(0,420)).slice(0,9);o.terms.push({u,s:r.s,len:t.length,S})}
    const b=await get(new URL('/robots.txt',h.u).href);o.robots=b.s===200?b.b.split('\n').filter(l=>/^user-agent:\s*\*|disallow:\s*(\/|.*feed.*|.*rss.*)\s*$/i.test(l)).slice(0,10):b.s}
  return o}));
await writeFile('out.json',JSON.stringify(res,null,1));
