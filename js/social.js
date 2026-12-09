'use strict';
/* v5: الأبواب، الخوايا، الضيافة (صب وتقطيع)، الزيارة، الهجوم المشترك */

/* ---------- الخوايا (شخصيات محاكاة محفوظة محلياً) ---------- */
const PAL_NAMES=[['أبو سعود','m'],['فيصل','m'],['نورة','f'],['ريم','f'],['عبدالله','m'],['سلمان','m'],['هيفاء','f'],['تركي','m'],['لمى','f'],['بدر','m'],['منال','f'],['ماجد','m']];
function randLook(g){
  const pick=a=>a[(Math.random()*a.length)|0],L={g};
  for(const k in COSM_IDX)L[k]=(Math.random()*COSM_IDX[k])|0;
  const free=c=>COSM[c].filter(r=>!r[2]&&!r[3]).map(r=>r[0]);
  for(const c in COSM)L[c]=pick(free(c));
  const fh=['long','pony','bob','braid','bun'],mh=['short','buzz'];
  if(g==='f'){L.hair=pick(fh);L.top=pick(['blouse','dress']);L.bottom=pick(['skirt','black']);L.face='none'}
  else{L.hair=pick(mh);L.top=pick(['tee']);L.bottom=pick(['jeans','black']);L.hat=Math.random()<.4?'none':L.hat}
  return cleanLook(L);
}
function addPal(){
  S.pals=S.pals||[];
  const used=new Set(S.pals.map(p=>p.name)),pool=PAL_NAMES.filter(n=>!used.has(n[0]));
  if(!pool.length||S.pals.length>=12)return null;
  const [name,g]=pool[(Math.random()*pool.length)|0];
  const p={id:'P'+((Math.random()*1e7)|0),name,look:randLook(g),lv:Math.max(1,S.heroLv+((Math.random()*5)|0)-2),seed:(rand32()%2147000000)+1,bond:0};
  S.pals.push(p);return p;
}
function ensurePals(){if(!Array.isArray(S.pals))S.pals=[];while(S.pals.length<3)if(!addPal())break}
const palById=id=>(S.pals||[]).find(p=>p.id===id);
const palSprites=p=>heroSprites(p.look,p.lv);

function showPals(){
  if(typeof FR!=='undefined'&&CLOUD.on()&&FR.usable()){
    const fr=FR.list.filter(f=>f.rel==='friend');
    if(fr.length){
      const rows=fr.map(f=>`<div class="panel" style="display:flex;gap:8px;align-items:center;margin:4px 0;width:100%"><div style="flex:1;text-align:right"><b>${esc(String(f.name||'صديق').slice(0,16))}</b> ${f.cc?flag(f.cc):''}<br><small>${f.online?'<span style="color:#4cd964">●</span> متصل':'○ غير متصل'} · 🏆${fmt(f.score||0)}</small></div>
      <div style="display:flex;flex-wrap:wrap;gap:4px;justify-content:flex-end"><button class="btn gold" data-act="frinv2" data-f="${esc(f.fid)}" data-m="hosting">🏠 يزورني</button><button class="btn blue" data-act="frinv2" data-f="${esc(f.fid)}" data-m="visit">🚪 أزوره</button><button class="btn red" data-act="frinv2" data-f="${esc(f.fid)}" data-m="coop">🤝 تعاون معه</button></div></div>`).join('');
      modal(`<h2>👥 خوياك</h2><div style="width:100%;max-height:60vh;overflow:auto">${rows}</div><div class="sub">«يزورني»: أنت المضيف تقطّع وتصبّ. «أزوره»: أنت الضيف. المكافأة متساوية.</div>`,[['➕ أضف صديقاً','green',()=>{closeModal();moreTab='friends';showMain('more')}],['إغلاق','',closeModal]]);
      return;
    }
  }
  ensurePals();save();
  const rows=S.pals.map(p=>`<div class="panel" style="display:flex;gap:8px;align-items:center;margin:4px 0;width:100%">${imgOf(palSprites(p)[0],3)}<div style="flex:1;text-align:right"><b>${esc(p.name)}</b> · مستوى ${p.lv}<br><small>❤️ صداقة ${p.bond}</small></div>
  <div style="display:flex;flex-wrap:wrap;gap:4px;justify-content:flex-end"><button class="btn gold" data-act="phost" data-id="${p.id}">🏠 يزورني</button><button class="btn blue" data-act="pvisit" data-id="${p.id}">🚪 أزوره</button><button class="btn red" data-act="pcoop" data-id="${p.id}">⚔️ هجوم معه</button></div></div>`).join('');
  modal(`<h2>👥 خوياك</h2><div style="width:100%;max-height:60vh;overflow:auto">${rows}</div><div class="sub">لا أصدقاء حقيقيين بعد — هذي شخصيات محاكاة. أضف أخاك بهويته من «المزيد ← أصدقاء» لتظهر هنا.</div>`,
    [...(S.pals.length<12?[['➕ خوي جديد','green',()=>{addPal();save();showPals()}]]:[]),['إغلاق','',closeModal]]);
}

