'use strict';
/* المعركة: استكشاف القرى، نشر الجيش، قيادة شخصية بأسلحة متنوعة، دفاعات وفخاخ ومدنيون يهربون */
const THEME_SET=[
  {floor:'#40301f',floor2:'#3a2b1c',deco:'#ffcc2944'},   // رمل
  {floor:'#1f4a35',floor2:'#1c4330',deco:'#3ddc5a55'},   // عشب
  {floor:'#33424f',floor2:'#2e3c49',deco:'#ffffff33'},   // ثلج
  {floor:'#2b2440',floor2:'#272039',deco:'#ff3d5a44'}    // ظلام
];
const TROOP_ORDER=[...TROOP_IDS].sort((a,b)=>TROOPS[a].un-TROOPS[b].un);
const ATTACKABLE=['core','util','res','army','def','dummy'];
const distRect=(e,b)=>Math.hypot(Math.max(b.x-e.x,0,e.x-(b.x+b.w)),Math.max(b.y-e.y,0,e.y-(b.y+b.h)));
function reachOf(wp){
  const a=WP[wp].p;
  switch(a.k){case'melee':return a.r+.3;case'shot':return Math.min(8,a.spd*a.life*.85);case'lob':return a.rng;case'heal':return a.r;case'suicide':return a.r*.75}
  return 1;
}
const raidOpt={army:true};
const unlockedTroops=()=>TROOP_ORDER.filter(t=>TROOPS[t].un<=Math.max(1,blv('barracks')));

/* ---------- صنع المقاتلين ---------- */
function makeFighter(type,x,y,o={}){
  if(type==='hero'){
    const lv=S.heroLv,m=pw(lv),wp=o.wp||S.wp;
    return makeEnt('hero',x,y,{team:0,type:'hero',spr:heroSprites(S.look,lv),wp,dm:m,hp:HERO.hp*m,max:HERO.hp*m,spd:HERO.spd,r:.3,pilot:!!o.pilot,range:reachOf(wp)+2.5,lvl:lv,ang:-Math.PI/2});
  }
  const T=TROOPS[type],lv=S.troopLv[type],eb=typeof EQP!=='undefined'?EQP.bonus(type):{hp:0,dm:0,spd:0,rng:0,arm:0},m0=pw(lv)*(typeof TR!=='undefined'?TR.pow():1),m=m0*(1+eb.dm),mh=m0*(1+eb.hp);
  const e=makeEnt('troop',x,y,{team:0,type,spr:troopSprites(type,lv),wp:T.wp,dm:m,hp:T.hp*mh,max:T.hp*mh,spd:T.spd*(o.pilot?1.1:1)*(1+eb.spd),sc:T.sc||1,r:T.sc?.4:.3,pilot:!!o.pilot,range:reachOf(T.wp)*(1+eb.rng)+2.5,pref:T.pref,lvl:lv,ang:-Math.PI/2,
    el:T.el,armor:Math.min(.75,(T.armor||0)+eb.arm),regen:T.regen||0,fly:!!T.fly,aura:T.aura,summon:T.summon,stealth:T.stealth||0,dm0:m,buff:1,rev:T.rev||0,tid:type,sumT:4});
  if(T.boom||T.rev)e.onDeath=function(){
    const a=arena;if(!a)return;
    if(T.boom)areaDamage(a.world,this.x,this.y,2.6,260*pw(lv),0,{wall:4,col:'#aaa'});
    if(this.rev>0){this.rev=0;this.dead=false;this.hp=this.max*.6;this.invuln=1.2;floatText(a.world,this.x,this.y-1,'🔥','#ff8a2a')}
  };
  return e;
}

