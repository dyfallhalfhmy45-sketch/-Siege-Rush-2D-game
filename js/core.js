'use strict';
/* النواة: الإعدادات، الأدوات، الصوت، الحفظ والهوية، الموارد والمستويات، التصنيف وسجل الهجمات */
/* ساعة اللعبة: وقت الخادم عند الاتصال (CLOCK_OFF) + عدم الرجوع للخلف أبداً (lastSeen). تحدّ من التلاعب بساعة الجهاز لكنها لا تلغيه دون اتصال */
let CLOCK_OFF=0;
function NOW(){const t=Date.now()+CLOCK_OFF;return(typeof S!=='undefined'&&S&&S.lastSeen>t)?S.lastSeen:t}
const CONFIG={
  /* بيانات التواصل والقبول لدى بوابة الدفع: عدّلها قبل الإطلاق */
  CONTACT:{owner:'ضيف الله الفهمي',email:'dyfallhalfhmy45@gmail.com',legalUrl:'legal.html'},
  // روابط دفع اختيارية لكل حزمة. عند تركها فارغة يعمل المتجر كمحاكاة بلا أي خصم.
  // موقع ثابت لا يستطيع التحقق من الدفع، لذلك لا تُضاف المشتريات تلقائياً عند استخدام رابط.
  PAY_LINKS:{g1:'',g2:'',gem1:'',gem2:'',sh2:'',sh8:'',starter:''},
  /* false = تظهر قرية الخصم فوراً (قرى مولّدة). true عند الإطلاق: مؤقت بحث عن لاعب حقيقي ثم قرية مولّدة إن لم يوجد أحد */
  LIVE_SEARCH:false,
  ROOM_PREFIX:'bsr2d-v3-',SAVE_KEY:'bsr2d_save_v3',OLD_KEY:'bsr2d_save_v1'
};
const COUNTRIES=[['SA','KSA','السعودية'],['AE','UAE','الإمارات'],['KW','KWT','الكويت'],['QA','QAT','قطر'],['BH','BHR','البحرين'],['OM','OMN','عُمان'],['YE','YEM','اليمن'],['IQ','IRQ','العراق'],['JO','JOR','الأردن'],['PS','PSE','فلسطين'],['LB','LBN','لبنان'],['SY','SYR','سوريا'],['EG','EGY','مصر'],['SD','SDN','السودان'],['LY','LBY','ليبيا'],['TN','TUN','تونس'],['DZ','DZA','الجزائر'],['MA','MAR','المغرب'],['MR','MRT','موريتانيا'],['SO','SOM','الصومال'],['DJ','DJI','جيبوتي'],['KM','COM','جزر القمر'],['TR','TUR','تركيا'],['PK','PAK','باكستان'],['ID','IDN','إندونيسيا'],['MY','MYS','ماليزيا'],['IN','IND','الهند'],['US','USA','أمريكا'],['GB','GBR','بريطانيا'],['FR','FRA','فرنسا'],['DE','DEU','ألمانيا'],['JP','JPN','اليابان'],['BR','BRA','البرازيل']];

const SKINS={
  red:{name:'الحمراء',body:'#f0543c',trim:'#ffd34d',gem:0},
  blue:{name:'الزرقاء',body:'#2f8fe8',trim:'#fff',gem:0},
  gold:{name:'العربة الذهبية',body:'#ffc62b',trim:'#7a4b00',gem:1},
  falcon:{name:'صقر الصحراء',body:'#8a5a2b',trim:'#f5e1b5',gem:2},
  night:{name:'فارس الليل',body:'#34245c',trim:'#5ef2ff',gem:3}
};
const TOOLS={
  wood:{name:'خشبي',icon:'🪵',cost:8,hp:100,span:230,color:'#b8742f',w:9},
  stone:{name:'حجري',icon:'🪨',cost:19,hp:260,span:480,color:'#8d99a6',w:13},
  ramp:{name:'منحدر',icon:'📐',cost:12,hp:150,span:300,color:'#e8862e',w:11},
  rope:{name:'حبل مرن',icon:'🪢',cost:9,hp:130,span:360,color:'#7b4fb0',w:6}
};
const SHELLS={
  iron:{name:'حديدية',icon:'⚫',lv:1,radius:55,damage:120,cool:5},
  ice:{name:'جليدية',icon:'❄️',lv:2,radius:110,damage:10,cool:8},
  bomb:{name:'عملاقة',icon:'💣',lv:3,radius:120,damage:220,cool:11}
};