/* ---------- الأبواب ---------- */
function doorModal(id){
  const it=itemById(id);if(!it)return;
  const d=IT[it.t];
  modal(`<h2>🚪 ${d.n}</h2><div style="width:100%">الباب مغلق… افتحه وادخل. اختر طريقة الرؤية:</div>`,
    [['👁 منظور أول','gold',()=>openDoor(id,true)],['🧍 منظور ثالث','blue',()=>openDoor(id,false)],['إلغاء','',closeModal]]);
}
function openDoor(id,fp){
  closeModal();Sfx.init();Sfx.tone(140,.3,'sawtooth',.05,80);Sfx.tone(90,.25,'square',.03,60,.15);
  const el=document.createElement('div');el.className='door-anim';el.innerHTML='<i></i><i></i>';document.body.appendChild(el);
  setTimeout(()=>enterRoom(id,fp),260);setTimeout(()=>el.remove(),700);
}
ROOMACT.enter=d=>doorModal(+d.id);

/* رسم الأبواب على المباني + أسماء الضيوف */
const _drawVillage=drawVillage;
drawVillage=function(){
  _drawVillage();
  const v=village;if(!v||v.fp||!v.cam||!v.bw)return;
  const c=$('vcv'),x=c.getContext('2d'),cam=v.cam;
  x.setTransform(cam.s,0,0,cam.s,-cam.x*cam.s,-cam.y*cam.s);x.imageSmoothingEnabled=false;
  for(const it of S.items){
    const d=IT[it.t];if(!d||it.lv<1||it.up||['wall','trap','deco','obst'].includes(d.k))continue;
    const b=v.bw.blockOf.get(it);if(!b)continue;
    const cx=(b.x+b.w/2)*TS,by=(b.y+b.h)*TS,near=Math.hypot(v.hero.x-(b.x+b.w/2),v.hero.y-(b.y+b.h))<2.6;
    x.fillStyle='#000';x.fillRect(cx-4,by-9,8,9);
    x.fillStyle=near?'#2a1a0a':'#8a5a2a';x.fillRect(cx-3,by-8,6,8);
    if(near){x.fillStyle='#ffcc29';x.fillRect(cx-1,by-6,2,6)}else{x.fillStyle='#ffcc29';x.fillRect(cx+1,by-4,1,1);x.fillStyle='#5a3a1a';x.fillRect(cx-3,by-8,6,1)}
  }
  if(v.guest&&v.guest.ent){
    const g=v.guest.ent;x.textAlign='center';x.font='bold 8px Tahoma';x.fillStyle='#000';x.fillText(v.guest.pal.name,g.x*TS+1,g.y*TS-23);x.fillStyle='#7cf0ff';x.fillText(v.guest.pal.name,g.x*TS,g.y*TS-24);
  }
  x.setTransform(1,0,0,1,0,0);
};