/* ---------- شاشة الاستكشاف والاستعداد ---------- */
let scout=null;
/* التوازن: غالباً قرى متوسطة القوة، وأحياناً ضعيفة أو قوية جداً */
const BAND_NAME=['ضعيفة','متوسطة','قوية جداً'],BAND_COL=['#6ee07a','#ffcc29','#ff5a5a'];
function newTarget(){
  const r=Math.random(),band=r<.70?1:r<.85?0:2,hl=hallLv();
  const T=clamp(band===1?hl+((rand32()%3)-1):band===0?hl-2-(rand32()%2):hl+2+(rand32()%2),1,MAXLV),seed=rand32(),rnd=mulberry(seed),arch=archFor(T,rnd);
  const t=genVillage(seed,T,arch);t.band=band;if(band===2){t.gold=Math.round(t.gold*1.5);t.iron=Math.round(t.iron*1.5);t.trophies=Math.round(t.trophies*1.5)}if(band===0){t.gold=Math.round(t.gold*.7);t.iron=Math.round(t.iron*.7)}
  return t;
}
function findRaid(first=true){
  if(!S.tut.done&&S.tut.step<5){toast('أكمل خطوات التعليم أولاً');return}
  if(first&&CONFIG.LIVE_SEARCH&&typeof FR!=='undefined'&&FR.usable())return liveSearch();
  scout={target:newTarget(),lens:false};
  if(!first){const cost=5+hallLv()*2;if(!spend({gold:cost}))return;save();topBar()}
  showScout();
}
/* بحث عن لاعب حقيقي (يعمل فقط عند CONFIG.LIVE_SEARCH=true). يرجع لقرية مولّدة إن لم يوجد أحد خلال 9 ثوانٍ */
function snapTarget(r){
  if(!r||!Array.isArray(r.items))return null;
  const items=sanitizeItems(r.items,600),th=clamp(Math.floor(num(r.th,1,MAXLV,1)),1,MAXLV);
  if(!items.some(i=>i.t==='hall'))return null;
  const gold=Math.round(250*Math.pow(th,1.45)),nm=String(r.name||'لاعب').slice(0,16);
  return{name:nm,arch:'live',th,items,civs:4,gold,iron:Math.round(gold*.5),wallLv:clamp(th+3,1,MAXLV),seed:th*7+3,stars:3,owner:nm,cc:country(r.cc)[0],trophies:20+Math.floor(th/2),band:1,live:true};
}
function liveSearch(){
  let done=false;const t0=Date.now();
  modal('<h2>🔎 جارٍ البحث عن لاعب حقيقي…</h2><div class="bar"><i id="srBar" style="width:5%"></i></div><p class="sub" id="srTxt">نبحث عن قرية بمستواك</p><p class="sub">إن لم نجد أحداً نعرض لك قرية قريبة من مستواك.</p>',[['إلغاء','',()=>{done=true;clearInterval(iv);closeModal()}]]);
  const iv=setInterval(()=>{const b=$('srBar');if(b)b.style.width=Math.min(100,(Date.now()-t0)/90)+'%'},200);
  const fin=tg=>{if(done)return;done=true;clearInterval(iv);closeModal();scout={target:tg||newTarget(),lens:false};showScout()};
  const wait=ms=>Math.max(0,2500-(Date.now()-t0));
  FR.rpc('raid_find',{p_th:hallLv()}).then(r=>{
    const tg=snapTarget(r);
    setTimeout(()=>fin(tg),wait());
  }).catch(()=>setTimeout(()=>fin(null),wait()));
  setTimeout(()=>fin(null),9000);
}
function showScout(){
  const t=scout.target,A=ARCH[t.arch],pilots=['hero',...(raidOpt.practice?TROOP_ORDER:TROOP_ORDER.filter(x=>S.army[x]>0))];
  if(!pilots.includes(S.pilot))S.pilot='hero';
  const army=TROOP_ORDER.filter(x=>S.army[x]>0).map(x=>`${S.army[x]}× ${TROOPS[x].n}`).join('، ')||'لا جنود';
  const heroOk=true,cost=5+hallLv()*2;
  modal(`<h2>${flag(t.cc)} ${esc(t.name)}</h2>
  <p class="sub">${esc(t.owner)} · ${A.n} · قصر مستوى ${t.th}</p>
  <canvas id="scoutCv" width="330" height="280" style="width:min(100%,360px);border:3px solid #000;image-rendering:pixelated"></canvas>
  <p>${A.desc}</p>${A.tip?`<p class="sub">💡 فكرة تصميم: ${A.tip}</p>`:''}
  <p>قوة القرية: <b style="color:${BAND_COL[t.band===undefined?1:t.band]}">${BAND_NAME[t.band===undefined?1:t.band]}</b> · الصعوبة: ${'★'.repeat(t.stars)}${'☆'.repeat(5-t.stars)} · 🪙 <span class="ltr">${fmt(t.gold)}</span> · ⛏️ <span class="ltr">${fmt(t.iron)}</span> · 🏆 +${t.trophies}</p>
  ${scout.coop?`<p style="color:#7cf0ff">👥 يهاجم معك ${esc(scout.coop.name)} وجيشه — الغنائم تتقسم بينكم نصف بنصف (مع مكافأة تعاون +30%)</p>`:''}
  <label style="width:100%">القائد: <select id="selPilot" aria-label="القائد">${pilots.map(p=>`<option value="${p}" ${S.pilot===p?'selected':''}>${p==='hero'?'🦸 بطلي ('+(WP[S.wp].n)+')':TROOPS[p].n+' (مستوى '+S.troopLv[p]+')'}</option>`).join('')}</select></label>
  <label style="width:100%"><input type="checkbox" id="chkArmy" ${raidOpt.army?'checked':''}> أهاجم مع جيشي (${army})</label>
  <p class="sub">🔎 عدسة كاشفة: ${S.lens} ${S.lens>0?`<button class="btn ${scout.lens?'sel':''}" id="btnLens">${scout.lens?'مفعلة':'استخدم'}</button>`:'(تُشترى من المتجر)'}</p>`,
  [['⚔️ هجوم','red',()=>{
    S.pilot=$('selPilot').value;raidOpt.army=$('chkArmy').checked;
    if(scout.lens){if(S.lens<1){scout.lens=false}else S.lens--}
    save();startRaid(t,{pilot:S.pilot,army:raidOpt.army,lens:scout.lens,revenge:scout.revenge,coop:scout.coop});
  }],[`التالي 🪙${cost}`,'blue',()=>findRaid(false)],['إلغاء','',closeModal]]);
  const b=$('btnLens');if(b)b.onclick=()=>{scout.lens=!scout.lens;showScout()};
  drawScoutPreview(t);
}
function drawScoutPreview(t){
  const c=$('scoutCv');if(!c)return;const x=c.getContext('2d');
  const bw=buildWorld(t.items,{friendly:1,wallLv:t.wallLv});
  const ww=bw.world.w*TS,wh=bw.world.h*TS,k=Math.min(c.width/ww,c.height/wh),cam={s:k,x:(ww-c.width/k)/2,y:(wh-c.height/k)/2};
  drawTop(x,bw.world,cam,c.width,c.height,THEME_SET[t.seed%4],{lens:scout&&scout.lens});
  x.setTransform(1,0,0,1,0,0);
}

