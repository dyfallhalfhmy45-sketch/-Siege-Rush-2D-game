'use strict';
/* أطوار جديدة: ساحة البقاء، تحدي الرماية، ممر الأفخاخ */
Object.assign(THEMES,{survive:{floor:'#3a2418',floor2:'#34201a',deco:'#ff3d5a33'},range:{floor:'#2a4a2e',floor2:'#264428',deco:'#ffffff22'},corridor:{floor:'#2a2a38',floor2:'#25252f',deco:'#8d93a833'}});
const NOSELF=()=>{};
function mkHero(x,y){const h=makeFighter('hero',x,y,{pilot:true});h.invuln=0;return h}

/* ----- ساحة البقاء ----- */
const pick=a=>a[(Math.random()*a.length)|0];
const SURV_ROUNDS=[{n:'الساحة المفتوحة',obs:2},{n:'ساحة الأعمدة',obs:12},{n:'السرداب المظلم',obs:14,dark:1,theme:3},{n:'الحصار السريع',obs:5,fast:1,theme:0},{n:'غزو الأسراب',obs:6,swarm:1,theme:1},{n:'ساحة العمالقة',obs:4,tank:1,theme:2}];
function startSurvive(){
  const R=pick(SURV_ROUNDS),world=makeWorld(24,18),hero=mkHero(12,9);world.ents.push(hero);
  for(let i=0;i<R.obs;i++){const x=2+((Math.random()*20)|0),y=2+((Math.random()*14)|0);if(Math.hypot(x-12,y-9)>3)addBlock(world,'wall',x,y,1,1,Infinity,{friendly:-5})}
  openArena({type:'survive',world,hero,R,theme:THEME_SET[R.theme!==undefined?R.theme:(Math.random()*4)|0],dark:R.dark,wave:0,kills:0,spawnLeft:0,spawnT:1,count:1.2,intro:'الجولة: '+R.n});
  refreshSurviveBtns();
}
function refreshSurviveBtns(){const a=arena,W=WP[a.hero.wp],b=$('aAlt');if(b){b.style.display=W.a?'':'none';b.textContent=W.a?'✨ '+W.a.n:''}}
function updateSurvive(dt){
  const a=arena,w=a.world,p=a.hero;
  if(a.bannerT>0){a.bannerT-=dt;if(a.bannerT<=0)$('aBanner').textContent=''}
  if(a.over){stepFx(w,dt);return}
  if(a.count>0){a.count-=dt;stepFx(w,dt);return}
  stepPilot(dt);
  const foes=w.ents.filter(e=>e.team===1&&!e.dead);
  if(a.spawnLeft>0){
    a.spawnT-=dt;
    if(a.spawnT<=0){
      a.spawnT=.6;a.spawnLeft--;
      const side=(Math.random()*4)|0,x=side<2?(side?22.5:1.5):2+Math.random()*20,y=side<2?2+Math.random()*14:(side===2?1.5:16.5);
      const ranged=Math.random()<.25&&a.wave>=2,hp=(30+a.wave*14)*(ranged?.6:1)*(a.R.swarm?.5:a.R.tank?2.4:1);
      const e=makeEnt('orc',x,y,{team:1,hp,max:hp,spd:(1.6+Math.random()*.6+a.wave*.05)*(a.R.fast?1.5:1),r:.35,sc:a.R.tank?1.5:1,ranged,dmg:6+a.wave*1.5,cool:Math.random()});
      e.onDeath=()=>{a.kills++;if(Math.random()<.08){const h=world_heart(w,e.x,e.y);}};
      w.ents.push(e);
    }
  }else if(!foes.length){
    a.wave++;a.spawnLeft=Math.round((4+a.wave*2)*(a.R.swarm?2:a.R.tank?.5:1));a.spawnT=1;aBanner('الموجة '+a.wave,2);Sfx.play('horn');
    p.hp=Math.min(p.max,p.hp+p.max*.25);
  }
  for(const e of w.ents){
    if(e.dead)continue;stepEnt(w,e,dt);
    if(e.team!==1)continue;
    if(e.frozen>0||e.stun>0)continue;
    const d=Math.hypot(p.x-e.x,p.y-e.y),an=Math.atan2(p.y-e.y,p.x-e.x);e.ang=an;e.cool-=dt;
    if(e.ranged&&d<6){if(e.cool<=0){e.cool=1.4;shoot(w,e,an,{dmg:e.dmg,spd:8,life:1,color:'#ff3d5a'})}}
    else if(d>.7){const sp=e.spd*dt;if(!moveEnt(w,e,Math.cos(an)*sp,Math.sin(an)*sp))moveEnt(w,e,Math.cos(an)*sp,0)||moveEnt(w,e,0,Math.sin(an)*sp)}
    else if(e.cool<=0){e.cool=.8;hurt(w,p,e.dmg)}
  }
  stepShots(w,dt);stepLobs(w,dt);stepFx(w,dt);
  w.ents=w.ents.filter(e=>!e.dead||e===p);
  $('aStat').textContent=`❤️ ${Math.max(0,Math.ceil(p.hp))}`;$('aInfo').textContent=`🌊 ${a.wave} · ☠️ ${a.kills}`;
  if(p.dead){const base=clamp(a.wave*1.4,1,15);finishArena(a.wave>=4,`💀 سقطت في الموجة ${a.wave}`,`قتلت ${a.kills} عدواً<br>`+award(a.wave>=4,base,a.wave>=4?a.wave*3:-4),startSurvive)}
}
function world_heart(){}