/* ---------- استضافة الخوي في قريتك ---------- */
function hostPal(id){
  const p=palById(id);if(!p)return;closeModal();
  if(tab!=='city'||!village){showMain('city')}
  const v=village;if(!v)return;
  if(v.guest){toast('عندك ضيف الآن');return}
  const g=makeEnt('guest',v.hero.x+1.5,v.hero.y+1,{team:-1,spr:palSprites(p),hp:1,max:1,r:.3,spd:2.4,ang:Math.PI/2});
  v.world.ents.push(g);v.guest={pal:p,ent:g,flowT:0,flow:null,served:0};
  toast(`🙋 وصل ${p.name} لزيارتك`);Sfx.play('coin');syncGuestUi();
}
function syncGuestUi(){const g=village&&village.guest;$('gServe').style.display=g?'':'none';$('gBye').style.display=g?'':'none'}
function byeGuest(){
  const v=village;if(!v||!v.guest)return;
  const g=v.guest;g.ent.dead=true;v.world.ents=v.world.ents.filter(e=>e!==g.ent);
  g.pal.bond+=1+g.served;save();toast(`👋 ودّعت ${g.pal.name}`);v.guest=null;syncGuestUi();
}
const _updateVillage=updateVillage;
updateVillage=function(dt){
  _updateVillage(dt);
  const v=village;if(!v||!v.guest||!v.world.blocks)return;
  const g=v.guest,e=g.ent,w=v.world,h=v.hero;
  if(!w.ents.includes(e))w.ents.push(e);
  stepEnt(w,e,dt);
  const d=Math.hypot(h.x-e.x,h.y-e.y);
  g.flowT-=dt;
  if(d>3.2){
    if(g.flowT<=0||!g.flow){g.flow=flowField(w,[[h.x,h.y]]);g.flowT=.8}
    followFlow(w,e,g.flow,dt);
  }else{e.ang=Math.atan2(h.y-e.y,h.x-e.x);if(Math.random()<dt*.15)floatText(w,e.x,e.y-1,['😊','🙂','👋','☕'][(Math.random()*4)|0],'#fff')}
};
function villageGuestUiInit(){
  const tr=document.querySelector('#village .overlay.tr');if(!tr||$('gServe'))return;
  tr.insertAdjacentHTML('afterbegin','<button class="btn" data-act="pals">👥 خوياك</button><button class="btn gold" id="gServe" data-act="serve" style="display:none">🍵 ضيافة</button><button class="btn" id="gBye" data-act="bye" style="display:none">👋 ودّعه</button>');
}
villageGuestUiInit();

/* ---------- زيارة قرية الخوي ---------- */
function visitPal(id){
  const p=palById(id);if(!p)return;closeModal();
  const T=clamp(hallLv()+(p.seed%3)-1,1,MAXLV),rnd=mulberry(p.seed),arch=archFor(T,rnd),t=genVillage(p.seed,T,arch);
  const bw=buildWorld(t.items,{owner:true,friendly:1,wallLv:t.wallLv||1}),world=bw.world,M=WM.M;
  const hero=makeEnt('hero',WM.W/2,WM.H-1.6,{team:0,type:'hero',spr:heroSprites(S.look,S.heroLv),wp:S.wp,r:.3,spd:4.2,ang:-Math.PI/2});
  world.ents.push(hero);
  for(let i=0;i<(t.civs||4)&&i<8;i++)for(let k=0;k<40;k++){const x=M+1+rnd()*(WM.IW-2),y=M+1+rnd()*(WM.IH-2);if(!cellAt(world,x,y)){world.ents.push(makeEnt('civ',x,y,{team:-1,spr:[villagerSprite(i,0),villagerSprite(i,1)],hp:30,max:30,r:.25,wait:rnd()*2}));break}}
  const pe=makeEnt('civ',WM.W/2,WM.H/2,{team:-1,spr:palSprites(p),hp:1,max:1,r:.3,wait:0});
  for(let k=0;k<60&&cellAt(world,pe.x,pe.y);k++){pe.x=M+1+Math.random()*(WM.IW-2);pe.y=M+1+Math.random()*(WM.IH-2)}
  pe.pal=1;world.ents.push(pe);
  openArena({type:'visit',world,hero,pal:p,palEnt:pe,bw,theme:THEME_SET[p.seed%4],count:0,served:0,intro:`🚪 زيارة ${p.name} — اقترب منه ثم اضغط 🍵 ضيافة`});
}
function updateVisit(dt){
  const a=arena,w=a.world,p=a.hero;
  if(a.bannerT>0){a.bannerT-=dt;if(a.bannerT<=0)$('aBanner').textContent=''}
  input.fire=0;input.alt=0;stepPilot(dt);
  for(const e of w.ents)if(!e.dead)stepEnt(w,e,dt);
  const pe=a.palEnt,d=Math.hypot(p.x-pe.x,p.y-pe.y);
  if(d<3.5){pe.wait=1;pe.ang=Math.atan2(p.y-pe.y,p.x-pe.x);if(!a.greeted){a.greeted=1;floatText(w,pe.x,pe.y-1,'🙋 هلا والله!','#7cf0ff');Sfx.play('coin')}}
  else if(d>5)a.greeted=0;
  stepCivs(w,dt);stepFx(w,dt);
  $('aStat').textContent=`🏠 قرية ${a.pal.name}`;$('aInfo').textContent=`🍽 ${a.served}`;
}

