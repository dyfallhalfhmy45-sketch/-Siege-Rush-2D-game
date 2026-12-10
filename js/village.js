'use strict';
/* القرية الحية: بناء وتطوير بالبنّائين، جمع الموارد، وضع التعديل، سكان يتجولون، وبطل قابل للتحكم */
let village=null;
const VTHEME={floor:'#1f4a35',floor2:'#1c4330',deco:'#3ddc5a55'};
const M_=WM.M;
const itemById=id=>S.items.find(i=>i.id===id);
const nextId=()=>S.items.reduce((m,i)=>Math.max(m,i.id),0)+1;
const maxLvOf=it=>it.t==='hall'?MAXLV:Math.min(MAXLV,capOf(hallLv()));
const canUp=it=>{const d=IT[it.t];return d&&['core','res','army','def','trap'].includes(d.k)&&it.t!=='hut'||d&&d.k==='util'&&false};
function upCostOf(it){
  const d=IT[it.t],l=it.lv,g=upCost(d.c0||50,l),k=d.k;
  return{gold:g,iron:(['def','core','army'].includes(k)&&l>=5)?Math.round(g*.25):0};
}
const upSecs=it=>upTime(IT[it.t].tm||1,it.lv);
const mineReady=it=>{const l=Math.max(1,it.lv);return Math.min(mineCap(l),Math.floor(rateOf(l)*(it.t==='imine'?.6:1)*(NOW()-(it.col||NOW()))/6e4))};
function tileFree(x,y,w,h,ign){
  if(x<0||y<0||x+w>WM.IW||y+h>WM.IH)return false;
  for(const o of S.items){
    if(o===ign)continue;const d=IT[o.t];
    if(x<o.x+d.w&&x+w>o.x&&y<o.y+d.h&&y+h>o.y)return false;
  }
  return true;
}
function itemAt(ix,iy){return S.items.find(o=>{const d=IT[o.t];return ix>=o.x&&ix<o.x+d.w&&iy>=o.y&&iy<o.y+d.h})}
function findSpot(w,h){
  const cx=WM.IW/2|0,cy=WM.IH/2|0;let best=null,bd=1e9;
  for(let y=0;y<=WM.IH-h;y++)for(let x=0;x<=WM.IW-w;x++)if(tileFree(x,y,w,h)){const d=Math.hypot(x-cx,y-cy);if(d<bd){bd=d;best=[x,y]}}
  return best;
}

/* ---------- بناء العالم ---------- */
function rebuildVillage(){
  const v=village;if(!v||v.tour)return;
  const old=v.world?v.world.ents:[];
  v.bw=buildWorld(S.items,{home:true,friendly:0,owner:true,wallLv:wallLvMax()});
  v.world=v.bw.world;
  const w=v.world;
  for(const e of old){
    if(isSolid(w,e.x,e.y,e.r)){let ok=false;for(let k=0;k<60&&!ok;k++){const x=3+Math.random()*30,y=3+Math.random()*24;if(!isSolid(w,x,y,e.r)){e.x=x;e.y=y;ok=true}}if(!ok)continue}
    w.ents.push(e);
  }
  const want=3+Math.min(8,Math.floor(S.items.length/8)),have=w.ents.filter(e=>e.kind==='civ').length;
  for(let i=have;i<want;i++){
    for(let k=0;k<40;k++){const x=3+Math.random()*30,y=3+Math.random()*24;if(!isSolid(w,x,y,.3)){w.ents.push(makeEnt('civ',x,y,{team:-1,spr:[villagerSprite(i,0),villagerSprite(i,1)],hp:30,max:30,r:.25}));break}}
  }
  v.flow=null;
}
function startVillage(){
  village={world:null,bw:null,zoom:1,cx:WM.W/2,cy:WM.H/2,fp:S.fp,edit:false,tool:null,sel:null,drag:null,hero:null,path:null,flow:null,pan:null};
  village.hero=makeEnt('hero',18,17,{team:0,spr:heroSprites(S.look,S.heroLv),wp:S.wp,r:.3,spd:4.2,ang:Math.PI/2});
  village.world={ents:[village.hero]};setTimeout(()=>TR.vSpawn(),0);
  rebuildVillage();
  $('vView').textContent=village.fp?'🗺 من الأعلى':'👁 منظور أول';
  buildPad($('vPad'),village.fp);syncVillageUi();
}
function villageRefresh(){if(village){rebuildVillage();if(village.sel)showInfo(village.sel)}topBar()}
function toggleVillageView(){
  if(!village)return;village.fp=!village.fp;S.fp=village.fp;save();resetInput();
  $('vView').textContent=village.fp?'🗺 من الأعلى':'👁 منظور أول';buildPad($('vPad'),village.fp);
}
function syncVillageUi(){
  const v=village;if(!v)return;
  $('vTools').style.display=v.edit?'flex':'none';
  $('vEdit').textContent=v.edit?'✔ تم':'✏️ تعديل القرية';
  $('vEdit').classList.toggle('sel',v.edit);
  document.querySelectorAll('#vTools [data-t]').forEach(b=>b.classList.toggle('sel',v.tool===b.dataset.t));
}