/* ---------- بدء المعركة ---------- */
function startPractice(){raidOpt.practice=true;scout={target:genPracticeVillage(),lens:true};showScout();raidOpt.practice=false}
function startTutorialRaid(){startRaid(genTutorialVillage(),{pilot:'hero',army:true,tutorial:true})}
function startRaid(target,opt={}){
  const bw=buildWorld(target.items,{friendly:1,wallLv:target.wallLv||1}),world=bw.world,M=WM.M;
  if(opt.lens)for(const b of world.blocks)b.hidden=false;
  const rnd=mulberry(target.seed||1);
  for(let i=0;i<(target.civs||0);i++){
    for(let k=0;k<40;k++){
      const x=M+1+rnd()*(WM.IW-2),y=M+1+rnd()*(WM.IH-2);
      if(!cellAt(world,x,y)){world.ents.push(makeEnt('civ',x,y,{team:-1,spr:[villagerSprite(i,0),villagerSprite(i,1)],hp:30,max:30,r:.25,wait:rnd()*2}));break}
    }
  }
  const practice=!!opt.practice||!!target.practice;
  const cards={};
  if(opt.army!==false)for(const t of TROOP_ORDER){const n=practice?99:S.army[t];if(n>0)cards[t]=n}
  let pilotType=opt.pilot||'hero';
  if(pilotType!=='hero'&&!practice){
    if(!(S.army[pilotType]>0))pilotType='hero';
    else{S.army[pilotType]--;if(cards[pilotType])cards[pilotType]--}
  }
  const pilot=makeFighter(pilotType,WM.W/2,WM.H-1.6,{pilot:true});
  world.ents.push(pilot);
  if(S.shieldUntil>NOW()&&!practice&&!opt.tutorial){S.shieldUntil=0;toast('أُلغي درعك لأنك بدأت غارة')}
  if(opt.revenge!==undefined&&S.log[opt.revenge]){S.log[opt.revenge].revenged=true}
  const sel=Object.keys(cards)[0]||null;
  save();
  const coopPal=opt.coop||null;
  openArena({type:'raid',world,hero:pilot,pilotType,target,bw,cards,sel,practice,tutorial:!!opt.tutorial,online:!!opt.online,lens:!!opt.lens,
    time:180,started:false,overview:true,count:0,ff:{},ffT:0,live:[],depT:0,theme:THEME_SET[(target.seed||0)%4],
    counted:bw.targets.filter(b=>ATTACKABLE.includes(IT[b.type].k)),coopPal,intro:practice?'ساحة التدريب: جرّب كل شيء':`غارة على ${target.name} — انشر جنودك من الحواف`});
  if(coopPal&&typeof coopSetup==='function'){coopSetup(arena,coopPal);aBanner(`👥 ${coopPal.name} ينضم إليك عند بدء الهجوم`,3)}
}
/* نقل المخزون: الجنود المنشورة تُخصم لحظة النشر */
function deployAt(t){
  const a=arena,w=a.world,M=WM.M;
  if(!a.sel||!(a.cards[a.sel]>0))return false;
  const inner=t.x>=M&&t.x<M+WM.IW&&t.y>=M&&t.y<M+WM.IH;
  if(inner)return false;
  let x=clamp(t.x,1.3,w.w-1.3),y=clamp(t.y,1.3,w.h-1.3);
  for(let k=0;k<12&&isSolid(w,x,y,.3);k++){x+=(Math.random()-.5)*1.2;y+=(Math.random()-.5)*1.2;x=clamp(x,1.3,w.w-1.3);y=clamp(y,1.3,w.h-1.3)}
  if(isSolid(w,x,y,.3))return false;
  const grp=TROOPS[a.sel].grp||1;
  for(let g=0;g<grp;g++)w.ents.push(makeFighter(a.sel,x+Math.random()*.6,y+Math.random()*.4));
  a.cards[a.sel]--;if(!a.practice)S.army[a.sel]=Math.max(0,S.army[a.sel]-1);
  a.started=true;Sfx.play('place');spark(w,x,y,'#fff',4);
  if(a.cards[a.sel]<=0){const next=Object.keys(a.cards).find(k=>a.cards[k]>0);a.sel=next||null}
  renderCards();return true;
}
function renderCards(){
  const a=arena,el=$('aCards');if(!el)return;el.innerHTML='';
  for(const t of TROOP_ORDER){
    if(!(t in a.cards))continue;
    const b=document.createElement('button'),n=a.cards[t];
    b.className='btn card-t'+(a.sel===t?' sel':'');b.disabled=n<=0;
    const cv=document.createElement('canvas');cv.width=24;cv.height=26;cv.getContext('2d').drawImage(troopSprites(t,S.troopLv[t])[0],0,0);
    b.appendChild(cv);const sp=document.createElement('span');sp.textContent=a.practice?'∞':n;b.appendChild(sp);
    b.title=TROOPS[t].n;b.onclick=()=>{a.sel=t;renderCards()};el.appendChild(b);
  }
}
function cycleWeapon(){
  const a=arena;if(!a||a.type!=='raid'||a.pilotType!=='hero'||a.hero.dead)return;
  const i=(S.weapons.indexOf(S.wp)+1)%S.weapons.length;S.wp=S.weapons[i];
  a.hero.wp=S.wp;a.hero.range=reachOf(S.wp)+2.5;save();Sfx.play('click');refreshRaidButtons();toast(`${WP[S.wp].ic} ${WP[S.wp].n}`);
}
function refreshRaidButtons(){
  const a=arena;if(!a||a.type!=='raid')return;
  const W=WP[a.hero.wp],b=$('aAlt'),w=$('aWeap');
  if(b){b.style.display=W.a?'':'none';b.textContent=W.a?'✨ '+W.a.n:''}
  if(w){w.style.display=a.pilotType==='hero'&&S.weapons.length>1?'':'none';w.textContent=`${WP[a.hero.wp].ic} تبديل`}
  const f=$('aFire');if(f)f.textContent=WP[a.hero.wp].p.k==='melee'||WP[a.hero.wp].p.k==='suicide'?'⚔️':'💥';
}
function raidStats(a){
  let tot=0,dead=0,hall=null;
  for(const b of a.counted){tot++;if(b.dead)dead++;if(b.type==='hall'||b.type==='core')hall=b}
  const pct=tot?dead/tot:0,stars=a.practice?0:(hall&&hall.dead?1:0)+(pct>=.5?1:0)+(pct>=.995?1:0);
  return{pct,stars,tot,dead};
}