/* ---------- الهجوم المشترك ---------- */
function coopRaid(id){
  const p=palById(id);if(!p)return;closeModal();
  if(!S.tut.done&&S.tut.step<5){toast('أكمل خطوات التعليم أولاً');return}
  if(tab!=='city')showMain('city');
  scout={target:newTarget(),lens:false,coop:p};showScout();
}
function coopSetup(a,pal){
  const ids=TROOP_IDS.filter(t=>TROOPS[t].un<=Math.max(1,blv('barracks'))&&!TROOPS[t].hid),n=5+Math.min(10,Math.floor(hallLv()/2));
  const q=[];for(let i=0;i<n;i++)q.push(ids[(Math.random()*ids.length)|0]);
  a.coop={pal,queue:q,t:0,spawned:0,hero:null};
}
function coopStep(dt){
  const a=arena,c=a.coop,w=a.world;if(!c||a.over)return;
  c.t+=dt;
  if(!c.hero){
    const f=makeFighter('warrior',WM.W/2+2,WM.H-1.6);f.ally=true;f.spr=palSprites(c.pal);f.hp=f.max=f.max*3+200*pw(c.pal.lv);f.dm0=(f.dm0||f.dm||1)*1.4;f.dm=f.dm0;
    w.ents.push(f);c.hero=f;floatText(w,f.x,f.y-1.4,'👥 '+c.pal.name,'#7cf0ff');Sfx.play('place');
  }
  if(c.queue.length&&c.t>1.2*(c.spawned+1)){
    const t=c.queue.shift(),x=clamp(3+Math.random()*(w.w-6),1.3,w.w-1.3),y=w.h-1.4,f=makeFighter(t,x,y);f.ally=true;w.ents.push(f);c.spawned++;spark(w,x,y,'#7cf0ff',4);
  }
}
const _updateRaid=updateRaid;
updateRaid=function(dt){const a=arena;if(a&&a.coop&&a.started&&!a.over)coopStep(dt);_updateRaid(dt)};