/* ---------- البناء والتطوير ---------- */
function startUp(it){
  const d=IT[it.t],cur=it.lv;
  if(it.up){toast('قيد التنفيذ');return false}
  if(cur>=maxLvOf(it)){toast(it.t==='hall'?'وصل أقصى مستوى':'ارفع مستوى القصر أولاً');Sfx.play('error');return false}
  if(busy()>=builders()){toast('كل البنّائين مشغولون. ابنِ كوخاً أو انتظر');Sfx.play('error');return false}
  const c=upCostOf(it);if(!spend(c))return false;
  if(d.res)collectItem(it,true);
  it.up={end:NOW()+upSecs(it)*1000,total:upSecs(it)*1000,to:cur+1};
  track('build');Sfx.play('build');save();villageRefresh();return true;
}
function finishBuilds(){
  const now=NOW();let any=false;
  for(const it of S.items)if(it.up&&now>=it.up.end){
    const first=it.lv===0;it.lv=it.up.to;it.up=null;any=true;
    if(IT[it.t].res)it.col=now;
    addXp(8+it.lv*2);toast(`اكتمل ${first?'بناء':'تطوير'} ${IT[it.t].n}`);Sfx.play('win');
    if(typeof tutAdvance==='function')tutAdvance('built:'+it.t);
  }
  if(any){save();villageRefresh()}
  return any;
}
function placeNew(t){
  const d=IT[t];
  if(bcount(t)>=limOf(t,hallLv())){toast('وصلت للحد الأقصى. طوّر القصر لفتح المزيد');Sfx.play('error');return}
  const spot=findSpot(d.w,d.h);if(!spot){toast('لا توجد مساحة فارغة');return}
  let c;
  if(t==='hut')c={gold:HUT_COST[Math.min(4,bcount('hut'))]};
  else c={gold:upCost(d.c0,0)};
  if(!spend(c))return;
  const instant=['hut','wall','trap','deco','obst'].includes(d.k);
  if(!instant&&busy()>=builders()){S.gold+=c.gold||0;toast('كل البنّائين مشغولون');Sfx.play('error');return}
  const it={t,x:spot[0],y:spot[1],lv:instant?1:0,id:nextId()};
  if(!instant){const tot=upTime(d.tm||1,0);it.up={end:NOW()+tot*1000,total:tot*1000,to:1}}
  S.items.push(it);track('build');Sfx.play('build');save();
  if(village){village.edit=true;village.sel=it;rebuildVillage();showInfo(it);syncVillageUi()}
  closeModal();topBar();
}
function removeItem(it){
  const d=IT[it.t];
  if(it.t==='hall'){toast('لا يمكن حذف القصر');return}
  if(it.t==='hut'&&bcount('hut')-1<busy()){toast('بنّاء مشغول بالعمل');return}
  if(d.k==='obst'){const c={gold:d.c0*3};if(!spend(c))return;addXp(12);if(Math.random()<.15){S.gems++;toast('💎 وجدت جوهرة تحت الصخرة!')}}
  else S.gold+=Math.round((d.c0||0)*.5);
  S.items.splice(S.items.indexOf(it),1);Sfx.play('brk');save();
  if(village){village.sel=null;rebuildVillage();closeInfo()}topBar();
}
function collectItem(it,silent){
  const g=mineReady(it);if(g<1){if(!silent){toast('لم يُنتج شيئاً بعد');Sfx.play('error')}return 0}
  if(IT[it.t].res==='iron')S.iron+=g;else S.gold+=g;
  it.col=NOW();if(!silent){Sfx.play('coin');burst(IT[it.t].res==='iron'?'⛏️':'🪙',8);if(village){const b=village.bw.blockOf.get(it);if(b)floatText(village.world,b.x+b.w/2,b.y,'+'+g)}save();topBar();if(typeof tutAdvance==='function')tutAdvance('collect')}
  return g;
}
function collectAll(){let n=0;for(const it of S.items)if(IT[it.t].res)n+=collectItem(it,true);if(n){Sfx.play('coin');burst('🪙',10);save();topBar();toast('جُمع '+n)}else toast('لا شيء للجمع')}
function rushItem(it){
  if(!it.up)return;const g=rushGems((it.up.end-NOW())/1000);
  payWithGems(g,'rush:'+it.t,()=>{if(!it.up)return;it.up.end=0;Sfx.play('gem');burst('💎',8);finishBuilds();topBar();showInfo(it)});
}
function upWalls(){
  const ws=S.items.filter(i=>i.t==='wall');if(!ws.length)return;
  const lv=ws[0].lv,cap=Math.min(MAXLV,capOf(hallLv()));
  if(lv>=cap){toast('ارفع مستوى القصر أولاً');return}
  const c={gold:ws.length*upCost(8,lv)};if(!spend(c))return;
  for(const w of ws)w.lv=lv+1;addXp(5);save();villageRefresh();Sfx.play('build');showInfo(null);
}

