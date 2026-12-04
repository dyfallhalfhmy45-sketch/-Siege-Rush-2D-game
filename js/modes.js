'use strict';
/* أطوار الساحة: القرية الحية، حصار البوابة، الغارة، اقتحام القلعة */
let arena=null;
const THEMES={village:{floor:'#1f4a35',floor2:'#1c4330',deco:'#3ddc5a55'},siege:{floor:'#2b2440',floor2:'#272039',deco:'#ff3d5a44'},raid:{floor:'#40301f',floor2:'#3a2b1c',deco:'#ffcc2944'},breach:{floor:'#23212f',floor2:'#1e1c29',deco:'#8d93a855'}};

/* ---------- مساعدات مشتركة ---------- */
function fitCanvas(c,fp,overview){
  const w=c.clientWidth||innerWidth,h=c.clientHeight||innerHeight;
  const px=fp?Math.max(2,w/320):overview&&w<600?1:2; // معامل تكبير البكسل
  const cw=Math.max(80,Math.round(w/px)),ch=Math.max(80,Math.round(h/px));
  if(c.width!==cw||c.height!==ch){c.width=cw;c.height=ch}
}
function buildPad(el,fp){
  el.innerHTML='';
  const layout=fp?[['left','↺',1,1],['up','▲',2,1],['right','↻',3,1],['down','▼',2,2]]:[['up','▲',2,1],['left','◀',1,2],['down','▼',2,2],['right','▶',3,2]];
  for(const[key,label,col,row]of layout){
    const b=document.createElement('button');b.className='btn';b.textContent=label;b.style.gridColumn=col;b.style.gridRow=row;b.setAttribute('aria-label',key);
    holdKey(b,key);el.appendChild(b);
  }
}
function holdKey(el,key){
  el.addEventListener('pointerdown',e=>{e.preventDefault();Sfx.init();try{el.setPointerCapture(e.pointerId)}catch(err){}input[key]=1});
  for(const ev of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,()=>{input[key]=0});
  el.addEventListener('contextmenu',e=>e.preventDefault());
}
function resetInput(){Object.assign(input,{up:0,down:0,left:0,right:0,fire:0,alt:0,aim:null,drag:null});keys={}}
function toTile(c,e,cam){
  const r=c.getBoundingClientRect(),px=(e.clientX-r.left)*c.width/r.width,py=(e.clientY-r.top)*c.height/r.height;
  return{x:(px/cam.s+cam.x)/TS,y:(py/cam.s+cam.y)/TS};
}