/* ----- تحدي الرماية ----- */
const RANGE_ROUNDS=[{n:'الحقل',life:3.2,decoy:.28,gold:.15},{n:'أهداف متحركة',move:1,life:3.5,decoy:.25,gold:.15},{n:'مطر الأهداف',life:1.6,decoy:.2,gold:.1,rate:.35},{n:'خدعة المدنيين',life:3.5,decoy:.55,gold:.1},{n:'ساعة الذهب',life:2.2,decoy:.2,gold:.5}];
function startRange(){
  const R=pick(RANGE_ROUNDS),world=makeWorld(24,16),hero=mkHero(12,13.5);hero.ang=-Math.PI/2;world.ents.push(hero);
  if(Math.random()<.5)for(let i=0;i<4;i++)addBlock(world,'wall',3+((Math.random()*18)|0),8+((Math.random()*3)|0),1,1,Infinity,{friendly:-5});
  openArena({type:'range',world,hero,R,theme:THEME_SET[(Math.random()*4)|0],score:0,time:60,spawnT:0,count:1.2,intro:'الجولة: '+R.n+' — أصب الأهداف 🎯 وتجنب المدنيين'});
}
function updateRange(dt){
  const a=arena,w=a.world,p=a.hero;
  if(a.bannerT>0){a.bannerT-=dt;if(a.bannerT<=0)$('aBanner').textContent=''}
  if(a.over){stepFx(w,dt);return}
  if(a.count>0){a.count-=dt;stepFx(w,dt);return}
  a.time-=dt;stepPilot(dt);
  a.spawnT-=dt;
  if(a.spawnT<=0&&w.ents.filter(e=>e.team===1).length<7){
    a.spawnT=a.R.rate||.7;const x=2+Math.random()*20,y=2+Math.random()*8,decoy=Math.random()<a.R.decoy,gold=!decoy&&Math.random()<a.R.gold;
    const e=decoy?makeEnt('civ',x,y,{team:1,spr:[villagerSprite(1,0),villagerSprite(1,1)],hp:20,max:20,r:.3,life:a.R.life+.3,decoy:true,vx:a.R.move?(Math.random()-.5)*2:0}):makeEnt('orc',x,y,{team:1,hp:20,max:20,r:.35,life:gold?a.R.life*.65:a.R.life,gold,vx:a.R.move?(Math.random()-.5)*3:0});
    e.onDeath=()=>{a.score+=decoy?-3:gold?4:1;floatText(w,e.x,e.y-.8,decoy?'-3':gold?'+4':'+1',decoy?'#ff3d5a':'#ffcc29');if(decoy)Sfx.play('error')};
    w.ents.push(e);
  }
  for(const e of w.ents){if(e.dead)continue;stepEnt(w,e,dt);if(e.life!==undefined){e.life-=dt;if(e.life<=0)e.dead=true}
    if(e.vx){const nx=e.x+e.vx*dt;if(nx<1.5||nx>22.5||isSolid(w,nx,e.y,.3))e.vx*=-1;else e.x=nx}}
  stepShots(w,dt);stepLobs(w,dt);stepFx(w,dt);
  w.ents=w.ents.filter(e=>!e.dead||e===p);
  $('aStat').textContent=`🎯 ${a.score}`;$('aInfo').textContent=`⏱ ${Math.max(0,Math.ceil(a.time))}`;
  if(a.time<=0){const sc=Math.max(0,a.score),win=sc>=15;finishArena(win,win?'🏆 رماية ممتازة':'⏱ انتهى الوقت',`النتيجة ${sc}<br>`+award(win,clamp(sc/4,1,12),win?15:-3),startRange)}
}