/* =============== أدوات عامة =============== */
const $=id=>document.getElementById(id);
const lerp=(a,b,t)=>a+(b-a)*t;
const num=(v,a,b,d=a)=>Number.isFinite(+v)?clamp(+v,a,b):d;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const country=cc=>COUNTRIES.find(c=>c[0]===cc)||COUNTRIES[0];
const flag=cc=>String.fromCodePoint(...[...country(cc)[0]].map(c=>127397+c.charCodeAt(0)));
function mulberry(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const ID_RE=/^ID-\d{4}-[A-Z]{3}(-[0-9A-F]{12})?$/;
const rand32=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const fmt=n=>{n=Math.floor(n);return n>=1e6?(n/1e6).toFixed(n>=1e7?0:1)+'M':n>=1e4?(n/1e3).toFixed(n>=1e5?0:1)+'K':String(n)};
const fmtT=s=>{s=Math.max(0,Math.ceil(s));return s>=3600?`${Math.floor(s/3600)}س ${Math.floor(s%3600/60)}د`:s>=60?`${Math.floor(s/60)}د ${s%60}ث`:`${s}ث`};
let keys={};

/* =============== المؤثرات الصوتية (بدون موسيقى) =============== */
const Sfx={
  ctx:null,
  init(){if(!this.ctx){const A=window.AudioContext||window.webkitAudioContext;if(A)this.ctx=new A()}if(this.ctx&&this.ctx.state==='suspended')this.ctx.resume()},
  tone(f,d,type='square',v=.12,to=null,delay=0){
    if(!this.ctx||(S&&S.mute))return;
    const t=this.ctx.currentTime+delay,o=this.ctx.createOscillator(),g=this.ctx.createGain();
    o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);
    g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);
    o.connect(g).connect(this.ctx.destination);o.start(t);o.stop(t+d);
  },
  noise(d,cut,v=.25){
    if(!this.ctx||(S&&S.mute))return;
    const n=Math.floor(this.ctx.sampleRate*d),b=this.ctx.createBuffer(1,n,this.ctx.sampleRate),data=b.getChannelData(0);
    for(let i=0;i<n;i++)data[i]=(Math.random()*2-1)*(1-i/n);
    const s=this.ctx.createBufferSource(),f=this.ctx.createBiquadFilter(),g=this.ctx.createGain();
    s.buffer=b;f.type='lowpass';f.frequency.value=cut;g.gain.value=v;
    s.connect(f).connect(g).connect(this.ctx.destination);s.start();
  },
  play(n){
    const T=(...a)=>this.tone(...a);
    ({click:()=>T(520,.06,'square',.07),
      coin:()=>{T(988,.08);T(1319,.18,'square',.1,null,.08)},
      gem:()=>[1047,1319,1568,2093].forEach((f,i)=>T(f,.18,'triangle',.16,null,i*.07)),
      build:()=>{T(180,.09,'triangle',.25,90);this.noise(.08,1800,.15)},
      brk:()=>{this.noise(.28,1200,.35);T(120,.2,'sawtooth',.1,50)},
      shoot:()=>{T(240,.25,'sawtooth',.18,60);this.noise(.15,700)},
      boom:()=>{this.noise(.7,500,.6);T(90,.5,'sine',.35,30)},
      ice:()=>[2200,1700,2600].forEach((f,i)=>T(f,.15,'sine',.1,f*.6,i*.06)),
      fall:()=>T(900,.8,'sine',.16,120),
      wind:()=>this.noise(2.2,420,.25),
      quake:()=>{this.noise(2,140,.8);T(45,1.6,'sine',.3,35)},
      horn:()=>{T(330,.35,'square',.1);T(415,.35,'square',.1)},
      win:()=>[523,659,784,1047].forEach((f,i)=>T(f,.25,'square',.12,null,i*.12)),
      lose:()=>[392,330,262].forEach((f,i)=>T(f,.35,'sawtooth',.09,null,i*.2)),
      error:()=>T(150,.18,'sawtooth',.1,110),
      pew:()=>{T(760,.09,'square',.06,180);this.noise(.05,2500,.08)},
      hit:()=>{T(200,.12,'sawtooth',.15,60);this.noise(.1,900,.2)},
      swing:()=>{this.noise(.09,2600,.1);T(420,.08,'triangle',.05,160)},
      trap:()=>{this.noise(.25,1500,.4);T(300,.15,'square',.12,80)},
      chest:()=>[392,523,659,784,1047].forEach((f,i)=>T(f,.2,'triangle',.14,null,i*.08)),
      levelup:()=>[523,659,784,1047,1319,1568].forEach((f,i)=>T(f,.22,'square',.1,null,i*.09)),
      place:()=>T(300,.07,'square',.08,500)
    }[n]||(()=>{}))();
  }
};