/* ---------- الدفاعات ---------- */
function zoneHit(w,x,y,r,dmg,o={}){
  for(const e of w.ents){
    if(e.dead||e.team!==0)continue;
    if(Math.hypot(e.x-x,e.y-y)<=r+e.r){hurt(w,e,dmg,true);if(o.slow)e.slow=Math.max(e.slow,o.slow)}
  }
}
function stepDefenses(dt){
  const a=arena,w=a.world;a.sfxT=Math.max(0,(a.sfxT||0)-dt);
  for(const b of w.blocks){
    if(b.dead||!b.def||b.building)continue;
    b.cool-=dt;
    const c={x:b.x+b.w/2,y:b.y+b.h/2,team:1},D=b.def;
    let tg=null,bd=b.range;
    for(const e of w.ents){
      if(e.dead||e.team!==0)continue;
      const d=Math.hypot(e.x-c.x,e.y-c.y);
      if(d<bd&&d>=(D.minr||0)&&(e.invuln||0)<=0&&!(e.stealth>0)){bd=d;tg=e}
    }
    if(b.hidden&&!b.revealed){
      for(const e of w.ents)if(!e.dead&&e.team===0&&Math.hypot(e.x-c.x,e.y-c.y)<b.range+1){b.revealed=true;floatText(w,c.x,c.y-1,'⚡','#bff3ff');break}
    }
    if(!tg){continue}
    const ang=Math.atan2(tg.y-c.y,tg.x-c.x);b.aim=ang;
    if(b.cool>0)continue;
    b.cool=b.rate;
    const snd=n=>{if(a.sfxT<=0){Sfx.play(n);a.sfxT=.07}};
    switch(D.hit){
      case'shot':shoot(w,c,ang,{dmg:b.dmg,over:true,spd:D.spd,life:b.range/D.spd+.1,color:b.type==='archer'?'#f4e6c0':'#ffd34d'});snd(b.type==='archer'?'pew':'shoot');break;
      case'lob':lob(w,c,tg.x,tg.y,{dmg:b.dmg,r:D.splash,col:'#222',noBlocks:1});break;
      case'flame':zoneHit(w,tg.x,tg.y,1.1,b.dmg);w.fx.push({t:'line',x:c.x,y:c.y,a:ang,r:Math.min(bd,b.range),life:.18,max:.18,col:'#ff8a2a'});spark(w,tg.x,tg.y,'#ff8a2a',4);snd('hit');break;
      case'frost':zoneHit(w,tg.x,tg.y,1.6,b.dmg,{slow:2});w.fx.push({t:'ring',x:tg.x,y:tg.y,r:1.6,life:.3,max:.3,col:'#bff3ff'});snd('ice');break;
      case'zap':{
        let n=0;hurt(w,tg,b.dmg);w.fx.push({t:'zap',x:c.x,y:c.y,x2:tg.x,y2:tg.y,life:.22,max:.22,col:'#bff3ff'});
        for(const e of w.ents)if(n<2&&!e.dead&&e.team===0&&e!==tg&&Math.hypot(e.x-tg.x,e.y-tg.y)<2.5){n++;hurt(w,e,b.dmg*.6);w.fx.push({t:'zap',x:tg.x,y:tg.y,x2:e.x,y2:e.y,life:.22,max:.22,col:'#bff3ff'})}
        snd('trap');break}
    }
  }
}