/* ----- ممر الأفخاخ ----- */
function genMaze(seed,cw,ch){
  const r=mulberry(seed),vis=Array.from({length:ch},()=>Array(cw).fill(0)),W=cw*2+1,H=ch*2+1,g=Array.from({length:H},()=>Array(W).fill(1));
  const st=[[0,0]];vis[0][0]=1;g[1][1]=0;
  while(st.length){
    const[x,y]=st[st.length-1],n=[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy])=>x+dx>=0&&y+dy>=0&&x+dx<cw&&y+dy<ch&&!vis[y+dy][x+dx]);
    if(!n.length){st.pop();continue}
    const[dx,dy]=n[(r()*n.length)|0];vis[y+dy][x+dx]=1;g[2*y+1+dy][2*x+1+dx]=0;g[2*(y+dy)+1][2*(x+dx)+1]=0;st.push([x+dx,y+dy]);
  }
  return g;
}
function startCorridor(){
  const cw=7+((Math.random()*5)|0),ch=4+((Math.random()*3)|0),dens=.12+Math.random()*.12,dark=Math.random()<.35,g=genMaze(rand32(),cw,ch),W=g[0].length,H=g.length,world=makeWorld(W,H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(g[y][x]&&x>0&&y>0&&x<W-1&&y<H-1)addBlock(world,'wall',x,y,1,1,Infinity,{friendly:-5});
  const hero=mkHero(1.5,1.5);world.ents.push(hero);world.ents.push(makeEnt('flag',W-1.5,H-1.5,{team:-1,spr:[SPR.flag,SPR.flag],hp:1,max:1,r:.1}));
  const r=mulberry(rand32()),types=['spike','bomb','bomb','spring','freeze'];let n=0;
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    if(g[y][x]||(x<4&&y<4)||(x>W-5&&y>H-5))continue;
    if(r()<dens){const t=types[(r()*types.length)|0];world.traps.push({type:t,x:x+.5,y:y+.5,lv:Math.max(1,Math.round(plvl()/5)),vis:t==='spike',r:TRAP[t].r*.8});n++}
  }
  openArena({type:'corridor',world,hero,dark,theme:THEME_SET[(Math.random()*4)|0],goal:{x:W-1.5,y:H-1.5},radar:2+((Math.random()*3)|0),time:60+cw*8,traps:n,count:1,intro:`ممر ${cw}×${ch}${dark?' مظلم':''}: ${n} فخاً مخفياً. الرادار ✨ يكشف ما حولك`});
  const b=$('aAlt');if(b)b.textContent='📡 رادار '+arena.radar;
}
function updateCorridor(dt){
  const a=arena,w=a.world,p=a.hero;
  if(a.bannerT>0){a.bannerT-=dt;if(a.bannerT<=0)$('aBanner').textContent=''}
  if(a.over){stepFx(w,dt);return}
  if(a.count>0){a.count-=dt;stepFx(w,dt);return}
  a.time-=dt;
  drivePlayer(w,p,false,dt);stepEnt(w,p,dt);stepTraps(w,dt);stepShots(w,dt);stepLobs(w,dt);stepFx(w,dt);
  if((keys.KeyK||input.alt)&&a.radar>0&&!a.radarHold){
    a.radarHold=true;a.radar--;Sfx.play('ice');w.fx.push({t:'ring',x:p.x,y:p.y,r:3.2,life:.5,max:.5,col:'#5ef2ff'});
    for(const t of w.traps)if(Math.hypot(t.x-p.x,t.y-p.y)<3.2)t.revealed=true;
    $('aAlt').textContent=`📡 رادار ${a.radar}`;if(!a.radar)$('aAlt').disabled=true;
  }else if(!(keys.KeyK||input.alt))a.radarHold=false;
  $('aStat').textContent=`❤️ ${Math.max(0,Math.ceil(p.hp))}`;$('aInfo').textContent=`⏱ ${Math.ceil(a.time)}`;
  if(Math.hypot(p.x-a.goal.x,p.y-a.goal.y)<.8){const bonus=Math.round(p.hp/p.max*10);finishArena(true,'🏁 عبرت الممر!',award(true,8+a.radar*1.5,18,bonus*5),startCorridor)}
  else if(p.dead)finishArena(false,'💥 أطاحت بك الأفخاخ',award(false,3,-5),startCorridor);
  else if(a.time<=0)finishArena(false,'⏱ انتهى الوقت',award(false,2,-5),startCorridor);
}