/* =============== الحفظ والهوية =============== */
let S=null;
const LOOK_DEF={skin:2,hair:'short',hairC:1,hat:'none',top:'tee',topC:2,bottom:'jeans',cape:'none',face:'none',shoes:1,g:'m'};
const COSM_IDX={skin:SKIN_C.length,hairC:HAIR_C.length,topC:TOP_C.length,shoes:SHOE_C.length};
function cleanLook(l){
  l=l&&typeof l==='object'?l:{};const o={};
  for(const k in COSM_IDX)o[k]=Math.floor(num(l[k],0,COSM_IDX[k]-1,LOOK_DEF[k]));
  for(const c in COSM)o[c]=COSM[c].some(r=>r[0]===l[c])?l[c]:LOOK_DEF[c];
  o.g=l.g==='f'?'f':'m';return o;
}
const cosmRow=(cat,id)=>COSM[cat].find(r=>r[0]===id);
const owns=(cat,id)=>{const r=cosmRow(cat,id);return!!r&&((!r[2]&&!r[3])||(S.own[cat]||[]).includes(id))};
const INIT_ITEMS=()=>[
  {t:'hall',x:13,y:10,lv:1},{t:'hut',x:9,y:11,lv:1},{t:'camp',x:19,y:11,lv:1},
  {t:'tree',x:3,y:3},{t:'tree',x:25,y:18},{t:'tree',x:24,y:3},{t:'rock',x:4,y:18},{t:'rock',x:14,y:19},{t:'rock',x:21,y:6},{t:'tree',x:7,y:5}
];
function newState(name,cc,id){
  return sanitizeSave({v:3,name,cc,id,gold:500,iron:150,gems:5,items:INIT_ITEMS(),tut:{step:0,done:false}});
}
function cleanCounts(o,keysOf,max){const r={};if(o&&typeof o==='object')for(const k of keysOf)r[k]=Math.floor(num(o[k],0,max,0));return r}
function migrateV2(o){
  const b=o.buildings||{},lv=v=>Math.floor(num(v,1,5,1)),m=lv(b.mine),ba=lv(b.barracks),tw=lv(b.tower);
  const items=INIT_ITEMS().filter(i=>i.t!=='camp');
  items.push({t:'camp',x:19,y:11,lv:Math.max(1,ba)},{t:'gmine',x:6,y:5,lv:m,col:NOW()},{t:'barracks',x:13,y:15,lv:ba},{t:'cannon',x:10,y:8,lv:tw});
  if(tw>2)items.push({t:'cannon',x:18,y:8,lv:tw});
  for(let x=8;x<22;x++){items.push({t:'wall',x,y:2,lv:1})}
  const hall=Math.max(1,Math.round((m+ba+tw+lv(b.wall))/4));
  items.find(i=>i.t==='hall').lv=hall;
  return{...o,v:3,items,gold:(o.gold|0)+300,iron:200,tut:{step:99,done:true},migrated:true};
}
function sanitizeSave(o){
  if(!o||typeof o!=='object'||typeof o.name!=='string'||!ID_RE.test(o.id))return null;
  if(o.v===2||!Array.isArray(o.items))o=migrateV2(o);
  const now=NOW();
  let items=sanitizeItems(o.items,600);
  if(!items.some(i=>i.t==='hall'))items.push({t:'hall',x:13,y:10,lv:1});
  let nid=1;const used=new Set();
  for(const it of items){if(typeof it.id!=='number'||used.has(it.id))it.id=0;else used.add(it.id)}
  for(const it of items)if(!it.id){while(used.has(nid))nid++;it.id=nid;used.add(nid)}
  const own={};for(const c in COSM){own[c]=Array.isArray(o.own&&o.own[c])?o.own[c].filter(id=>cosmRow(c,id)).slice(0,40):[]}
  const skins=Array.isArray(o.skins)?o.skins.filter(k=>SKINS[k]):[];
  const wps=[...new Set(['pistol','sword',...(Array.isArray(o.weapons)?o.weapons:[])])].filter(w=>WP[w]&&WP[w].hero);
  const army=cleanCounts(o.army,TROOP_IDS,999),troopLv={};
  for(const t of TROOP_IDS)troopLv[t]=Math.floor(num(o.troopLv&&o.troopLv[t],1,MAXLV,1));
  const mis=o.mis&&typeof o.mis==='object'?o.mis:{};
  const lastSeen=num(o.lastSeen,0,now,now);
  return{v:3,name:o.name.slice(0,16)||'لاعب',cc:country(o.cc)[0],id:o.id,
    gold:Math.floor(num(o.gold,0,1e12)),iron:Math.floor(num(o.iron,0,1e12)),gems:Math.floor(num(o.gems,0,1e7)),
    xp:Math.floor(num(o.xp,0,1e10)),score:Math.floor(num(o.score,0,1e7)),wins:Math.floor(num(o.wins,0,1e7)),races:Math.floor(num(o.races,0,1e7)),
    items,rlog:Array.isArray(o.rlog)?o.rlog.slice(-20).map(t=>num(t,0,Date.now()+1e4,0)):[],lab:(o.lab&&typeof o.lab==='object'&&(o.lab.k==='h'||TROOPS[o.lab.id]))?{k:o.lab.k==='h'?'h':'t',id:o.lab.k==='h'?'hero':o.lab.id,end:num(o.lab.end,0,Date.now()+864e5*8,0),total:num(o.lab.total,1,UP_MAX*1000,1000),to:Math.floor(num(o.lab.to,2,MAXLV,2))}:null,look:cleanLook(o.look),own,weapons:wps,wp:wps.includes(o.wp)?o.wp:'pistol',heroLv:Math.floor(num(o.heroLv,1,MAXLV,1)),
    army,troopLv,tr:cleanTr(o.tr),trq:cleanTrq(o.trq),pilot:o.pilot==='hero'||TROOPS[o.pilot]?o.pilot:'hero',
    tut:{step:Math.floor(num(o.tut&&o.tut.step,0,99,0)),done:!!(o.tut&&o.tut.done)},exported:!!o.exported,
    mis:{day:Math.floor(num(mis.day,0,1e6,0)),prog:cleanCounts(mis.prog,['raid','win','build','train','mini','loot','star'],1e7),claimed:cleanCounts(mis.claimed,['0','1','2'],1)},
    daily:num(o.daily,0,now,0),streak:Math.floor(num(o.streak,0,365,0)),
    chests:(Array.isArray(o.chests)?o.chests:[]).filter(c=>CHESTS[c]).slice(0,30),lens:Math.floor(num(o.lens,0,99,0)),
    interiors:cleanInteriors(o.interiors,items),
    skins:[...new Set(['red','blue',...skins])],skin:SKINS[o.skin]?o.skin:'red',
    lastSeen,mute:!!o.mute,fp:!!o.fp,
    shieldUntil:o.shieldUntil===undefined?now+18e5:num(o.shieldUntil,0,now+7*864e5),
    log:(Array.isArray(o.log)?o.log:[]).slice(0,15).filter(e=>e&&typeof e.name==='string').map(e=>({name:e.name.slice(0,20),cc:country(e.cc)[0],loot:Math.floor(num(e.loot,0,1e9)),stars:Math.floor(num(e.stars,0,3)),at:num(e.at,0,now,now),bot:!!e.bot,revenged:!!e.revenged,seed:Math.floor(num(e.seed,0,4294967295,1)),th:Math.floor(num(e.th,1,MAXLV,1))})),
    pals:(Array.isArray(o.pals)?o.pals:[]).slice(0,12).filter(p=>p&&typeof p.name==='string').map(p=>({id:String(p.id).slice(0,12),name:p.name.slice(0,16),look:cleanLook(p.look),lv:Math.floor(num(p.lv,1,MAXLV,1)),seed:Math.floor(num(p.seed,1,2147483000,1)),bond:Math.floor(num(p.bond,0,1e6,0))})),
    friends:(Array.isArray(o.friends)?o.friends:[]).slice(0,20).filter(f=>f&&typeof f.name==='string').map(f=>({name:f.name.slice(0,16),cc:country(f.cc)[0],id:String(f.id).slice(0,24),score:Math.floor(num(f.score,0,1e7))}))};
}
function cleanInteriors(o,items){
  const out={};if(!o||typeof o!=='object')return out;
  for(const it of items){
    const l=o[it.id];if(!Array.isArray(l))continue;
    const kind=ROOM_KIND(it.t),[W,H]=roomSize(kind),ok=furnIds(kind);
    out[it.id]=l.slice(0,26).filter(f=>f&&ok.includes(f.f)).map(f=>{const d=FURN[f.f],r={f:f.f,x:Math.floor(num(f.x,1,W-1-d[2],1)),y:Math.floor(num(f.y,2,H-1-d[3],2))};if(f.f==='tv'||f.f==='bigtv')r.ch=Math.floor(num(f.ch,0,CHANNELS.length-1,1));if(f.on===false)r.on=false;return r});
  }
  return out;
}
function save(){if(!S)return;S.lastSeen=NOW();try{localStorage.setItem(CONFIG.SAVE_KEY,JSON.stringify(S))}catch(e){toast('تعذر الحفظ في هذا المتصفح. صدّر هويتك كملف.')}}
function load(){
  try{const r=localStorage.getItem(CONFIG.SAVE_KEY);if(r)return sanitizeSave(JSON.parse(r))}catch(e){}
  try{const r=localStorage.getItem(CONFIG.OLD_KEY);if(r)return sanitizeSave(JSON.parse(r))}catch(e){}
  return null;
}
function checksum(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(16)}
function secretHex(n){const a=crypto.getRandomValues(new Uint8Array(n/2));return[...a].map(b=>b.toString(16).padStart(2,'0')).join('').toUpperCase()}
function createPlayer(name,cc){const n=1000+rand32()%9000;return newState(name,cc,`ID-${n}-${country(cc)[1]}-${secretHex(12)}`)}
const pubId=id=>String(id).split('-').slice(0,3).join('-');
function copyId(){const t=S.id;const ok=()=>toast('📋 تم نسخ الهوية');if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,()=>fallbackCopy(t,ok));else fallbackCopy(t,ok)}
function fallbackCopy(t,ok){const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();try{document.execCommand('copy');ok()}catch(e){toast('انسخها يدوياً: '+t)}a.remove()}
function exportSave(){
  const data=JSON.stringify(S),blob=new Blob([JSON.stringify({game:'bsr2d',data,sum:checksum(data)})],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`${S.id}.json`;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  S.exported=true;save();toast('تم تصدير ملف الهوية. احتفظ به في مكان آمن.');if(typeof topBar==='function')topBar();
}
function offerApply(o){
  o.exported=true;
  const apply=()=>{S=o;S.tut.done=true;save();closeModal();showMain('city');Sfx.play('win');toast('أهلاً بعودتك '+S.name);if(CLOUD.on()){CLOUD.ready=false;CLOUD.init().then(()=>CLOUD.saveProgress()).catch(()=>{})}};
  if(S&&S.id!==o.id)modal(`<h2>استبدال الهوية الحالية؟</h2><p>ستحل هوية ${esc(o.name)} محل هويتك. صدّر الحالية أولاً إن أردت الاحتفاظ بها.</p>`,[['استبدال','red',apply],['إلغاء','',closeModal]]);
  else apply();
}
/* يقبل: ملف/نص JSON، كود حفظ (base64)، أو كود هوية ID-... */
function importText(raw){
  raw=String(raw||'').trim();
  if(!raw){toast('الصق الكود أولاً');return}
  if(raw.length<64){
    const id=raw.toUpperCase();
    if(!ID_RE.test(id)){Sfx.play('error');toast('صيغة الهوية غير صحيحة. مثال: ID-1234-KSA-0123456789AB');return}
    if(!/^ID-\d{4}-[A-Z]{3}-[0-9A-F]{12}$/.test(id)){Sfx.play('error');toast('هذه هوية قديمة بلا رمز سري: استرجعها من ملف الحفظ .json');return}
    if(!CLOUD.on()){Sfx.play('error');modal('<h2>الحفظ السحابي غير مفعّل</h2><div style="width:100%">كود الهوية وحده لا يحمل بياناتك. استخدم ملف الحفظ .json أو «كود الحفظ» الطويل، أو فعّل Supabase.</div>',[['حسناً','',closeModal]]);return}
    toast('⏳ جاري الاسترجاع…');
    CLOUD.restore(id).then(o=>{if(o&&o.id===id)offerApply(o);else{Sfx.play('error');toast('لا توجد بيانات لهذه الهوية')}}).catch(e=>{Sfx.play('error');toast(cloudErr(e))});
    return;
  }
  let w=null;
  try{w=JSON.parse(raw)}catch(e){try{w=JSON.parse(decodeURIComponent(escape(atob(raw.replace(/\s+/g,'')))))}catch(e2){}}
  try{
    let o=null;
    if(w&&w.game==='bsr2d'&&typeof w.data==='string'){if(checksum(w.data)!==w.sum)throw 0;o=sanitizeSave(JSON.parse(w.data))}
    else if(w&&typeof w==='object'&&Array.isArray(w.items)&&w.id)o=sanitizeSave(w);   // ملف حفظ خام (نسخة S نفسها)
    if(!o)throw 0;offerApply(o);
  }catch(e){Sfx.play('error');toast('الكود أو الملف تالف أو ليس ملف هوية للعبة')}
}
function importSave(file){
  if(!file||file.size>400000){toast('ملف غير صالح');return}
  const r=new FileReader();r.onload=()=>importText(r.result);r.readAsText(file);
}
function importModal(){
  modal(`<h2>استيراد هوية</h2><div style="width:100%;line-height:1.7">الصق <b>كود الهوية الكامل</b> (ID-1234-KSA-0123456789AB) لاسترجاعه من السحابة، أو نص الحفظ، أو اختر ملف <b>.json</b></div>
  <textarea id="impTxt" rows="4" dir="ltr" spellcheck="false" autocomplete="off" aria-label="هويتك الكاملة أو كود الحفظ" placeholder="ID-1234-KSA-0123456789AB…" style="width:100%;font-family:monospace"></textarea>
  <label class="btn blue" style="cursor:pointer">📁 اختيار ملف .json<input type="file" id="impFile" accept=".json,application/json" style="display:none"></label>`,
  [['✔ استرجاع','green',()=>importText($('impTxt').value)],['إلغاء','',closeModal]]);
  const f=$('impFile');if(f)f.onchange=()=>{if(f.files[0]){importSave(f.files[0]);f.value=''}};
}
function saveCode(){
  const data=JSON.stringify(S),w=JSON.stringify({game:'bsr2d',data,sum:checksum(data)}),code=btoa(unescape(encodeURIComponent(w)));
  const ok=()=>{S.exported=true;save();toast('📋 نُسخ كود الحفظ. الصقه في «استيراد هوية»')};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(code).then(ok,()=>fallbackCopy(code,ok));else fallbackCopy(code,ok);
}

/* =============== الموارد والمستويات =============== */
const plvl=()=>levelOf(S.xp);
const hallLv=()=>{const h=S.items.find(i=>i.t==='hall');return h?Math.max(1,h.lv):1};
const blv=t=>{let m=0;for(const i of S.items)if(i.t===t&&i.lv>m)m=i.lv;return m};
const bcount=t=>S.items.filter(i=>i.t===t).length;
const builders=()=>S.items.filter(i=>i.t==='hut'&&i.lv>=1).length;
const busy=()=>S.items.filter(i=>i.up).length;
const capacity=()=>S.items.filter(i=>i.t==='camp'&&i.lv>=1).reduce((a,i)=>a+campCap(i.lv),0);
const armyUsed=()=>TROOP_IDS.reduce((a,t)=>a+(S.army[t]||0)*TROOPS[t].hous,0)+(S.trq||[]).reduce((a,u)=>a+(TROOPS[u.t]?TROOPS[u.t].hous:0),0);
const wallLvMax=()=>Math.max(1,blv('wall')||1);
function canAfford(c){return(!c.gold||S.gold>=c.gold)&&(!c.iron||S.iron>=c.iron)&&(!c.gems||S.gems>=c.gems)}
function spend(c,quiet){
  if(!canAfford(c)){if(!quiet){toast(c.gems&&S.gems<c.gems?'الجواهر لا تكفي':c.iron&&S.iron<c.iron?'الحديد لا يكفي':'الذهب لا يكفي');Sfx.play('error')}return false}
  S.gold-=c.gold||0;S.iron-=c.iron||0;S.gems-=c.gems||0;return true;
}
function addXp(n){
  const before=plvl();S.xp=Math.min(1e10,S.xp+Math.round(n));const after=plvl();
  if(after>before){const g=(after-before)*(20+after*2);S.gold+=g;Sfx.play('levelup');toast(`🎉 المستوى ${after}! مكافأة ${g} ذهب`);if(after%5===0)S.gems+=1}
}
function costHtml(c){return[c.gold?`🪙 ${fmt(c.gold)}`:'',c.iron?`⛏️ ${fmt(c.iron)}`:'',c.gems?`💎 ${c.gems}`:''].filter(Boolean).join(' ')}

/* المهام اليومية: ثلاث مهام تتغير كل يوم */
const MIS_POOL=[
  {k:'raid',n:3,t:'نفّذ 3 غارات',r:{gold:400}},{k:'raid',n:6,t:'نفّذ 6 غارات',r:{gold:900,iron:200}},
  {k:'win',n:2,t:'اكسب معركتين',r:{gold:500}},{k:'star',n:5,t:'اجمع 5 نجوم',r:{iron:300}},
  {k:'build',n:2,t:'ابنِ أو طوّر مبنيين',r:{gold:350}},{k:'train',n:10,t:'درّب 10 جنود',r:{iron:200,gold:150}},
  {k:'mini',n:2,t:'العب طورين مصغرين',r:{gold:450,gems:1}},{k:'loot',n:2000,t:'انهب 2000 ذهب',r:{gold:600}}
];
function todayNum(){return Math.floor(NOW()/864e5)}
function missions(){
  if(S.mis.day!==todayNum()){S.mis={day:todayNum(),prog:{},claimed:{}}}
  const r=mulberry(S.mis.day*7919+S.id.length);const pool=MIS_POOL.slice(),out=[];
  while(out.length<3){out.push(pool.splice((r()*pool.length)|0,1)[0])}
  return out;
}
function track(k,n=1){missions();S.mis.prog[k]=(S.mis.prog[k]||0)+n}

/* مكافأة موحدة لنهاية كل طور. base مقياس صغير (1-15) */
function award(win,base,trophies,extra=0,opt={}){
  base*=takeRB();
  const L=plvl(),gold=Math.round(base*(14+L*3)*(win?1:.35))+extra,iron=Math.round(base*(5+L*1.2)*(win?1:.3)),xp=Math.round(base*(win?9:3));
  const gem=win&&Math.random()<.04?1:0,score=Math.max(trophies,-S.score);
  let chest=null;
  if(win&&Math.random()<.18){chest=Math.random()<.2?'silver':'wood';S.chests.push(chest);S.chests=S.chests.slice(-30)}
  S.gold+=gold;S.iron+=iron;S.gems+=gem;S.score+=score;S.races++;if(win)S.wins++;
  track('mini',opt.raid?0:1);addXp(xp);save();
  return`🪙 <span class="ltr">+${fmt(gold)}</span> · ⛏️ <span class="ltr">+${fmt(iron)}</span> · 🏆 <span class="ltr">${score>=0?'+':''}${score}</span> · ⭐ ${xp} خبرة${gem?' · 💎 جوهرة نادرة!':''}${chest?` · ${CHESTS[chest].ic} حصلت على ${CHESTS[chest].n}`:''}`;
}

/* =============== الواجهة المشتركة =============== */
let tab='city';
function toast(msg){const d=document.createElement('div');d.textContent=msg;$('toast').appendChild(d);setTimeout(()=>d.remove(),2600);while($('toast').children.length>3)$('toast').firstChild.remove()}
function modal(html,buttons=[]){
  const box=$('modalBox');box.onclick=null;box.innerHTML=html;
  const row=document.createElement('div');row.className='row';
  for(const[label,cls,fn]of buttons){const b=document.createElement('button');b.className='btn '+cls;b.textContent=label;b.onclick=()=>{Sfx.play('click');fn()};row.appendChild(b)}
  if(buttons.length)box.appendChild(row);$('modal').classList.add('on');keys={};
  try{box.scrollTop=0;box.focus({preventScroll:true})}catch(e){}
}
function closeModal(){$('modal').classList.remove('on')}
/* وصولية: أزرار الرموز فقط تحصل على وصف نصي لقارئ الشاشة */
const GLYPH_LABEL={'✕':'خروج','＋':'تكبير','－':'تصغير','👁':'تبديل المنظور','🔍':'نظرة عامة','↺':'إعادة / دوران لليسار','↻':'دوران لليمين','◀':'السابق','▶':'التالي','▲':'أعلى','▼':'أسفل','🔊':'الصوت','🔇':'الصوت','⏻':'إغلاق'};
function a11yFix(){
  document.querySelectorAll('button:not([aria-label])').forEach(b=>{
    const t=b.textContent.trim();
    if(t.length&&t.length<=3&&GLYPH_LABEL[t.replace(/\uFE0F/g,'')])b.setAttribute('aria-label',GLYPH_LABEL[t.replace(/\uFE0F/g,'')]);
  });
}
function burst(icon,count=14){
  for(let i=0;i<count;i++){
    const d=document.createElement('div');d.className='fx';d.textContent=icon;d.style.left='50%';d.style.top='55%';document.body.appendChild(d);
    requestAnimationFrame(()=>requestAnimationFrame(()=>{d.style.transform=`translate(${(Math.random()-.5)*320}px,${-80-Math.random()*280}px) rotate(${Math.random()*540}deg)`;d.style.opacity=0}));
    setTimeout(()=>d.remove(),1000);
  }
}
function rankName(score){return score>=3000?'أسطورة الحصار':score>=1500?'قائد الغارات':score>=800?'فارس القرى':score>=400?'مهندس محترف':score>=150?'بنّاء ماهر':'متدرب'}
function idCardHtml(){
  return`<div class="idcard"><div class="line"><b>بطاقة لاعب · قنطرة</b><span>🌉</span></div>
  <div class="line" style="margin:8px 0"><div><div style="font-size:1.6rem">${esc(S.name)}</div><div>${country(S.cc)[2]}</div><div>الرتبة: ${rankName(S.score)} · المستوى ${plvl()}</div></div><div class="flag">${flag(S.cc)}</div></div>
  <div class="line"><span class="code">#${S.id}</span><button class="btn" data-act="copyid" style="min-height:0;padding:2px 8px">📋 نسخ</button><small>بطاقة خيالية داخل لعبة</small></div></div>`;
}
function shieldText(){
  const ms=S.shieldUntil-NOW();if(ms<=0)return'⚠️ بلا درع';
  const m=Math.ceil(ms/6e4);return`🛡️ ${m>=60?Math.floor(m/60)+' س ':''}${m%60} د`;
}

/* =============== التصنيف والخصوم الآليون =============== */
const BOTS=[['صقر نجد','SA',2650],['المهندسة نور','EG',1820],['أبو الجسور','KW',1190],['ليث','JO',860],['ياسمين','MA',540],['Kenji','JP',420],['سيف','AE',260],['Lucas','BR',140],['مبتدئ طموح','OM',60]];

/* =============== سجل الهجمات والدرع =============== */
function addAttack(entry){
  S.log.unshift({at:NOW(),revenged:false,...entry});S.log=S.log.slice(0,15);
  S.gold=Math.max(0,S.gold-entry.loot);
  S.shieldUntil=Math.max(S.shieldUntil,NOW()+18e5);save();
}
/* هجوم آلي يُحاكى عند العودة بعد غياب 20 دقيقة على الأقل وبدون درع */
function offlineAttack(){
  const now=NOW();
  if(!S.tut.done||now-S.lastSeen<12e5||now<S.shieldUntil){save();return null}
  const i=rand32()%BOTS.length,[name,cc]=BOTS[i];
  const defs=S.items.filter(it=>IT[it.t]&&IT[it.t].k==='def'&&it.lv>0).length;
  const defended=Math.random()<Math.min(.7,defs*.08);
  const loot=defended?0:Math.floor(S.gold*lootRate(wallLvMax()));
  const entry={name,cc,bot:true,seed:1000+i*77,th:hallLv(),loot,stars:defended?0:1+rand32()%3};
  addAttack(entry);return entry;
}
/* مستويات مبسطة (1-5) للأطوار المصغرة المأخوذة من النسخة السابقة */
const LV=()=>({mine:modeLv(blv('gmine')||1),barracks:modeLv(blv('barracks')||1),tower:modeLv(blv('cannon')||1),wall:modeLv(wallLvMax())});