/* ---------- مشهد الضيافة ---------- */
const MENU=[
  {id:'tea',n:'شاي',ic:'🍵',kind:'pour',col:'#b5651d',cup:'glass'},
  {id:'coffee',n:'قهوة عربية',ic:'☕',kind:'pour',col:'#4a2c14',cup:'finjan'},
  {id:'juice',n:'عصير',ic:'🧃',kind:'pour',col:'#ff9a1f',cup:'glass'},
  {id:'kabsa',n:'كبسة',ic:'🍛',kind:'plain'},
  {id:'meat',n:'لحم مشوي',ic:'🥩',kind:'cut'},
  {id:'cake',n:'كيك',ic:'🍰',kind:'cut'}
];
let meal=null;
function later(fn,ms){const m=meal,tk=m.tok;setTimeout(()=>{if(meal===m&&m.tok===tk)fn()},ms)}
const mR=(x,_,X,Y,w,h,c)=>{if(c){x.fillStyle=c;x.fillRect(X,Y,w,h)}};
function drawServing(x,m,cx,cy,st){
  x.save();x.translate(cx,cy);
  const it=m.item,e=st.eaten||0;
  mR(x,0,0,0,0,'#000');
  if(it.kind==='pour'){
    if(it.cup==='glass'){
      mR(x,0,-9,-1,18,2,'#fff');mR(x,0,-8,-19,16,19,'#222');mR(x,0,-7,-18,14,17,'#d6eef5');
      const L=Math.max(0,(st.fill||0)*(1-e)*16);mR(x,0,-7,-2-L,14,L,it.col);mR(x,0,-6,-17,1,13,'#fff7');
      if(st.marks){mR(x,0,8,-1-16*.93,3,16*.33,'#3ddc5a');mR(x,0,8,-1-16,3,1,'#ff3d5a')}
    }else{
      mR(x,0,-7,-1,14,2,'#fff');mR(x,0,-5,-11,10,11,'#222');mR(x,0,-4,-10,8,9,'#f5ead0');mR(x,0,5,-8,4,5,'#222');mR(x,0,6,-7,2,3,'#f5ead0');
      const L=Math.max(0,(st.fill||0)*(1-e)*8);mR(x,0,-4,-2-L,8,L,it.col);
      if(st.marks){mR(x,0,7,-1-9*.93,2,9*.33,'#3ddc5a');mR(x,0,7,-1-9,2,1,'#ff3d5a')}
    }
    if(st.spill){mR(x,0,-14,-1,28*Math.min(1,st.spill),2,it.col);mR(x,0,-8,-3,2,3,it.col+'cc')}
  }else{
    mR(x,0,-18,-3,36,3,'#222');mR(x,0,-17,-4,34,3,'#fff');mR(x,0,-15,-2,30,1,'#ccd')
    x.save();x.translate(0,-3);x.scale(1,Math.max(.12,1-e*.88));
    if(it.id==='kabsa'){mR(x,0,-13,-9,26,9,'#222');mR(x,0,-12,-8,24,8,'#e8c26a');mR(x,0,-9,-12,18,5,'#f0d080');mR(x,0,-5,-14,12,6,'#222');mR(x,0,-4,-13,10,5,'#8a4a22');for(let i=0;i<6;i++)mR(x,0,-10+i*4,-6+(i%2)*2,1,1,'#7a3a12')}
    else if(it.id==='meat'){mR(x,0,-15,-9,30,10,'#222');mR(x,0,-14,-8,28,8,'#7a3a14');mR(x,0,-14,-8,28,2,'#9a5224');for(let i=0;i<6;i++)mR(x,0,-11+i*4.5,-7,1.5,6,'#3a1a08');mR(x,0,-8,-6,5,2,'#ffffff22')}
    else{mR(x,0,-15,-15,30,15,'#222');mR(x,0,-14,-14,28,13,'#f3d9a8');mR(x,0,-14,-14,28,4,'#fff0f5');mR(x,0,-14,-8,28,1,'#c9a06a');mR(x,0,-2,-19,5,5,'#222');mR(x,0,-1,-18,3,3,'#d22')}
    x.restore();
    if(it.kind==='cut'&&st.cuts){for(const c of st.cuts){mR(x,0,-15+30*c.at,-14,1,14,'#000');mR(x,0,-15+30*c.at+(c.at>.5?1:-1),-14,1,14,c.ok?'#3ddc5a':'#ff3d5a')}}
    if(it.kind==='cut'&&st.guides&&!(st.cuts&&st.cuts.length>=2)){for(const g of[1/3,2/3]){const gx=-15+30*g;for(let y=-26;y<-14;y+=3)mR(x,0,gx,y,1,1.5,'#fffb')}}
  }
  x.restore();
}
function drawPerson(x,img,cx,fy,flip,bob){
  if(!img)return;const k=4,w=img.width*k,h=img.height*k;
  x.save();x.translate(cx,fy+bob);if(flip)x.scale(-1,1);
  x.fillStyle='#0004';x.fillRect(-w*.35,-2,w*.7,5);
  x.drawImage(img,-w/2,-h,w,h);x.restore();
}
function startMeal(pal,place,online){
  if(meal)return;ensurePals();Sfx.init();
  meal={pal,place,phase:'menu',t:0,zoom:0,item:null,g:{fill:0,eaten:0,marks:0,cuts:[],guides:0,spill:0},m:{fill:1,eaten:0},hold:0,mood:0,net:0,served:0,floats:[],raf:0,last:performance.now(),lockMsg:0,fx:160,fy:100,fT:0};
  meal.online=online||null;$('meal').classList.add('on');if(!online){mealMenu();mealBanner('اختر ما تقدّمه لضيفك')}
  const loop=now=>{if(!meal)return;const dt=Math.min(.05,(now-meal.last)/1000);meal.last=now;mealStep(dt);mealDraw();meal.raf=requestAnimationFrame(loop)};
  meal.raf=requestAnimationFrame(loop);
}
function mealBanner(t,sec=2.4){$('mBanner').textContent=t;if(meal)meal.bt=sec}
function mealGold(n,txt,col){
  const m=meal;S.gold=Math.max(0,S.gold+n);m.net+=n;save();topBar();
  m.floats.push({t:0,text:txt||((n>0?'+':'')+n+' 🪙'),col:col||(n>0?'#ffcc29':'#ff3d5a')});
}
function mealBtns(list){
  const box=$('mActions');box.innerHTML='';
  for(const[label,cls,fn,id]of list){const b=document.createElement('button');b.className='btn '+cls;b.textContent=label;if(id)b.id=id;b.onclick=()=>{Sfx.play('click');fn()};box.appendChild(b)}
}
function mealMenu(){
  const m=meal;m.tok=(m.tok||0)+1;m.phase='menu';m.item=null;m.zoom=0;
  mealBtns([...MENU.map(it=>[`${it.ic} ${it.n}`,'blue',()=>mealPick(it)]),['✔ إنهاء الضيافة','red',mealEnd]]);
}
function mealPick(it){
  const m=meal;m.tok=(m.tok||0)+1;m.item=it;m.g={fill:0,eaten:0,marks:1,cuts:[],guides:it.kind==='cut',spill:0};m.m={fill:1,eaten:0};m.good=true;
  if(it.kind==='pour'){
    m.phase='pour';m.speed=.42+Math.random()*.3;m.pourT=0;
    mealBanner('اضغط مطولاً للصب ✋ وأفلت عند المنطقة الخضراء — لا تعبّي الكوب مرة!',3.2);
    const b=document.createElement('button');
    mealBtns([['🫗 صبّ (اضغط مطولاً)','gold',()=>{},'mHold'],['↩ رجوع','',mealMenu]]);
    const h=$('mHold');h.onpointerdown=e=>{e.preventDefault();m.hold=1;try{h.setPointerCapture(e.pointerId)}catch(_){}};
    h.onpointerup=h.onpointercancel=()=>{m.hold=0;pourRelease()};
  }else if(it.kind==='cut'){
    m.phase='cut';m.mk=0;m.mdir=1;m.mspeed=.6+Math.random()*.55;m.cutAnim=0;m.cutsDone=0;
    mealBanner('قطّع مضبوط عند الخطوط المنقطة! ✂️',3);
    mealBtns([['🔪 قطّع!','red',cutNow],['↩ رجوع','',mealMenu]]);
  }else{
    m.phase='plate';m.g.fill=1;mealBanner('قدّمت '+it.n+' لضيفك',1.6);m.t=0;
    mealBtns([['⏳ ينتظر الضيف…','',()=>{}]]);later(guestEatStart,900);
  }
}
function pourRelease(){
  const m=meal;if(!m||m.phase!=='pour')return;
  if(m.g.fill<.05)return;
  if(m.g.fill<.6){mealBanner('قليل! زِد شوي 👆',1.4);return}
  m.good=true;m.phase='poured';m.zoom=m.zoom;mealBanner('صبّة ممتازة 👌',1.2);Sfx.play('coin');
  mealBtns([['⏳ ينتظر الضيف…','',()=>{}]]);later(guestEatStart,800);
}
function pourOverflow(){
  const m=meal;m.phase='spilled';m.hold=0;m.good=false;m.g.spill=.01;
  mealBanner('عيب! عبّيت الكوب مرة 😖 −2🪙',2.4);mealGold(-2);Sfx.play('error');
  mealBtns([['⏳ …','',()=>{}]]);later(guestEatStart,1600);
}
function cutNow(){
  const m=meal;if(!m||m.phase!=='cut'||m.cutAnim>0)return;
  m.cutAnim=.35;const at=m.mk,target=m.cutsDone===0?1/3:2/3,ok=Math.abs(at-target)<=.075;
  m.pendingCut={at,ok};Sfx.tone(ok?520:200,.08,'square',.06);
}
function cutResolve(){
  const m=meal,c=m.pendingCut;m.pendingCut=null;m.g.cuts.push(c);m.cutsDone++;
  if(m.cutsDone>=2){
    const ok=m.g.cuts.every(c=>c.ok);m.phase='cutdone';m.g.guides=0;
    if(ok){m.good=true;mealBanner('قطع مضبوط! 🔪 +5🪙',2);mealGold(5);Sfx.play('win')}
    else{m.good=false;mealBanner('افا ما تعرف تقطع! 😅 −1🪙',2.4);mealGold(-1);Sfx.play('error')}
    mealBtns([['⏳ …','',()=>{}]]);later(guestEatStart,1500);
  }
}
function guestEatStart(){
  const m=meal;if(m.online&&!m.online.go){MAJ.serve();return}
  m.phase='gEat';m.t=0;m.g.marks=0;m.zoom=0;mealBanner(`${m.pal.name} ${m.item.kind==='pour'?'يشرب':'يأكل'}…`,2.2);
  mealBtns([['🔒 انتظر ضيفك يبدأ','',()=>{mealBanner('عيب! لا تأكل قبل ضيفك 🙊',1.6);Sfx.play('error')}]]);
}
function guestEatDone(){
  const m=meal;if(m.online&&m.online.role==='guest'){m.phase='gwait';m.g.eaten=1;mealGold(1,'+1 🪙');mealBanner('بالعافية! ينتظر المضيف يأكل بعدك…',2.4);mealBtns([['⏳ المضيف يأكل بعدك','',()=>{}]]);MAJ.send({t:'m_ate'});return}
  m.phase='mine';m.g.eaten=1;
  if(m.good!==false)mealGold(1,'+1 🪙 الضيف مبسوط');
  m.mood++;mealBanner('تفضّل، دورك الحين 😋',2);
  mealBtns([[m.item.kind==='pour'?'🥤 اشرب':'🍴 كُل','green',mineEat]]);
}
function mineEat(){const m=meal;if(m.phase!=='mine')return;m.phase='mEat';m.t=0}
function mealEnd(){
  const m=meal;if(!m)return;cancelAnimationFrame(m.raf);
  if(m.online&&!m.online.remote)Net.send({t:'m_end'});
  const p=m.pal;p.bond+=m.served;save();$('meal').classList.remove('on');
  if(arena&&arena.type==='visit')arena.served+=m.served;
  if(village&&village.guest)village.guest.served+=m.served;
  toast(m.served?`🍽 قدّمت ${m.served} · صافي الذهب ${m.net>=0?'+':''}${m.net}`:'انتهت الضيافة');meal=null;if(m.online)setTimeout(()=>Net.close(),400);
}
function mealStep(dt){
  const m=meal;m.t+=dt;if(m.bt>0){m.bt-=dt;if(m.bt<=0)$('mBanner').textContent=''}
  m.floats=m.floats.filter(f=>(f.t+=dt)<1.6);
  const zoomOn=['pour','cut','spilled','poured','cutdone'].includes(m.phase);
  m.zoom+=((zoomOn?1:0)-m.zoom)*Math.min(1,dt*6);
  if(m.phase==='pour'){
    if(m.hold){
      m.g.fill+=dt*m.speed;m.pourT+=dt;
      if(m.pourT>.09){m.pourT=0;Sfx.tone(260+m.g.fill*320,.07,'sine',.05)}
      if(m.g.fill>=1){m.g.fill=1;pourOverflow()}
    }
  }else if(m.phase==='spilled'){m.g.spill=Math.min(1,m.g.spill+dt*1.2)}
  else if(m.phase==='cut'){
    m.mk+=m.mdir*m.mspeed*dt;if(m.mk>1){m.mk=1;m.mdir=-1}if(m.mk<0){m.mk=0;m.mdir=1}
    if(m.cutAnim>0){m.cutAnim-=dt;if(m.cutAnim<=0)cutResolve()}
  }else if(m.phase==='gEat'){
    m.g.eaten=Math.min(1,m.t/2.2);if(Math.random()<dt*5)Sfx.tone(180+Math.random()*60,.05,'square',.03);
    if(m.t>=2.2)guestEatDone();
  }else if(m.phase==='mEat'){
    m.m.eaten=Math.min(1,m.t/1.6);if(Math.random()<dt*5)Sfx.tone(200+Math.random()*60,.05,'square',.03);
    if(m.t>=1.6){m.m.eaten=1;mealGold(1,'+1 🪙');m.served++;Sfx.play('coin');if(m.online){MAJ.send({t:'m_hdone'});MAJ.menu()}else mealMenu();mealBanner('بالعافية! اختر شيئاً آخر أو أنهِ الضيافة',2.4)}
  }
}
function mealDraw(){
  const m=meal,c=$('mcv');if(!c)return;
  const w=c.clientWidth||innerWidth,h=c.clientHeight||innerHeight;if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.setTransform(1,0,0,1,0,0);x.fillStyle='#000';x.fillRect(0,0,w,h);
  const LW=320,LH=200,k=Math.min(w/LW,h/LH),ox=(w-LW*k)/2,oy=(h-LH*k)/2-8;
  const e=m.zoom*m.zoom*(3-2*m.zoom),gx=200,gy=142,z=1+1.9*e,fx=160+(gx-160)*e,fy=100+(gy-14-100)*e;
  x.translate(w/2,h/2-8);x.scale(k*z,k*z);x.translate(-fx,-fy);
  const home=m.place!=='visit';
  // الخلفية
  mR(x,0,0,0,LW,92,home?'#e8d7b0':'#bcd7c4');mR(x,0,0,64,LW,28,home?'#d4c08c':'#a5c4af');
  mR(x,0,-200,-200,720,400,'#0000');
  mR(x,0,0,92,LW,108,home?'#8a2a2a':'#4a6a8a');for(let i=0;i<LW;i+=16)mR(x,0,i,92,1,108,'#0002');
  mR(x,0,0,92,LW,3,'#0005');
  mR(x,0,28,18,40,34,'#222');mR(x,0,30,20,36,30,'#8fd0ff');mR(x,0,47,20,2,30,'#222');mR(x,0,30,34,36,2,'#222');
  mR(x,0,240,26,36,24,'#222');mR(x,0,242,28,32,20,'#c9a227');mR(x,0,246,32,24,12,'#7a5a14');
  // الطاولة
  mR(x,0,70,150,180,26,'#3a2010');mR(x,0,66,140,188,12,'#222');mR(x,0,68,141,184,9,home?'#c9a227':'#9a7a52');mR(x,0,68,141,184,2,'#fff5');
  // الأشخاص
  const bob=Math.sin(m.t*8)*(m.phase==='gEat'?2:0),bob2=Math.sin(m.t*8)*(m.phase==='mEat'?2:0);
  const mineI=heroSprites(S.look,S.heroLv)[0],theirI=palSprites(m.pal)[0],swp=m.online&&m.online.role==='guest';
  drawPerson(x,swp?theirI:mineI,42,176+bob2,false,0);
  drawPerson(x,swp?mineI:theirI,278,176,true,bob);
  mR(x,0,130,158,0,0,'#000');
  // الأطباق
  if(m.item){
    const st=m.g;
    drawServing(x,m,gx,gy,{...st});
    if(m.phase==='cut'||m.phase==='cutdone'){
      const kx=gx-15+30*m.mk,ky=gy-26+(m.cutAnim>0?(1-m.cutAnim/.35)*13:0);
      if(m.phase==='cut'){mR(x,0,kx-1,ky-14,2,14,'#e8e8f0');mR(x,0,kx-1,ky-14,1,14,'#fff');mR(x,0,kx-2,ky-21,4,7,'#5a3a1a');mR(x,0,kx-1,ky,2,1,'#aab')}
    }
    if(m.phase==='pour'||m.phase==='spilled'||m.phase==='poured'){
      const holding=m.hold&&m.phase==='pour',tilt=holding?-.75:-.2;
      x.save();x.translate(gx+16,gy-40);x.rotate(tilt);
      mR(x,0,-9,-8,18,15,'#222');mR(x,0,-8,-7,16,13,'#d9ad2a');mR(x,0,-8,-7,16,3,'#f5d56a');mR(x,0,-13,-6,5,2,'#d9ad2a');mR(x,0,-5,-11,10,3,'#222');mR(x,0,-4,-10,8,2,'#f5d56a');mR(x,0,8,-6,4,10,'#222');
      x.restore();
      if(holding||m.phase==='spilled'&&m.g.spill<.9){
        const top=gy-1-m.g.fill*(m.item.cup==='glass'?16:8);
        mR(x,0,gx-4,gy-34,2,(m.phase==='spilled'?gy:top)-(gy-34),m.item.col);
      }
    }
    // طبق اللاعب
    drawServing(x,m,118,gy,{...m.m,fill:1,eaten:m.m.eaten,marks:0});
    if(m.phase==='gEat'||m.phase==='plate'||m.phase==='poured'||m.phase==='spilled'||m.phase==='cutdone'){x.font='bold 9px Tahoma';x.textAlign='center';mR(x,0,106,114,24,12,'#000a');x.fillStyle='#ff9a9a';x.fillText('🔒',118,124)}
  }
  x.setTransform(1,0,0,1,0,0);
  // نصوص
  x.textAlign='center';
  for(const f of m.floats){x.font='bold 22px Tahoma';x.fillStyle='#000';x.fillText(f.text,w/2+2,h*.3-f.t*40+2);x.fillStyle=f.col;x.fillText(f.text,w/2,h*.3-f.t*40)}
  if(m.phase==='pour'){const b=Math.min(w-40,260),bx=(w-b)/2,by=h-150;x.fillStyle='#000a';x.fillRect(bx,by,b,12);x.fillStyle='#3ddc5a';x.fillRect(bx+b*.6,by,b*.33,12);x.fillStyle='#ff3d5a';x.fillRect(bx+b-3,by,3,12);x.fillStyle='#ffcc29';x.fillRect(bx,by,b*Math.min(1,m.g.fill),12)}
  $('mStat').textContent=`${m.pal.name} · ${m.net>=0?'+':''}${m.net}🪙 · قُدّم ${m.served}`;
}
document.addEventListener('keydown',e=>{
  if(!meal)return;
  if(e.code==='Space'){e.preventDefault();if(meal.phase==='pour'&&!e.repeat)meal.hold=1;if(meal.phase==='cut'&&!e.repeat)cutNow()}
});
document.addEventListener('keyup',e=>{if(meal&&e.code==='Space'&&meal.phase==='pour'){meal.hold=0;pourRelease()}});

/* ---------- أوامر الواجهة ---------- */
const SOCACT={
  pals:showPals,phost:d=>hostPal(d.id),pvisit:d=>visitPal(d.id),pcoop:d=>coopRaid(d.id),
  serve:()=>{const g=village&&village.guest;if(g)startMeal(g.pal,'home')},bye:byeGuest
};