/* =============== القرية الحية =============== */
function openArena(a){
  closeModal();Sfx.init();stopAll();resetInput();
  arena={count:1.5,over:false,bannerT:0,fp:S.fp,...a};
  $('scrMain').classList.remove('on');$('arena').classList.add('on');
  const act=$('aActions');act.innerHTML='';$('aCards').innerHTML='';
  const add=(id,html,cls)=>{const b=document.createElement('button');b.className='btn '+cls;b.id=id;b.innerHTML=html;act.appendChild(b);return b};
  const T=arena.type;
  if(T==='duel'){$('aPad').style.display='none'}
  else if(T==='raid'){
    add('aView','🔍','blue').onclick=()=>{arena.overview=!arena.overview;Sfx.play('click')};
    add('aWeap','','gold').onclick=cycleWeapon;
    holdKey(add('aAlt','','blue'),'alt');
    holdKey(add('aFire','⚔️','red fire'),'fire');
    buildPad($('aPad'),false);$('aPad').style.display='';
    renderCards();refreshRaidButtons();
  }else if(['range','survive','corridor','boss','heist'].includes(T)){
    holdKey(add('aFire','💥','red fire'),'fire');
    if(T==='survive'||T==='boss'||T==='heist'||T==='corridor')holdKey(add('aAlt','✨','blue'),'alt');
    buildPad($('aPad'),false);$('aPad').style.display='';
  }else if(T==='visit'){
    add('aView','👁','blue').onclick=toggleArenaView;
    add('aServe','🍵 ضيافة','gold').onclick=()=>startMeal(arena.pal,'visit');
    buildPad($('aPad'),arena.fp);$('aPad').style.display='';
  }else{
    add('aView','👁','blue').onclick=toggleArenaView;
    if(T==='siege')add('aHire','👷 8🪙','gold').onclick=hireRepairer;
    holdKey(add('aFire','💥','red fire'),'fire');
    buildPad($('aPad'),arena.fp);$('aPad').style.display='';
  }
  aBanner(arena.intro||'',3);
}
function aBanner(text,sec=2){$('aBanner').textContent=text;if(arena)arena.bannerT=sec}
function stopArena(){arena=null;$('arena').classList.remove('on');resetInput()}
function leaveArena(){stopArena();closeModal();Net.close();showMain('city')}
function toggleArenaView(){
  if(!arena||!['siege','breach','visit'].includes(arena.type))return;
  arena.fp=!arena.fp;S.fp=arena.fp;save();resetInput();buildPad($('aPad'),arena.fp);Sfx.play('click');
}
function finishArena(win,title,detail,again){
  const a=arena;if(!a||a.over)return;a.over=true;resetInput();
  Sfx.play(win?'win':'lose');if(win)burst('🎉',18);
  setTimeout(()=>{
    if(arena!==a)return;
    const buttons=[['العودة للقرية','green',leaveArena]];
    if(again)buttons.push(['مرة أخرى','blue',again]);
    modal(`<h2>${title}</h2><div style="width:100%;line-height:1.7">${detail}</div>`,buttons);
  },700);
}
function tickArenaCommon(dt){
  const a=arena;
  if(a.bannerT>0){a.bannerT-=dt;if(a.bannerT<=0)$('aBanner').textContent=''}
  if(a.count>0){a.count-=dt;return false}
  return true;
}
/* حركة اللاعب وإطلاقه، مشتركة بين الحصار والغارة والاقتحام */
function stepHero(dt){
  const a=arena,w=a.world,p=a.hero;
  if(p.dead)return;
  drivePlayer(w,p,a.fp,dt);
  p.cool=Math.max(0,p.cool-dt);
  if((keys.Space||input.fire)&&p.cool<=0){
    const ang=aimAssist(w,p,a.fp);if(!a.fp)p.ang=ang;
    shoot(w,p,ang);p.cool=p.rate;w.shake=Math.max(w.shake,1.5);Sfx.play('pew');
  }
}
function stepTurrets(dt){
  const a=arena,w=a.world;
  for(const b of w.blocks){
    if(b.dead||(b.type!=='turret'&&b.type!=='tower'))continue;
    b.cool-=dt;
    const c={x:b.x+b.w/2,y:b.y+b.h/2,team:b.friendly};
    let target=null,bd=b.range||7;
    for(const e of w.ents){if(e.dead||e.team<0||e.team===b.friendly)continue;const d=Math.hypot(e.x-c.x,e.y-c.y);if(d<bd){bd=d;target=e}}
    if(!target)continue;
    b.aim=Math.atan2(target.y-c.y,target.x-c.x);
    if(b.cool<=0){b.cool=b.rate||1;shoot(w,c,b.aim,{dmg:b.dmg||14,over:true,spd:11,life:(b.range||7)/11+.1});Sfx.play('shoot')}
  }
}
function drawArena(){
  const a=arena;
  if(a.type==='duel'){drawDuel();return}
  if(a.type==='raid'){drawRaid();return}
  const c=$('acv');fitCanvas(c,a.fp);const x=c.getContext('2d');
  if(a.fp)drawFP(x,a.world,a.hero,c.width,c.height,a.theme||THEMES[a.type]);
  else{a.cam=topCamera(a.world,c.width,c.height,a.hero);drawTop(x,a.world,a.cam,c.width,c.height,a.theme||THEMES[a.type])}
  x.setTransform(1,0,0,1,0,0);
  if(a.dark&&!a.fp){const hx=(a.hero.x*TS-a.cam.x)*a.cam.s,hy=(a.hero.y*TS-a.cam.y)*a.cam.s,r=Math.max(70,c.height*.22),g=x.createRadialGradient(hx,hy,r*.4,hx,hy,r*1.6);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.93)');x.fillStyle=g;x.fillRect(0,0,c.width,c.height)}
  const hp=Math.max(0,a.hero.hp/a.hero.max),bw=Math.min(140,c.width*.4),hy=Math.round(c.height*.12);
  x.fillStyle='#000';x.fillRect(c.width/2-bw/2-2,hy-2,bw+4,10);x.fillStyle=hp>.35?'#3ddc5a':'#ff3d5a';x.fillRect(c.width/2-bw/2,hy,bw*hp,6);
}
function arenaPointer(){
  const c=$('acv');
  c.addEventListener('pointerdown',e=>{
    if(!arena)return;Sfx.init();try{c.setPointerCapture(e.pointerId)}catch(err){}
    if(arena.type==='duel'){duelDown(e);return}
    if(arena.fp){input.drag={id:e.pointerId,x:e.clientX,moved:0};if(e.pointerType==='mouse')input.fire=1;return}
    if(arena.type==='raid'){const t=toTile(c,e,arena.cam);if(deployAt(t)){arena.depDrag=e.pointerId;arena.depT=.12;return}}
    input.drag={id:e.pointerId};input.aim=toTile(c,e,arena.cam);input.fire=1;
  });
  c.addEventListener('pointermove',e=>{
    if(!arena)return;
    if(arena.type==='duel'){duelMove(e);return}
    if(arena.depDrag===e.pointerId){if(arena.depT<=0){arena.depT=.12;deployAt(toTile(c,e,arena.cam))}return}
    const d=input.drag;if(!d||d.id!==e.pointerId)return;
    if(arena.fp){arena.hero.ang+=(e.clientX-d.x)*.008;d.x=e.clientX}else input.aim=toTile(c,e,arena.cam);
  });
  const end=e=>{
    if(!arena)return;
    if(arena.type==='duel'){duelUp(e);return}
    if(arena.depDrag===e.pointerId)arena.depDrag=null;
    if(input.drag&&input.drag.id===e.pointerId){input.drag=null;input.aim=null;input.fire=0}
  };
  c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end);
}