/* ---------- ذكاء الجنود ---------- */
function goalsFor(a,pref){
  const w=a.world;let list;
  if(pref==='def')list=a.live.filter(b=>b.def);
  else if(pref==='wall')list=w.blocks.filter(b=>!b.dead&&b.type==='wall');
  if(!list||!list.length)list=a.live;
  if(!list.length)list=w.blocks.filter(b=>!b.dead&&b.hp!==Infinity);
  const g=[];for(const b of list)for(let i=b.x;i<b.x+b.w;i++)for(let j=b.y;j<b.y+b.h;j++)g.push([i,j]);
  return g;
}
const passCost=b=>b.hp===Infinity?Infinity:b.type==='wall'?3+Math.min(10,b.hp/150):6;
function ffFor(a,pref){return a.ff[pref]||(a.ff[pref]=flowField(a.world,goalsFor(a,pref),{pass:passCost}))}
function stepTroop(e,dt,troops){
  const a=arena,w=a.world;
  if(e.dead||e.frozen>0||e.stun>0||e.dash)return;
  if(e.stealth>0)e.stealth-=dt;
  if(e.aura){for(const o of troops)if(!o.dead&&Math.hypot(o.x-e.x,o.y-e.y)<3.6)o.buff=Math.max(o.buff,1.25)}
  if(e.summon){e.sumT-=dt;if(e.sumT<=0&&troops.length<60){e.sumT=7;for(let i=0;i<2;i++){const s=makeFighter('skeleton',e.x+(i?.4:-.4),e.y+.3);w.ents.push(s)}Sfx.play('place');spark(w,e.x,e.y,'#a07aff',6)}}
  const W=WP[e.wp],P=W.p;
  // نفور خفيف بين الجنود كي لا يتكدسوا
  for(const o of troops){if(o===e||o.dead)continue;const dx=e.x-o.x,dy=e.y-o.y,d=Math.hypot(dx,dy);if(d<.4&&d>.001)moveEnt(w,e,dx/d*dt*1.2,dy/d*dt*1.2,true)}
  if(P.k==='heal'){
    let tg=null,bd=99;
    for(const o of troops)if(o!==e&&!o.dead&&o.hp<o.max){const d=Math.hypot(o.x-e.x,o.y-e.y);if(d<bd){bd=d;tg=o}}
    if(!tg)for(const o of troops)if(o!==e&&!o.dead&&o.type!=='healer'){const d=Math.hypot(o.x-e.x,o.y-e.y);if(d<bd){bd=d;tg=o}}
    if(!tg)return;
    if(bd<=P.r*.8)tryAttack(w,e,false,0);
    else if(bd>1.8){const an=Math.atan2(tg.y-e.y,tg.x-e.x);e.ang=an;const sp=e.spd*dt;if(!moveEnt(w,e,Math.cos(an)*sp,Math.sin(an)*sp))moveEnt(w,e,Math.cos(an)*sp,0)||moveEnt(w,e,0,Math.sin(an)*sp)}
    return;
  }
  const reach=reachOf(e.wp);
  const pool=e.pref==='def'?a.live.filter(b=>b.def):e.pref==='wall'?a.walls:a.live;
  let tb=null,bd=1e9;
  for(const b of (pool.length?pool:a.live)){if(b.dead)continue;const d=distRect(e,b);if(d<bd){bd=d;tb=b}}
  const cx=tb?tb.x+tb.w/2:0,cy=tb?tb.y+tb.h/2:0;
  if(tb&&bd<=reach&&(P.k==='melee'||P.k==='suicide'||P.k==='lob'||e.fly||canHit(w,e,tb))){
    const an=Math.atan2(cy-e.y,cx-e.x);e.ang=an;
    if(tryAttack(w,e,false,an,cx,cy)&&W.a&&W.a.k!=='dash'&&e.cool2<=0&&Math.random()<.5)tryAttack(w,e,true,an,cx,cy);
    return;
  }
  if(e.fly&&tb){const an=Math.atan2(cy-e.y,cx-e.x);e.ang=an;const sp=e.spd*dt*(e.slow>0?.5:1);e.x=clamp(e.x+Math.cos(an)*sp,1,w.w-1);e.y=clamp(e.y+Math.sin(an)*sp,1,w.h-1);return}
  const blk=followFlow(w,e,ffFor(a,pool.length?e.pref:'any'),dt);
  if(blk&&blk.hp!==Infinity&&blk.friendly===1){
    const an=Math.atan2(blk.y+blk.h/2-e.y,blk.x+blk.w/2-e.x);e.ang=an;
    if(distRect(e,blk)<=reach+.4)tryAttack(w,e,false,an,blk.x+blk.w/2,blk.y+blk.h/2);
  }
}
function stepPilot(dt){
  const a=arena,w=a.world,p=a.hero;
  if(p.dead)return;
  if(drivePlayer(w,p,false,dt))a.started=true;
  const fire=keys.Space||keys.KeyJ||input.fire,alt=keys.KeyK||input.alt;
  if(!fire&&!alt)return;
  a.started=true;
  const ang=aimAssist(w,p,false);
  const tx=input.aim?input.aim.x:p.x+Math.cos(ang)*7,ty=input.aim?input.aim.y:p.y+Math.sin(ang)*7;
  p.ang=ang;
  if(alt)tryAttack(w,p,true,ang,tx,ty);else tryAttack(w,p,false,ang,tx,ty);
}