/* ---------- لوحة المعلومات ---------- */
function statText(it){
  const d=IT[it.t],l=Math.max(1,it.lv),k=d.k;
  if(d.res)return`ينتج ${(rateOf(l)*(it.t==='imine'?.6:1)).toFixed(1)}/دقيقة · السعة ${mineCap(l)} · الجاهز ${mineReady(it)}`;
  if(k==='def'){const s=DEF[it.t];return`ضرر ${Math.round(s.dmg*pw(l))} · مدى ${s.range} · صحة ${Math.round(d.hp*pw(l))}`}
  if(it.t==='camp')return`سعة الجيش +${campCap(l)}`;
  if(it.t==='barracks')return`أقصى مستوى للجنود ${l} · أنواع مفتوحة ${unlockedTroops().length}`;
  if(it.t==='hall')return`أقصى مستوى للمباني ${Math.min(MAXLV,capOf(l))}`;
  if(it.t==='hut')return`بنّاؤك ${builders()} (مشغول ${busy()})`;
  if(k==='trap')return`قوة ×${pw(l).toFixed(2)}`;
  return d.d;
}
function showInfo(it){
  const v=village,box=$('vInfo');if(!v)return;
  v.sel=it||null;
  if(!it){
    const ws=S.items.filter(i=>i.t==='wall');
    if(v.tool==='wall'&&ws.length){box.innerHTML=`<b>الأسوار: ${ws.length} · مستوى ${ws[0].lv}</b><div class="row"><button class="btn gold" data-act="upwalls">طوّر كل الأسوار 🪙${fmt(ws.length*upCost(8,ws[0].lv))}</button></div>`;box.classList.add('on')}
    else box.classList.remove('on');return;
  }
  const d=IT[it.t],l=it.lv;
  let h=`<b>${d.n}</b> <span class="chip">${l?'مستوى '+l:'قيد البناء'} · ${TIER_NAME[tierOf(Math.max(1,l))]}</span><div class="sub">${statText(it)}</div>`;
  const btn=[];
  if(it.up){
    const rem=Math.max(0,(it.up.end-NOW())/1000);
    h+=`<div class="sub">⏳ ${fmtT(rem)}</div><div class="bar"><i style="width:${100-rem*1000/it.up.total*100}%"></i></div>`;
    btn.push(`<button class="btn blue" data-act="rush" data-id="${it.id}">⚡ تسريع 💎${rushGems(rem)}</button>`);
  }else{
    if(d.res&&mineReady(it)>0)btn.push(`<button class="btn gold" data-act="collect" data-id="${it.id}">جمع ${mineReady(it)}</button>`);
    if(['core','res','army','def','trap'].includes(d.k)&&l>0){
      const c=upCostOf(it),capd=l>=maxLvOf(it);
      btn.push(capd?`<button class="btn" disabled>${it.t==='hall'?'أقصى مستوى':'يحتاج قصراً أعلى'}</button>`:`<button class="btn green" data-act="up" data-id="${it.id}">طوّر ${costHtml(c)} ⏱${fmtT(upSecs(it))}</button>`);
    }
    if(l>0&&!['wall','trap','deco','obst'].includes(d.k))btn.push(`<button class="btn blue" data-act="enter" data-id="${it.id}">🚪 افتح الباب</button>`);
    if(['camp','barracks'].includes(it.t))btn.push(`<button class="btn blue" data-tab="army">🪖 الجيش</button>`);
    if(it.t==='yard')btn.push(`<button class="btn red" data-act="practice">🎓 تدريب</button>`);
    if(it.t==='wall')btn.push(`<button class="btn gold" data-act="upwalls">طوّر كل الأسوار</button>`);
  }
  if(v.edit&&it.t!=='hall')btn.push(`<button class="btn red" data-act="del" data-id="${it.id}">${d.k==='obst'?'أزل 🪙'+d.c0*3:'احذف'}</button>`);
  btn.push(`<button class="btn" data-act="closeInfo">إغلاق</button>`);
  box.innerHTML=h+`<div class="row">${btn.join('')}</div>`;box.classList.add('on');
}
function closeInfo(){if(village)village.sel=null;$('vInfo').classList.remove('on')}
function openBuildMenu(){
  const th=hallLv();
  const rows=Object.keys(IT).filter(t=>!['obst','dummy','hall'].includes(IT[t].k)&&IT[t].k!=='dummy').map(t=>{
    const d=IT[t],lim=limOf(t,th),have=bcount(t),cost=t==='hut'?HUT_COST[Math.min(4,have)]:upCost(d.c0,0);
    const lock=th<(d.un||1);
    return`<button class="btn build-row" data-act="place" data-t="${t}" ${lock||have>=lim?'disabled':''}><canvas width="40" height="40" data-bs="${t}"></canvas><span><b>${d.n}</b><br><small>${lock?'يفتح بقصر '+d.un:have+'/'+lim+' · 🪙'+fmt(cost)}</small></span></button>`;
  });
  modal(`<h2>🔨 ابنِ في قريتك</h2><div class="build-grid">${rows.join('')}</div>`,[['إغلاق','',closeModal]]);
  document.querySelectorAll('canvas[data-bs]').forEach(c=>{
    const t=c.dataset.bs,d=IT[t],x=c.getContext('2d');x.imageSmoothingEnabled=false;
    try{const s=(d.k==='trap')?trapSprite(t):bldSprite(t,1);const k=Math.min(40/s.width,40/s.height,2);x.drawImage(s,(40-s.width*k)/2,(40-s.height*k)/2,s.width*k,s.height*k)}catch(e){}
  });
}