/* =============== حصار البوابة =============== */
function startSiege(){
  const world=makeWorld(21,17),L=LV();
  const core=addBlock(world,'core',9,13,3,3,500,{friendly:0});
  const gates=[];
  for(let x=1;x<20;x++){
    if(x===4||x===10||x===16)gates.push(addBlock(world,'gate',x,9,1,1,140+L.wall*60,{friendly:0}));
    else world.grid[9*world.w+x]=1;
  }
  const spots=[[7,10],[13,10],[2,10]];
  for(let i=0;i<Math.ceil(L.tower/2);i++)addBlock(world,'turret',spots[i][0],spots[i][1],1,1,Infinity,{friendly:0,range:6+L.tower*.4,rate:.9,dmg:12+L.tower*2});
  const hero=makeEnt('hero',10.5,11.5,{hp:160,max:160,spd:4.4,rate:.16,dmg:22,ang:-Math.PI/2});
  world.ents.push(hero);
  openArena({type:'siege',world,hero,core,gates,wave:0,queue:0,spawnT:0,restT:2,kills:0,flow:null,flowT:0,heroFlow:null,workers:[],intro:'دافع عن القصر! الطلقات تمر من بواباتك'});
}
function hireRepairer(){
  const a=arena;if(!a||a.over||a.type!=='siege')return;
  const max=1+Math.floor(LV().barracks/2);
  if(a.workers.length>=max){toast(`الحد ${max} عمال. رقِّ الثكنة للمزيد`);return}
  if(S.gold<8){toast('الذهب لا يكفي');Sfx.play('error');return}
  S.gold-=8;save();
  const w=makeEnt('worker',8+a.workers.length,12.5,{team:-1,spd:3,job:null,t:0});
  a.workers.push(w);a.world.ents.push(w);Sfx.play('coin');aBanner('👷 العامل يصلح البوابات',1.5);
}
function stepRepairers(dt){
  const a=arena,w=a.world;
  for(const e of a.workers){
    const target=a.gates.filter(g=>!g.dead&&g.hp<g.max).sort((p,q)=>p.hp/p.max-q.hp/q.max)[0];
    if(!target){e.job=null;continue}
    if(e.job!==target){e.job=target;e.flow=flowField(w,[[target.x,target.y+1]])}
    if(Math.hypot(target.x+.5-e.x,target.y+1.5-e.y)>.5)followFlow(w,e,e.flow,dt);
    else{
      target.hp=Math.min(target.max,target.hp+(16+LV().barracks*5)*dt);
      e.t-=dt;if(e.t<=0){e.t=.35;spark(w,target.x+.5,target.y+1,'#ffcc29',4);Sfx.play('build')}
    }
  }
}
function updateSiege(dt){
  const a=arena,w=a.world,p=a.hero;
  if(!tickArenaCommon(dt)){stepFx(w,dt);return}
  if(!a.over){
    stepHero(dt);stepTurrets(dt);stepRepairers(dt);
    const alive=w.ents.filter(e=>e.team===1&&!e.dead).length;
    if(!a.queue&&!alive){
      if(a.wave>=5){
        const bonus=Math.round(a.core.hp/100);
        finishArena(true,'🏆 صمدت القلعة!',award(true,14,28,bonus),startSiege);
      }else{
        a.restT-=dt;
        if(a.restT<=0){a.wave++;a.queue=4+a.wave*3;if(a.wave>1){p.hp=Math.min(p.max,p.hp+50);floatText(w,p.x,p.y-1,'+50 ❤️','#3ddc5a')}a.restT=3;aBanner(`الموجة ${a.wave} من 5`,2);Sfx.play('horn')}
      }
    }
    a.spawnT-=dt;
    if(a.queue&&a.spawnT<=0){
      a.spawnT=Math.max(.22,.9-a.wave*.13);a.queue--;
      const brute=a.wave>=3&&a.queue%5===0,x=[2.5,4.5,10.5,16.5,18.5][rand32()%5];
      w.ents.push(makeEnt(brute?'brute':'orc',x,1.5,{team:1,hp:brute?260:45+a.wave*14,max:brute?260:45+a.wave*14,spd:brute?1.2:1.7+a.wave*.18,dmg:brute?32:12,r:brute?.4:.3,archer:a.wave>=2&&a.queue%4===1}));
    }
    // خريطة الطريق تتحدث دورياً لأن البوابات قد تُدمَّر
    a.flowT-=dt;
    if(a.flowT<=0){
      a.flowT=.5;const goals=[];
      for(let x=a.core.x;x<a.core.x+a.core.w;x++)goals.push([x,a.core.y-1]);
      a.flow=flowField(w,goals,6);
    }
    for(const e of w.ents){
      if(e.team!==1||e.dead)continue;
      e.cool-=dt;
      const dp=Math.hypot(p.x-e.x,p.y-e.y);
      // الرماة يقذفون فوق الأسوار فلا يبقى الاختباء آمناً
      if(e.archer&&dp<8&&dp>1&&e.y>2){e.shotT=(e.shotT??1)-dt;if(e.shotT<=0){e.shotT=2.2;shoot(w,e,Math.atan2(p.y-e.y,p.x-e.x),{dmg:6+a.wave,spd:6,life:1.5,over:true})}}
      if(dp<.8&&!p.dead){if(e.cool<=0){e.cool=.8;hurt(w,p,e.dmg)}continue}
      let block=null;
      if(e.y>=a.core.y-1.2&&e.x>a.core.x-1&&e.x<a.core.x+a.core.w+1)block=a.core;
      else if(dp<3&&sees(w,e,p)){const g=Math.atan2(p.y-e.y,p.x-e.x);e.ang=g;moveEnt(w,e,Math.cos(g)*e.spd*dt,Math.sin(g)*e.spd*dt)}
      else if(e.y>=a.core.y-1.2){const g=Math.atan2(a.core.y+1-e.y,a.core.x+1.5-e.x);if(!moveEnt(w,e,Math.cos(g)*e.spd*dt,Math.sin(g)*e.spd*dt))block=a.core}
      else block=followFlow(w,e,a.flow,dt);
      if(block&&e.cool<=0){e.cool=.8;hitBlock(w,block,e.dmg);Sfx.play('build');w.shake=Math.max(w.shake,2)}
    }
    if(p.dead)finishArena(false,'💀 سقطت',award(false,3,-8),startSiege);
    else if(a.core.dead)finishArena(false,'🔥 سقط القصر',award(false,3,-8),startSiege);
  }
  stepShots(w,dt);stepFx(w,dt);
  w.ents=w.ents.filter(e=>!e.dead||e===p);
  $('aStat').textContent=`🌊 ${a.wave}/5 · 🏰 ${Math.ceil(a.core.hp/a.core.max*100)}%`;
  $('aInfo').textContent=`❤️ ${Math.max(0,Math.ceil(p.hp))} · 🪙 ${S.gold}`;
}

