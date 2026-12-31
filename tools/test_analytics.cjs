// Offline smoke test. Scripts are intercepted here, never downloaded or run.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const html = read('index.html');
const code = read('theme.js')+'\n'+read('analytics.js');
const links = [];
for (const [,id,body] of html.matchAll(/<section id="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)) {
  for (const [,attrs,href,text] of body.matchAll(/<a\b([^>]*?href="(https:[^"]+)"[^>]*)>([\s\S]*?)<\/a>/g)) {
    const {hostname,pathname} = new URL(href);
    links.push({hostname,pathname,dataset:{link:attrs.match(/data-link="([^"]+)"/)[1]},textContent:text.replace(/<[^>]*>/g,''),
      getAttribute:()=>attrs.match(/aria-label="([^"]+)"/)?.[1],
      closest:q=>q==='section'?{id}:null});
  }
}
assert.equal(new Set(links.map(l=>l.hostname+l.pathname)).size,9);
assert.equal((html.match(/src="analytics.js"/g)||[]).length,1);
assert(!html.includes('googletagmanager.com'));
assert(!html.includes('analytics-choice'));
assert.match(html, /id="allow-cookies"[^>]*>/);
assert(!html.match(/id="allow-cookies"[^>]*checked/));
assert.equal((html.match(/href="privacy.html"/g)||[]).length,2);
function setup(saved, origin='https://queenmarie.netlify.app', blocked=false, privacy=false) {
  const scripts=[], handlers={}, cookies=[];
  let reloads=0;
  const checkbox={closest:()=>({}),addEventListener:(k,fn)=>handlers[k]=fn};
  const element=id=>id==='allow-cookies'?checkbox:privacy?{}:null;
  const window={addEventListener:(k,fn)=>handlers[k]=fn};
  const document={documentElement:{dataset:{theme:"jet"}},
    getElementById:element,querySelector:element,createElement:()=>({}),
    addEventListener:(k,fn)=>handlers[k]=fn,
    head:{append:script=>{if(blocked)throw Error('blocked');scripts.push(script.src)}},
    get cookie(){return '_ga=test; _ga_NJ1CZPFJBE=test; keep=this'},
    set cookie(value){cookies.push(value)}
  };
  vm.runInNewContext(code,{window,document,innerHeight:700,location:{origin,hostname:new URL(origin).hostname,reload:()=>reloads++},
    localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v}});
  const app=window.queenMarieAnalytics;
  const events=()=>Array.from(window.dataLayer||[]).filter(v=>v[0]==='event');
  const click=(link,type='click',button=0)=>handlers[type]({type,button,target:{closest:()=>link}});
  const storage=value=>{saved=value;handlers.storage({key:'queenmarie-analytics-v1',newValue:value})};
  return {app, window, checkbox, scripts, handlers, click, events, cookies, storage, saved:()=>saved, reloads:()=>reloads};
}
const declined=setup('yes');
assert.equal(declined.checkbox.checked,true);
declined.app.init(false);
assert.equal(declined.saved(),'no');
assert.equal(declined.scripts.length,0);
assert.equal(declined.cookies.length,4);
const settings=setup(undefined,undefined,false,true);
assert.equal(settings.checkbox.checked,false);
settings.checkbox.checked=true;
settings.handlers.change();
assert.equal(settings.saved(),'yes');
settings.checkbox.checked=false;
settings.handlers.change();
assert.equal(settings.saved(),'no');
assert.equal(settings.cookies.length,4);
assert.equal(settings.scripts.length,0);
const accepted=setup();
accepted.app.init(true);
assert.equal(accepted.saved(),'yes');
assert.equal(accepted.scripts.length,1);
const s=setup();
assert.equal(s.scripts.length,0);
s.app.init();s.app.init();s.app.section('home');s.click(links[0]);
assert.equal(s.scripts.length,0);
assert.equal(s.events().length,0);
s.storage('no');
assert.equal(s.scripts.length,0);
s.storage('yes');
s.storage('yes');
assert.deepEqual(s.scripts,['https://www.googletagmanager.com/gtm.js?id=GTM-NPBPNP6Z']);
assert.equal(s.window.dataLayer[0][2].ad_storage,'denied');
assert.equal(s.window.dataLayer[0][2].analytics_storage,'granted');
assert.equal(s.window.dataLayer.filter(v=>v[0]==='js').length,1);
s.app.section('home');s.app.section('wishlist');
assert.deepEqual(s.events().map(v=>v[1]),['site_enter','section_view','section_view']);
links.forEach(l=>s.click(l));
const clicks=s.events().filter(e=>e[1]==='external_link_click').map(e=>e[2]);
assert.equal(clicks.length,links.length);
assert.equal(s.events()[0][2].site_theme,'Jet Black, Smoke Grey and Flash Red');
assert.equal((html.match(/data-theme=/g)||[]).length,1);
assert(!html.includes('id=\"themes\"'));
assert.deepEqual([...new Set(clicks.map(c=>c.destination_id))].sort(),
  ['amazon','loyalfans','revolut','telegram_dm','telegram_group','tipfunder','vinted','x_backup','x_main']);
assert.equal(new Set(clicks.map(c=>c.link_name)).size,9);
assert.deepEqual([...new Set(clicks.map(c=>c.platform))].sort(),
  ['Amazon','LoyalFans','Revolut','Telegram','TipFunder','Vinted','X']);
assert(clicks.every(c=>['Home','Spoil Me','Socials'].includes(c.placement)));
assert(clicks.every(c=>c.send_to==='G-NJ1CZPFJBE' && c.link_name && !c.link_name.includes('https:')));
s.click(links[0],'auxclick',2);s.click(links[0],'auxclick',1);
assert.equal(s.events().length,links.length+4);
s.storage('no');s.click(links[0]);s.app.event('gallery_open');
assert.equal(s.events().length,links.length+4);
assert.equal(s.reloads(),1);
assert.equal(s.window['ga-disable-G-NJ1CZPFJBE'],true);
assert.equal(s.cookies.length,4);
assert(!s.cookies.some(v=>v.includes('keep')));
for(const [saved,origin,blocked,count] of [['yes',undefined,false,1],['no',undefined,false,0],
  ['yes','https://preview.netlify.app',false,0],['yes','http://localhost:3000',false,0],['yes',undefined,true,0]]) {
  const r=setup(saved,origin,blocked);r.app.init();assert.equal(r.scripts.length,count);
  r.storage('no');assert.equal(r.reloads(),count);
}
console.log('PASS: 9 destinations, placements, consent, revocation, blocked scripts and preview isolation');
