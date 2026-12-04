'use strict';
/* مواجهة الزعيم (5 زعماء بأنماط هجوم مختلفة) والمطاردة (سرقة العملات من الحراس) */
Object.assign(THEMES,{boss:{floor:'#2a1a2a',floor2:'#241624',deco:'#ff3d5a33'},heist:{floor:'#2a3040',floor2:'#252b3a',deco:'#ffffff22'}});
const BOSSES=[
  {id:'giant',n:'العملاق الغاضب',sp:()=>[critSprite('golem',60,0),critSprite('golem',60,1)],pats:['charge','slam','ring'],sc:2.2,spd:1.7,col:'#ff8a2a'},
  {id:'witch',n:'الساحرة المظلمة',sp:()=>troopSprites('necro',50),pats:['ring','aimed','summon'],sc:1.8,spd:1.8,col:'#a07aff'},
  {id:'dragon',n:'التنين الأحمر',sp:()=>[critSprite('dragon',140,0),critSprite('dragon',140,1)],pats:['lobs','aimed','charge'],sc:2.1,spd:2.2,col:'#ff5a2a'},
  {id:'machine',n:'الآلة الحديدية',sp:()=>[critSprite('drone',90,0),critSprite('drone',90,1)],pats:['aimed','ring','lobs'],sc:2.3,spd:1.5,col:'#5ef2ff'},
  {id:'king',n:'الملك الهيكل',sp:()=>troopSprites('king',120),pats:['summon','slam','charge','ring'],sc:2,spd:2,col:'#ffcc29'}
];
function startBoss(){
  const B=pick(BOSSES),world=makeWorld(24,18),hero=mkHero(12,15);world.ents.push(hero);
  const k=pw(S.heroLv),hp=900*k*(1+S.heroLv*.02),boss=makeEnt('boss',12,4,{team:1,spr:B.sp(),hp,max:hp,r:.8,sc:B.sc,spd:B.spd,cool:2,pat:0,charge:0,hurtT:0});
  world.ents.push(boss);
  for(let i=0;i<3;i++)addBlock(world,'wall',4+i*8,9,1,1,Infinity,{friendly:-5});
  openArena({type:'boss',world,hero,boss,B,k,later:[],theme:THEME_SET[(Math.random()*4)|0],count:1.5,intro:'زعيم الجولة: '+B.n});
}
function bossPattern(a,name){
  const w=a.world,b=a.boss,p=a.hero,k=a.k,d=10*k*1.3,rage=b.hp<b.max*.5?1.5:1,an=Math.atan2(p.y-b.y,p.x-b.x);
  b.pat=name;
  switch(name){
    case'ring':{const n=Math.round(12*rage);for(let i=0;i<n;i++)shoot(w,b,i*Math.PI*2/n+Math.random()*.2,{dmg:d*.7,spd:5.5,life:3.5,over:true,color:a.B.col});Sfx.play('shoot');break}
    case'aimed':for(let i=-2;i<=2;i++)shoot(w,b,an+i*.16,{dmg:d*.9,spd:9,life:2.2,over:true,color:a.B.col});Sfx.play('shoot');break;
    case'lobs':for(let i=0;i<Math.round(4*rage);i++)lob(w,b,p.x+(Math.random()-.5)*4,p.y+(Math.random()-.5)*4,{dmg:d*2,r:1.5,col:a.B.col});break;
    case'charge':b.charge=1.1;b.cang=an;floatText(w,b.x,b.y-2,'‼️','#ff3d5a');break;
    case'slam':w.fx.push({t:'ring',x:b.x,y:b.y,r:3.4,life:.9,max:.9,col:'#ff3d5a'});a.later.push({t:.9,fn:()=>{areaDamage(w,b.x,b.y,3.4,d*2.2,1,{noBlocks:1,col:'#ff8a2a'});Sfx.play('boom')}});break;
    case'summon':for(let i=0;i<3;i++){const e=makeEnt('orc',b.x+(i-1)*1.2,b.y+1,{team:1,hp:50*k,max:50*k,spd:2.2,r:.35,dmg:d*.5,cool:1});w.ents.push(e)}Sfx.play('horn');break;
  }
}
function updateBoss(dt){
  const a=arena,w=a.world,p=a.hero,b=a.boss;
  if(a.bannerT>0){a.bannerT-=dt;if(a.bannerT<=0)$('aBanner').textContent=''}
  if(a.over){stepFx(w,dt);return}
  if(a.count>0){a.count-=dt;stepFx(w,dt);return}
  stepPilot(dt);
  for(const e of w.ents){if(!e.dead)stepEnt(w,e,dt)}
  for(const l of a.later){l.t-=dt;if(l.t<=0){l.fn();l.done=1}}a.later=a.later.filter(l=>!l.done);
  if(!b.dead){
    b.cool-=dt;b.hurtT-=dt;
    const rage=b.hp<b.max*.5?.7:1;
    if(b.charge>0){b.charge-=dt;const sp=7*dt,nx=b.x+Math.cos(b.cang)*sp,ny=b.y+Math.sin(b.cang)*sp;if(!isSolid(w,nx,ny,.7)){b.x=nx;b.y=ny}else b.charge=0}
    else{
      const d=Math.hypot(p.x-b.x,p.y-b.y),an=Math.atan2(p.y-b.y,p.x-b.x);b.ang=an;
      if(d>3.5){const sp=b.spd*dt*(b.slow>0?.5:1),nx=b.x+Math.cos(an)*sp,ny=b.y+Math.sin(an)*sp;if(!isSolid(w,nx,b.y,.7))b.x=nx;if(!isSolid(w,b.x,ny,.7))b.y=ny}
      if(b.cool<=0){b.cool=(2.3+Math.random())*rage;bossPattern(a,pick(a.B.pats))}
    }
    if(Math.hypot(p.x-b.x,p.y-b.y)<.9+.3&&!p.dead&&(p.invuln||0)<=0){hurt(w,p,10*a.k*(b.charge>0?2.5:.8));p.invuln=.6}
  }
  for(const e of w.ents){
    if(e.dead||e.kind!=='orc'||e.team!==1)continue;
    const d=Math.hypot(p.x-e.x,p.y-e.y),an=Math.atan2(p.y-e.y,p.x-e.x);e.cool-=dt;
    if(d>.7){const sp=e.spd*dt;moveEnt(w,e,Math.cos(an)*sp,Math.sin(an)*sp)||moveEnt(w,e,Math.cos(an)*sp,0)}else if(e.cool<=0){e.cool=.9;hurt(w,p,e.dmg)}
  }
  stepShots(w,dt);stepLobs(w,dt);stepFx(w,dt);
  w.ents=w.ents.filter(e=>!e.dead||e===p||e===b);
  $('aStat').textContent=`❤️ ${Math.max(0,Math.ceil(p.hp))}`;
  $('aInfo').textContent=`${a.B.n}: ${Math.max(0,Math.ceil(b.hp/b.max*100))}%`;
  if(b.dead){finishArena(true,'🏆 هُزم '+a.B.n,award(true,10+S.heroLv*.05,25,0),startBoss)}
  else if(p.dead)finishArena(false,'💀 هزمك '+a.B.n,award(false,4,-6),startBoss);
}