/* ---------- الحلقة ---------- */
function tickCity(){
  if(!S)return;
  finishBuilds();finishLab();
  $('vShield').textContent=shieldText()+` · 🔨 ${builders()-busy()}/${builders()}`;
  if(village&&village.sel&&village.sel.up)showInfo(village.sel);
  if(S.lab&&$('labRem')){const L=S.lab,rem=(L.end-NOW())/1000;$('labRem').textContent='⏳ '+fmtT(rem);$('labBar').style.width=Math.min(100,100-rem*1000/L.total*100)+'%'}
  topBar();
}
function updateVillage(dt){
  const v=village;if(!v||!v.world.blocks)return;
  const w=v.world,h=v.hero;
  const moved=drivePlayer(w,h,v.fp,dt);
  if(moved)v.flow=null;
  if(v.flow&&!moved){
    const t=v.path;
    if(Math.hypot(t.x-h.x,t.y-h.y)<.4)v.flow=null;else followFlow(w,h,v.flow,dt);
  }
  stepEnt(w,h,dt);stepCivs(w,dt);stepFx(w,dt);TR.vUpdate(dt);
  for(const e of w.ents)if(e.kind==='civ')e.bob+=dt*.5;
}
function villageCam(c){
  const v=v_(),w=v.world,ww=w.w*TS,wh=w.h*TS,full=Math.min(c.width/ww,c.height/wh),s=full*v.zoom,vw=c.width/s,vh=c.height/s;
  return{s,x:vw>=ww?(ww-vw)/2:clamp(v.cx*TS-vw/2,0,ww-vw),y:vh>=wh?(wh-vh)/2:clamp(v.cy*TS-vh/2,0,wh-vh)};
}
const v_=()=>village;
function drawVillage(){
  const v=village;if(!v||!v.world.blocks)return;
  const c=$('vcv');fitCanvas(c,v.fp,true);const x=c.getContext('2d');
  if(v.fp){drawFP(x,v.world,v.hero,c.width,c.height,VTHEME);return}
  v.cam=villageCam(c);
  drawTop(x,v.world,v.cam,c.width,c.height,VTHEME,{owner:true,grid:v.edit});
  const now=NOW();
  x.textAlign='center';x.font='bold 9px Handjet,Tahoma';
  if(v.edit){x.strokeStyle='#ffcc2999';x.lineWidth=1;x.strokeRect(M_*TS,M_*TS,WM.IW*TS,WM.IH*TS)}
  for(const it of S.items){
    const d=IT[it.t],b=v.bw.blockOf.get(it);if(!b)continue;
    const cx=(b.x+b.w/2)*TS,top=b.y*TS-4;
    if(it.up){x.fillStyle='#000c';x.fillRect(cx-14,top-8,28,9);x.fillStyle='#ffcc29';x.fillText('🔨'+fmtT((it.up.end-now)/1000),cx,top)}
    else if(d.res&&mineReady(it)>=Math.max(5,mineCap(Math.max(1,it.lv))*.15)){x.fillText(it.t==='imine'?'⛏️':'🪙',cx,top+2+Math.sin(now/200)*2)}
    if(v.sel===it){x.strokeStyle='#fff';x.lineWidth=1.5;x.strokeRect(b.x*TS-1,b.y*TS-1,b.w*TS+2,b.h*TS+2)}
  }
  for(const t of v.world.traps)if(v.sel&&v.sel.item!==undefined){}
  if(v.sel&&IT[v.sel.t].k==='trap'){x.strokeStyle='#fff';x.strokeRect((v.sel.x+M_)*TS,(v.sel.y+M_)*TS,TS,TS)}
  if(v.drag&&v.drag.moved){
    const d=IT[v.drag.it.t],ok=tileFree(v.drag.x,v.drag.y,d.w,d.h,v.drag.it);
    x.fillStyle=ok?'#3ddc5a66':'#ff3d5a66';x.fillRect((v.drag.x+M_)*TS,(v.drag.y+M_)*TS,d.w*TS,d.h*TS);
  }
  x.setTransform(1,0,0,1,0,0);
}
const hitTile=(e)=>{const c=$('vcv'),t=toTile(c,e,village.cam);return{x:t.x,y:t.y,ix:Math.floor(t.x)-M_,iy:Math.floor(t.y)-M_}};
function paintWall(ix,iy){
  if(ix<0||iy<0||ix>=WM.IW||iy>=WM.IH||!tileFree(ix,iy,1,1))return;
  if(bcount('wall')>=limOf('wall',hallLv())){if(!village.wallMsg){toast('وصلت لحد الأسوار');village.wallMsg=1}return}
  if(!spend({gold:8},true)){if(!village.wallMsg){toast('الذهب لا يكفي');village.wallMsg=1}return}
  const lv=blv('wall')||1;S.items.push({t:'wall',x:ix,y:iy,lv,id:nextId()});village.dirty=true;Sfx.play('place');
}
function villagePointer(){
  const c=$('vcv');
  c.addEventListener('pointerdown',e=>{
    const v=village;if(!v)return;Sfx.init();try{c.setPointerCapture(e.pointerId)}catch(err){}
    if(v.fp){input.drag={id:e.pointerId,x:e.clientX,moved:0};return}
    const t=hitTile(e);v.wallMsg=0;
    v.pan={id:e.pointerId,sx:e.clientX,sy:e.clientY,cx:v.cx,cy:v.cy,moved:0};
    if(v.edit){
      if(v.tool==='wall'){v.painting=true;paintWall(t.ix,t.iy);v.pan=null;return}
      const it=itemAt(t.ix,t.iy);
      if(v.tool==='erase'){v.pan=null;if(it&&it.t!=='hall'){removeItem(it)}return}
      if(it&&it.t!=='hall'||it&&it.t==='hall'){v.drag={it,ox:t.ix-it.x,oy:t.iy-it.y,x:it.x,y:it.y,moved:0,id:e.pointerId};v.pan=null;v.sel=it;showInfo(it)}
    }
  });
  c.addEventListener('pointermove',e=>{
    const v=village;if(!v)return;
    if(v.fp){const d=input.drag;if(d&&d.id===e.pointerId){v.hero.ang+=(e.clientX-d.x)*.008;d.moved+=Math.abs(e.clientX-d.x);d.x=e.clientX}return}
    if(v.painting){const t=hitTile(e);paintWall(t.ix,t.iy);return}
    if(v.drag&&v.drag.id===e.pointerId){const t=hitTile(e);v.drag.x=clamp(t.ix-v.drag.ox,0,WM.IW-IT[v.drag.it.t].w);v.drag.y=clamp(t.iy-v.drag.oy,0,WM.IH-IT[v.drag.it.t].h);v.drag.moved=1;return}
    const p=v.pan;if(p&&p.id===e.pointerId){
      const dx=e.clientX-p.sx,dy=e.clientY-p.sy;p.moved=Math.max(p.moved,Math.hypot(dx,dy));
      if(p.moved>8&&v.cam){const k=c.clientWidth/c.width/v.cam.s;v.cx=p.cx-dx*k/TS;v.cy=p.cy-dy*k/TS}
    }
  });
  const end=e=>{
    const v=village;if(!v)return;
    if(v.fp){const d=input.drag;if(!d||d.id!==e.pointerId)return;input.drag=null;if(d.moved<8)fpInteract();return}
    if(v.painting){v.painting=false;if(v.dirty){v.dirty=false;save();rebuildVillage();showInfo(null);topBar()}return}
    if(v.drag&&v.drag.id===e.pointerId){
      const d=v.drag,it=d.it;v.drag=null;
      if(d.moved){
        const dd=IT[it.t];
        if(tileFree(d.x,d.y,dd.w,dd.h,it)){it.x=d.x;it.y=d.y;Sfx.play('place');save();rebuildVillage()}
        else{Sfx.play('error');toast('المكان غير صالح')}
      }
      return;
    }
    const p=v.pan;if(!p||p.id!==e.pointerId)return;v.pan=null;
    if(p.moved>8)return;
    if(v.tour){const t=hitTile(e);if(!cellAt(v.world,t.x,t.y)){v.path={x:t.x,y:t.y};v.flow=flowField(v.world,[[t.x,t.y]])}return}
    const t=hitTile(e),it=itemAt(t.ix,t.iy);
    if(it){
      Sfx.play('click');
      if(IT[it.t].res&&!it.up&&mineReady(it)>0&&!v.edit){collectItem(it);showInfo(it);return}
      showInfo(it);return;
    }
    closeInfo();
    if(!cellAt(v.world,t.x,t.y)&&!v.edit){v.path={x:t.x,y:t.y};v.flow=flowField(v.world,[[t.x,t.y]])}
  };
  c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end);
  c.addEventListener('wheel',e=>{const v=village;if(!v||v.fp)return;e.preventDefault();v.zoom=clamp(v.zoom*(e.deltaY<0?1.15:.87),1,4)},{passive:false});
}
function fpInteract(){
  const v=village;if(!v||v.tour)return;
  for(let d=.4;d<3;d+=.2){
    const b=blockAt(v.world,v.hero.x+Math.cos(v.hero.ang)*d,v.hero.y+Math.sin(v.hero.ang)*d);
    if(b&&b.item){Sfx.play('click');if(IT[b.item.t].res&&mineReady(b.item)>0)collectItem(b.item);showInfo(b.item);return}
  }
}
function zoomVillage(k){if(village)village.zoom=clamp(village.zoom*k,1,4)}

const VACT={
  up:d=>{const it=itemById(+d.id);if(it)startUp(it)},
  rush:d=>{const it=itemById(+d.id);if(it)rushItem(it)},
  collect:d=>{const it=itemById(+d.id);if(it){collectItem(it);showInfo(it)}},
  del:d=>{const it=itemById(+d.id);if(!it)return;const t=IT[it.t];if(!t||t.k==='obst'||it.t==='hall'){removeItem(it);return}modal(`<h2>حذف ${esc(t.n)}؟</h2><p class="sub">تسترجع نصف التكلفة فقط.</p>`,[['احذف','red',()=>{closeModal();const x=itemById(+d.id);if(x)removeItem(x)}],['إلغاء','',closeModal]])},
  closeInfo,upwalls:upWalls,collectAll,
  edit:()=>{const v=village;v.edit=!v.edit;v.tool=null;closeInfo();syncVillageUi()},
  tool:d=>{village.tool=village.tool===d.t?null:d.t;syncVillageUi();showInfo(null)},
  build:openBuildMenu,place:d=>placeNew(d.t),
  zin:()=>zoomVillage(1.3),zout:()=>zoomVillage(.77),
  practice:()=>{startPractice()}
};