/* ---------- الحلقة ---------- */
function updateRaid(dt){
  const a=arena,w=a.world;
  if(a.bannerT>0){a.bannerT-=dt;if(a.bannerT<=0)$('aBanner').textContent=''}
  a.depT-=dt;
  if(a.over){stepFx(w,dt);return}
  a.ffT-=dt;
  if(a.ffT<=0){
    a.ffT=.7;a.ff={};
    a.live=w.blocks.filter(b=>!b.dead&&b.hp!==Infinity&&ATTACKABLE.includes(IT[b.type].k));
    a.walls=w.blocks.filter(b=>!b.dead&&b.type==='wall');
  }
  if(a.started)a.time-=dt;
  const troops=w.ents.filter(e=>e.team===0&&e.type&&e.type!=='hero'&&!e.pilot);
  for(const o of w.ents)if(o.team===0&&o.dm0){o.dm=o.dm0*(o.buff||1);o.buff=1}
  stepPilot(dt);
  for(const e of w.ents){if(e.dead)continue;stepEnt(w,e,dt);if(e.team===0&&e.type&&!e.pilot)stepTroop(e,dt,troops)}
  stepDefenses(dt);stepShots(w,dt);stepLobs(w,dt);stepTraps(w,dt);stepCivs(w,dt,0);stepFx(w,dt);
  w.ents=w.ents.filter(e=>!e.dead||e===a.hero||e.kind==='hero');
  const r=raidStats(a),alive=w.ents.some(e=>!e.dead&&e.team===0),left=Object.values(a.cards).some(n=>n>0);
  a.stat=r;
  const m=Math.max(0,Math.ceil(a.time));
  $('aStat').textContent=`❤️ ${Math.max(0,Math.ceil(a.hero.hp))}/${Math.ceil(a.hero.max)}`;
  $('aInfo').textContent=`⏱ ${Math.floor(m/60)}:${String(m%60).padStart(2,'0')} · 💥 ${Math.round(r.pct*100)}%${a.practice?'':' · '+'⭐'.repeat(r.stars)+'☆'.repeat(3-r.stars)}`;
  if(!a.practice&&r.pct>=.995)endRaid();
  else if(a.time<=0)endRaid();
  else if(!alive&&!left&&a.started)endRaid();
}
function endRaid(){
  const a=arena;if(!a||a.over)return;
  const r=raidStats(a),t=a.target,w=a.world;
  if(a.practice){
    finishArena(true,'🎓 انتهى التدريب',`دمّرت ${Math.round(r.pct*100)}% من الساحة. لا خسائر ولا مكاسب.`,()=>{leaveArena();startPractice()});return;
  }
  // الناجون يعودون للمعسكر
  for(const e of w.ents)if(e.team===0&&!e.ally&&!e.dead&&e.type&&e.type!=='hero'&&e.type===a.pilotType&&e.pilot)S.army[e.type]++;
  for(const e of w.ents)if(e.team===0&&!e.ally&&!e.dead&&e.type&&e.type!=='hero'&&!e.pilot&&!TROOPS[e.type].hid&&!(TROOPS[e.type].grp&&Math.random()>1/TROOPS[e.type].grp))S.army[e.type]++;
  const cb=1+comfortBonus()/100,win=r.stars>=1,co=a.coop?1.3/2:1,loot=Math.round(t.gold*r.pct*cb*co),iron=Math.round(t.iron*r.pct*cb*co);
  if(a.coop){a.coop.pal.bond+=win?2:1}
  const tro=win?Math.round(t.trophies*r.stars/3):-8;
  S.gold+=loot;S.iron+=iron;S.score=Math.max(0,S.score+tro);S.races++;if(win)S.wins++;
  TR.record(t.name,r.stars,r.pct,loot,win);track('raid');if(win)track('win');track('star',r.stars);track('loot',loot);
  addXp(15+r.stars*25+Math.round(r.pct*30));
  let chest=null;
  if(r.stars===3||(win&&Math.random()<.25)){chest=r.stars===3?'silver':'wood';S.chests.push(chest);S.chests=S.chests.slice(-30)}
  if(Math.random()<r.stars*.03)S.gems++;
  save();topBar();
  if(a.online&&typeof Net!=='undefined')Net.send({t:'raided',stars:r.stars,loot:Math.round(loot*.3)});
  if(t.tutorial&&typeof tutAdvance==='function')tutAdvance('raid');
  const title=r.stars===3?'🏆 تدمير كامل!':win?'✅ غارة ناجحة':'❌ فشلت الغارة';
  finishArena(win,title,`<div style="font-size:2rem">${'⭐'.repeat(r.stars)}${'☆'.repeat(3-r.stars)}</div>دمّرت ${Math.round(r.pct*100)}%<br>${a.coop?`👥 تقسيم مع ${esc(a.coop.pal.name)}: لك 🪙 ${fmt(loot)} · له 🪙 ${fmt(loot)}<br>`:''}🪙 <span class="ltr">+${fmt(loot)}</span> · ⛏️ <span class="ltr">+${fmt(iron)}</span> · 🏆 <span class="ltr">${tro>=0?'+':''}${tro}</span>${chest?`<br>${CHESTS[chest].ic} ${CHESTS[chest].n}!`:''}`,t.tutorial?null:()=>{leaveArena();findRaid(true)});
}
function raidCamera(c,a){
  const w=a.world,ww=w.w*TS,wh=w.h*TS,full=Math.min(c.width/ww,c.height/wh);
  if(a.overview)return{s:full,x:(ww-c.width/full)/2,y:(wh-c.height/full)/2};
  const s=Math.max(full,Math.min(c.width,c.height)/(13*TS)),vw=c.width/s,vh=c.height/s;
  const f=a.hero.dead?(w.ents.find(e=>e.team===0&&!e.dead)||a.hero):a.hero;
  return{s,x:vw>=ww?(ww-vw)/2:clamp(f.x*TS-vw/2,0,ww-vw),y:vh>=wh?(wh-vh)/2:clamp(f.y*TS-vh/2,0,wh-vh)};
}
function drawRaid(){
  const a=arena,c=$('acv');fitCanvas(c,false,true);const x=c.getContext('2d');
  a.cam=raidCamera(c,a);
  drawTop(x,a.world,a.cam,c.width,c.height,a.theme,{lens:a.lens});
  if(a.sel&&!a.over){
    const M=WM.M*TS,W=a.world.w*TS,H=a.world.h*TS;x.fillStyle='#3ddc5a22';
    x.fillRect(TS,TS,W-2*TS,M-TS);x.fillRect(TS,H-M,W-2*TS,M-TS);x.fillRect(TS,M,M-TS,H-2*M);x.fillRect(W-M,M,M-TS,H-2*M);
  }
  x.setTransform(1,0,0,1,0,0);
  const p=a.hero,hp=Math.max(0,p.hp/p.max),bw=Math.min(140,c.width*.4),hy=Math.round(c.height*.1);
  x.fillStyle='#000';x.fillRect(c.width/2-bw/2-2,hy-2,bw+4,10);x.fillStyle=hp>.35?'#3ddc5a':'#ff3d5a';x.fillRect(c.width/2-bw/2,hy,bw*hp,6);
}