/* ----- المطاردة ----- */
function los(w,a,b){const n=24;for(let i=1;i<n;i++){if(cellAt(w,a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false}return true}
const coinSpr=(()=>{const c=document.createElement('canvas');c.width=c.height=10;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(1,1,8,8);x.fillStyle='#ffcc29';x.fillRect(2,2,6,6);x.fillStyle='#fff3a0';x.fillRect(3,3,2,2);return c})();
function startHeist(){
  const W=26,H=18,world=makeWorld(W,H),hero=mkHero(2,H-2);world.ents.push(hero);
  const dark=Math.random()<.4,nG=3+((Math.random()*3)|0),fast=Math.random()<.3;
  for(let i=0;i<22;i++){const x=3+((Math.random()*(W-6))|0),y=2+((Math.random()*(H-5))|0),len=1+((Math.random()*4)|0),hz=Math.random()<.5;
    for(let j=0;j<len;j++){const xx=hz?x+j:x,yy=hz?y:y+j;if(Math.hypot(xx-2,yy-(H-2))>3&&xx<W-1&&yy<H-1)addBlock(world,'wall',xx,yy,1,1,Infinity,{friendly:-5})}}
  const coins=[];
  for(let i=0;i<6;i++)for(let k=0;k<30;k++){const x=2+Math.random()*(W-4),y=2+Math.random()*(H-4);if(!isSolid(world,x,y,.3)&&Math.hypot(x-2,y-(H-2))>6){const e=makeEnt('coin',x,y,{team:-1,spr:[coinSpr,coinSpr],hp:1,max:1,r:.2});world.ents.push(e);coins.push(e);break}}
  for(let i=0;i<nG;i++)for(let k=0;k<30;k++){const x=6+Math.random()*(W-8),y=2+Math.random()*(H-5);if(!isSolid(world,x,y,.35)){world.ents.push(makeEnt('orc',x,y,{team:1,spr:troopSprites('shield',3),hp:9999,max:9999,r:.35,guard:1,spd:fast?2.9:2.3,wp:{x,y},stun2:0,alert:0}));break}}
  openArena({type:'heist',world,hero,coins,got:0,lives:3,dark,time:100,theme:THEME_SET[(Math.random()*4)|0],exit:null,count:1.2,intro:`المطاردة: اجمع ${coins.length} عملات واهرب${dark?' (ظلام)':''}${fast?' · حراس سريعون':''}`});
}
function updateHeist(dt){
  const a=arena,w=a.world,p=a.hero;
  if(a.bannerT>0){a.bannerT-=dt;if(a.bannerT<=0)$('aBanner').textContent=''}
  if(a.over){stepFx(w,dt);return}
  if(a.count>0){a.count-=dt;stepFx(w,dt);return}
  a.time-=dt;stepPilot(dt);
  for(const e of w.ents){if(!e.dead)stepEnt(w,e,dt)}
  for(const c of a.coins)if(!c.dead&&Math.hypot(c.x-p.x,c.y-p.y)<.7){c.dead=true;a.got++;Sfx.play('coin');floatText(w,c.x,c.y-.5,'+🪙','#ffcc29');
    if(a.got===a.coins.length){a.exit={x:2,y:16};w.ents.push(makeEnt('flag',2,16,{team:-1,spr:[SPR.flag,SPR.flag],hp:1,max:1,r:.1}));aBanner('اهرب إلى الراية 🚩!',2.5)}}
  for(const g of w.ents){
    if(g.dead||!g.guard)continue;
    if(g.stun>0||g.stun2>0){g.stun2=Math.max(0,g.stun2-dt);continue}
    const d=Math.hypot(p.x-g.x,p.y-g.y),see=d<(a.dark?4:6.5)&&los(w,g,p);
    if(see)g.alert=2.5;else g.alert=Math.max(0,g.alert-dt);
    let tx,ty;
    if(g.alert>0){tx=p.x;ty=p.y}
    else{if(Math.hypot(g.wp.x-g.x,g.wp.y-g.y)<.5||Math.random()<dt*.15){g.wp={x:2+Math.random()*22,y:2+Math.random()*14}}tx=g.wp.x;ty=g.wp.y}
    const an=Math.atan2(ty-g.y,tx-g.x),sp=g.spd*dt*(g.alert>0?1.15:.7);g.ang=an;
    if(!moveEnt(w,g,Math.cos(an)*sp,Math.sin(an)*sp)&&!moveEnt(w,g,Math.cos(an)*sp,0)&&!moveEnt(w,g,0,Math.sin(an)*sp))g.wp={x:2+Math.random()*22,y:2+Math.random()*14};
    if(d<.7&&(p.invuln||0)<=0){a.lives--;p.invuln=1.6;g.stun2=1.2;Sfx.play('hit');floatText(w,p.x,p.y-1,'💥','#ff3d5a');p.x=2;p.y=16}
  }
  stepShots(w,dt);stepLobs(w,dt);stepFx(w,dt);
  $('aStat').textContent=`🪙 ${a.got}/${a.coins.length} · ❤️ ${a.lives}`;$('aInfo').textContent=`⏱ ${Math.ceil(a.time)}`;
  if(a.exit&&Math.hypot(p.x-a.exit.x,p.y-a.exit.y)<.9)finishArena(true,'🏁 هربت بالغنيمة!',award(true,7+a.lives,16,Math.round(a.time)*3),startHeist);
  else if(a.lives<=0)finishArena(false,'🚨 قبض عليك الحراس',award(false,3,-5),startHeist);
  else if(a.time<=0)finishArena(false,'⏱ انتهى الوقت',award(false,2,-5),startHeist);
}
/* بوابات الألغاز قبل الأطوار */
for(const n of['Survive','Range','Corridor','Boss','Heist']){
  const orig=window['start'+n];window['_start'+n]=orig;
  window['start'+n]=function(){roundGate(orig)};
}