/* =============== الغارة على قرية =============== */
function startBreach(){
  const W=17,H=13,world=makeWorld(W,H),rnd=mulberry(rand32());
  world.grid.fill(1);
  // متاهة بالحفر العشوائي، ثم فتحات إضافية لصنع حلقات
  const stack=[[1,1]];world.grid[W+1]=0;
  while(stack.length){
    const[x,y]=stack[stack.length-1];
    const next=[[2,0],[-2,0],[0,2],[0,-2]].filter(([dx,dy])=>x+dx>0&&y+dy>0&&x+dx<W-1&&y+dy<H-1&&world.grid[(y+dy)*W+x+dx]);
    if(!next.length){stack.pop();continue}
    const[dx,dy]=next[rnd()*next.length|0];
    world.grid[(y+dy/2)*W+x+dx/2]=0;world.grid[(y+dy)*W+x+dx]=0;stack.push([x+dx,y+dy]);
  }
  for(let i=0;i<22;i++){const x=1+(rnd()*(W-2)|0),y=1+(rnd()*(H-2)|0);world.grid[y*W+x]=0}
  const hero=makeEnt('hero',1.5,1.5,{hp:200,max:200,spd:3.2,rate:.22,dmg:30,range:10});
  hero.ang=world.grid[W+2]?Math.PI/2:0;
  world.ents.push(hero);
  const free=[];
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++)if(!world.grid[y*W+x]&&x+y>8)free.push([x+.5,y+.5]);
  const take=()=>free.splice(rnd()*free.length|0,1)[0];
  for(let i=0;i<3;i++){const[x,y]=take();world.ents.push(makeEnt('chest',x,y,{team:-1}))}
  for(let i=0;i<7;i++){const[x,y]=take();world.ents.push(makeEnt('guard',x,y,{team:1,hp:60,max:60,spd:1.5,dmg:10}))}
  openArena({type:'breach',world,hero,chests:0,time:120,flowT:0,flow:null,fp:true,intro:'اجمع 3 صناديق ثم ارجع إلى العلم الأخضر'});
  buildPad($('aPad'),true);
  world.ents.push(makeEnt('flag',1.5,1.5,{team:-1}));
}
function updateBreach(dt){
  const a=arena,w=a.world,p=a.hero;
  if(!tickArenaCommon(dt)){stepFx(w,dt);return}
  if(!a.over){
    a.time-=dt;stepHero(dt);
    a.flowT-=dt;
    if(a.flowT<=0){a.flowT=.4;a.flow=flowField(w,[[p.x,p.y]])}
    for(const e of w.ents){
      if(e.dead)continue;
      const d=Math.hypot(p.x-e.x,p.y-e.y);
      if(e.kind==='chest'&&d<.7){e.dead=true;a.chests++;Sfx.play('coin');burst('🪙',8);aBanner(a.chests<3?`صندوق ${a.chests}/3`:'ارجع إلى العلم الأخضر!',2)}
      if(e.team!==1)continue;
      e.cool-=dt;
      if(d<.75){if(e.cool<=0){e.cool=.9;hurt(w,p,e.dmg)}}
      else if(d<6.5)followFlow(w,e,a.flow,dt);
      if(d>=.75&&d<7&&e.cool<=0&&sees(w,e,p)){e.cool=2;shoot(w,e,Math.atan2(p.y-e.y,p.x-e.x),{dmg:8,spd:6,life:1.4})}
    }
    if(a.chests>=3&&Math.hypot(p.x-1.5,p.y-1.5)<.8)finishArena(true,'🏆 هربت بالغنيمة!',award(true,12,25,Math.floor(a.time/15)),startBreach);
    else if(p.dead)finishArena(false,'💀 أمسك بك الحراس',award(false,2+a.chests,-8),startBreach);
    else if(a.time<=0)finishArena(false,'⏱ انتهى الوقت',award(false,2+a.chests,-8),startBreach);
  }
  stepShots(w,dt);stepFx(w,dt);
  w.ents=w.ents.filter(e=>!e.dead||e===p);
  $('aStat').textContent=`⏱ ${Math.max(0,Math.ceil(a.time))} · 🧰 ${a.chests}/3`;
  $('aInfo').textContent=`❤️ ${Math.max(0,Math.ceil(p.hp))}`;
}
