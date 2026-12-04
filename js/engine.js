'use strict';
/* محرك الساحة: خريطة مربعات، كيانات، أسلحة متنوعة، فخاخ، إيجاد طريق، رسم علوي ومنظور أول */
const BCOL={core:'#d9a520',gate:'#8a5a2b',store:'#b0703a',turret:'#7a80a0',mine:'#b0703a',tower:'#7a80a0',hall:'#d9a520',gmine:'#b0703a',imine:'#6a6a7a',camp:'#c07a3a',barracks:'#c23b4e',yard:'#8a5a2b',cannon:'#7a80a0',archer:'#9a8a6a',mortar:'#5a5f70',fire:'#d06a2a',ice:'#7ab8e0',tesla:'#4a8aa8',wall:'#6a649a',tree:'#2a8a3a',rock:'#7d8794',hut:'#a07a32',dummy:'#d8b878',fountain:'#4a88c8',statue:'#d8a020',garden:'#2a6a3a',lamp:'#ffcc29'};
const bcol=t=>BCOL[t]||'#7a80a0';
const OLDNAMES={core:'القصر',gate:'البوابة',store:'المخزن',turret:'برج دفاع',mine:'منجم الذهب',tower:'برج المدفعية'};
const bname=t=>(IT[t]&&IT[t].n)||OLDNAMES[t]||t;
function oldSprite(rows,swap){
  const P={k:'#07060d',g:'#3ddc5a',r:'#ff3d5a',w:'#fff',p:'#9b4dff',d:'#6b4a32',o:'#ff8a2a'},c=cnv(rows[0].length,rows.length),x=c.getContext('2d');
  rows.forEach((row,j)=>[...row].forEach((ch,i)=>{const col=(swap&&swap[ch])||P[ch];if(col){x.fillStyle=col;x.fillRect(i,j,1,1)}}));return c;
}
const ORC=['..k......k..','..kk....kk..','..kgkkkkgk..','.kggggggggk.','.kgrkggrkgk.','.kggggggggk.','.kgwkggkwgk.','..kggggggk..','.kppppppppk.','kgkpppppkgk.','kgkppppppkgk','.k.kkkkkk.k.','...kdd.ddk..','...kdk.kdk..','..kkk...kkk.'];
SPR.orc=oldSprite(ORC);SPR.brute=oldSprite(ORC,{g:'#ff8a2a',p:'#34245c'});
SPR.guard=personSprite({skin:2,hair:'short',hairC:0,hat:'helmet',top:'tunic',topC:1,bottom:'black',g:'m'},{metal:'#b02a3a'});
SPR.worker=villagerSprite(4,0);SPR.hero=personSprite({skin:2,hair:'short',hairC:1,hat:'none',top:'tee',topC:2,bottom:'jeans',g:'m'},{});
const entImg=e=>e.spr?e.spr[Math.sin(e.bob)>0?1:0]:(SPR[e.kind]||SPR.orc);

/* ---------- العالم ---------- */
function makeWorld(w,h){
  const world={w,h,grid:new Int16Array(w*h),blocks:[],ents:[],shots:[],lobs:[],parts:[],floats:[],fx:[],traps:[],shake:0,time:0};
  for(let x=0;x<w;x++)for(let y=0;y<h;y++)if(!x||!y||x===w-1||y===h-1)world.grid[y*w+x]=1;
  return world;
}
function addBlock(world,type,x,y,bw,bh,hp=Infinity,extra={}){
  const b={type,x,y,w:bw,h:bh,hp,max:hp,dead:false,cool:0,idx:world.blocks.length,...extra};
  world.blocks.push(b);
  for(let i=x;i<x+bw;i++)for(let j=y;j<y+bh;j++)world.grid[j*world.w+i]=b.idx+2;
  return b;
}
const cellAt=(w,x,y)=>x<0||y<0||x>=w.w||y>=w.h?1:w.grid[(y|0)*w.w+(x|0)];
const blockAt=(w,x,y)=>{const c=cellAt(w,x,y);return c>=2?w.blocks[c-2]:null};
function hitBlock(world,b,dmg,el,quiet){
  if(!b||b.dead||b.hp===Infinity)return;
  if(el==='fire'){b.burn=Math.max(b.burn||0,3);b.burnDps=Math.max(b.burnDps||0,dmg*.35)}
  b.hp-=dmg;b.hitT=.12;if(!quiet)spark(world,b.x+b.w/2,b.y+b.h/2,el==='fire'?'#ff8a2a':bcol(b.type),2);
  if(b.hp<=0){
    b.dead=true;b.hp=0;
    for(let i=b.x;i<b.x+b.w;i++)for(let j=b.y;j<b.y+b.h;j++)world.grid[j*world.w+i]=0;
    const big=b.w*b.h>1;
    explode(world,b.x+b.w/2,b.y+b.h/2,bcol(b.type),big?40:12);
    for(let i=0;i<(big?10:4);i++)world.parts.push({x:b.x+Math.random()*b.w,y:b.y+Math.random()*b.h,z:.5,vx:(Math.random()-.5)*5,vy:(Math.random()-.5)*5,vz:3+Math.random()*3,life:.8+Math.random()*.6,color:i%2?'#6b4a32':'#4a4458',size:3});
    world.shake=Math.max(world.shake,big?9:3);Sfx.play(big?'boom':'brk');
    if(b.onDeath)b.onDeath(b);
  }
}
function spark(world,x,y,color,n=5){
  for(let i=0;i<n&&world.parts.length<400;i++){const a=Math.random()*7,v=1+Math.random()*4;world.parts.push({x,y,z:.3+Math.random()*.4,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:Math.random()*2,life:.25+Math.random()*.4,color,size:Math.random()<.3?3:2})}
}
function explode(world,x,y,color,n){spark(world,x,y,color,n);spark(world,x,y,'#ffcc29',n/2);spark(world,x,y,'#fff',n/4)}
function floatText(world,x,y,text,color='#ffcc29'){world.floats.push({x,y,text,color,life:1})}

/* ---------- الكيانات ---------- */
function makeEnt(kind,x,y,o={}){
  return{kind,x,y,r:.3,hp:100,max:100,team:0,spd:3.4,cool:0,cool2:0,rate:.2,dmg:25,range:9,ang:0,flash:0,dead:false,bob:Math.random()*6,frozen:0,stun:0,slow:0,swing:0,...o};
}
const isSolid=(w,x,y,r)=>cellAt(w,x-r,y-r)||cellAt(w,x+r,y-r)||cellAt(w,x-r,y+r)||cellAt(w,x+r,y+r);
function moveEnt(world,e,dx,dy,force){
  if(!force){
    if(e.frozen>0||e.stun>0)return false;
    if(e.slow>0){dx*=.5;dy*=.5}
  }
  let moved=false;
  if(dx&&!isSolid(world,e.x+dx,e.y,e.r)){e.x+=dx;moved=true}
  if(dy&&!isSolid(world,e.x,e.y+dy,e.r)){e.y+=dy;moved=true}
  if(moved)e.bob+=Math.hypot(dx,dy)*9;
  return moved;
}
function applyEl(world,t,el,dmg){
  if(el==='fire'){t.burn=3;t.burnDps=Math.max(t.burnDps||0,dmg*.25)}
  else if(el==='poison'){t.poison=5;t.poisonDps=Math.max(t.poisonDps||0,dmg*.2)}
  else if(el==='ice')t.slow=Math.max(t.slow,1.6);
  else if(el==='shock'){if(Math.random()<.3)t.stun=Math.max(t.stun,.5)}
  else if(el==='dark'){t.slow=Math.max(t.slow,.6)}
}
function hurt(world,e,dmg,noFx,el){
  if(e.dead||e.invuln>0)return;
  if(e.armor)dmg*=1-e.armor;
  if(el)applyEl(world,e,el,dmg);
  e.hp-=dmg;e.flash=.12;if(!noFx)spark(world,e.x,e.y,e.team?'#3ddc5a':'#ff3d5a',4);
  if(e.pilot||e.kind==='hero'){world.shake=Math.max(world.shake,5);Sfx.play('hit')}
  if(dmg>=18&&!noFx&&world.floats.length<30)floatText(world,e.x,e.y-.7,String(Math.round(dmg)),e.team?'#ff8a8a':'#fff');
  if(e.hp<=0&&!e.dead){e.dead=true;explode(world,e.x,e.y,e.team?'#3ddc5a':'#ff3d5a',18);world.shake=Math.max(world.shake,3);Sfx.play('brk');if(e.onDeath)e.onDeath(e)}
}
/* ---------- الإطلاق المباشر ---------- */
function shoot(world,from,ang,o={}){
  world.shots.push({x:from.x,y:from.y,vx:Math.cos(ang)*(o.spd||15),vy:Math.sin(ang)*(o.spd||15),team:from.team,dmg:o.dmg||from.dmg,life:o.life||1,color:o.color||(from.team?'#ff3d5a':'#ffcc29'),over:!!o.over,pierce:o.pierce||0,splash:o.splash||0,wall:o.wall||1,slow:o.slow||0,hit:null,size:o.size||2,el:o.el});
}
function stepShots(world,dt){
  for(const s of world.shots){
    for(let k=0;k<3&&s.life>0;k++){
      s.x+=s.vx*dt/3;s.y+=s.vy*dt/3;
      const cell=cellAt(world,s.x,s.y);
      if(cell&&!s.over){
        const b=blockAt(world,s.x,s.y);
        if(!(b&&b.friendly===s.team&&b.type==='gate')&&!(b&&b.friendly===s.team)){
          if(s.splash)areaDamage(world,s.x,s.y,s.splash,s.dmg,s.team,{wall:s.wall,el:s.el});
          else if(b&&b.friendly!==s.team)hitBlock(world,b,s.dmg*s.wall,s.el);
          spark(world,s.x-s.vx*dt/3,s.y-s.vy*dt/3,s.color,3);s.life=0;break;
        }
        if(b&&b.friendly===s.team&&b.type!=='gate'){s.life=0;break}
      }
      for(const e of world.ents){
        if(e.dead||e.team===s.team||e.team<0)continue;
        if(s.hit&&s.hit.has(e))continue;
        if(Math.hypot(e.x-s.x,e.y-s.y)<e.r+.2){
          if(s.splash){areaDamage(world,s.x,s.y,s.splash,s.dmg,s.team,{wall:s.wall,el:s.el});s.life=0;break}
          hurt(world,e,s.dmg,false,s.el);if(s.slow)e.slow=Math.max(e.slow,s.slow);
          if(s.pierce>0){s.pierce--;(s.hit=s.hit||new Set()).add(e)}else{s.life=0;break}
        }
      }
    }
    s.life-=dt;
  }
  world.shots=world.shots.filter(s=>s.life>0);
}
/* ---------- القذف المقوّس والأضرار الجماعية ---------- */
function lob(world,from,tx,ty,o={}){
  world.lobs.push({el:o.el,sx:from.x,sy:from.y,tx,ty,t:0,dur:o.dur||Math.max(.35,Math.hypot(tx-from.x,ty-from.y)/12),team:from.team,dmg:o.dmg||20,r:o.r||1.5,wall:o.wall||1,col:o.col||'#222',slow:o.slow||0,stun:o.stun||0,freeze:o.freeze||0});
}
function areaDamage(world,x,y,r,dmg,team,o={}){
  world.fx.push({t:'ring',x,y,r,life:.28,max:.28,col:o.col||'#ffcc29'});
  explode(world,x,y,o.col||'#ff9a2b',Math.min(26,Math.round(r*10)));
  world.shake=Math.max(world.shake,Math.min(14,r*4));Sfx.play(o.slow||o.freeze?'ice':'boom');
  for(const e of world.ents){
    if(e.dead||e.team<0||e.team===team)continue;
    const d=Math.hypot(e.x-x,e.y-y);
    if(d<=r+e.r){if(dmg>0)hurt(world,e,dmg*(1-d/(r+e.r+1)*.35),false,o.el);if(o.slow)e.slow=Math.max(e.slow,o.slow);if(o.stun)e.stun=Math.max(e.stun,o.stun);if(o.freeze)e.frozen=Math.max(e.frozen,o.freeze)}
  }
  if(o.noBlocks)return;
  for(const b of world.blocks){
    if(b.dead||b.hp===Infinity||b.friendly===team)continue;
    const d=Math.hypot(clamp(x,b.x,b.x+b.w)-x,clamp(y,b.y,b.y+b.h)-y);
    if(d<=r)hitBlock(world,b,dmg*(o.wall||1),o.el);
  }
}
function stepLobs(world,dt){
  for(const l of world.lobs){
    l.t+=dt;
    if(l.t>=l.dur){areaDamage(world,l.tx,l.ty,l.r,l.dmg,l.team,{el:l.el,wall:l.wall,slow:l.slow,stun:l.stun,freeze:l.freeze,col:l.freeze?'#bff3ff':null});l.done=true}
  }
  world.lobs=world.lobs.filter(l=>!l.done);
}
/* ---------- هجمات الأسلحة ---------- */
function meleeHit(world,e,ang,w,dm,fxCol){
  const dmg=w.dmg*dm,arc=w.arc;
  world.fx.push({t:w.fx==='thrust'?'line':'arc',x:e.x,y:e.y,a:ang,r:w.r,arc,life:.16,max:.16,col:fxCol||'#fff'});
  const inArc=(tx,ty)=>{if(arc>=6)return true;let d=Math.atan2(ty-e.y,tx-e.x)-ang;d=Math.atan2(Math.sin(d),Math.cos(d));return Math.abs(d)<=arc/2};
  let hit=0;
  for(const t of world.ents){
    if(t.dead||t.team<0||t.team===e.team)continue;
    if(Math.hypot(t.x-e.x,t.y-e.y)<=w.r+t.r&&inArc(t.x,t.y)){hurt(world,t,dmg,false,e.el);hit++}
  }
  for(const b of world.blocks){
    if(b.dead||b.hp===Infinity||b.friendly===e.team)continue;
    const cx=clamp(e.x,b.x,b.x+b.w),cy=clamp(e.y,b.y,b.y+b.h);
    if(Math.hypot(cx-e.x,cy-e.y)<=w.r+.25&&inArc(cx,cy)){hitBlock(world,b,dmg*(w.w||1),e.el);hit++}
  }
  if(hit)world.shake=Math.max(world.shake,2+Math.min(4,w.dmg/30));
  return hit;
}
/* ينفذ ضربة السلاح (أساسية أو خاصة) ويضبط التبريد. يرجع true عند التنفيذ */
function tryAttack(world,e,alt,ang,tx,ty){
  const W=WP[e.wp];if(!W)return false;
  const a=alt?W.a:W.p;if(!a||e.dead||e.frozen>0||e.stun>0)return false;
  if(alt?e.cool2>0:e.cool>0)return false;
  const dm=e.dm||1,col=e.fxCol;
  e.ang=ang;e.swing=.15;
  switch(a.k){
    case'melee':{const h=meleeHit(world,e,ang,a,dm,col);Sfx.play(h?'hit':'swing');break}
    case'slam':{
      world.fx.push({t:a.fx==='nova'?'ring':'spin',x:e.x,y:e.y,r:a.r,arc:6.3,a:ang,life:.3,max:.3,col:a.slow?'#bff3ff':'#fff'});
      if(a.fx==='quake'||a.stun)world.shake=Math.max(world.shake,12);
      areaDamageSelf(world,e,a,dm);break}
    case'dash':e.dash={a:ang,spd:15,t:a.dist/15,dmg:a.dmg*dm,w:a.w||1,hit:new Set()};Sfx.play('swing');break;
    case'shot':{
      const n=a.cnt||a.n||1;
      for(let i=0;i<n;i++){const off=n>1?(i/(n-1)-.5)*a.spread:0;shoot(world,e,ang+off,{spd:a.spd,dmg:a.dmg*dm,life:a.life||.8,color:a.col,pierce:a.pierce||0,splash:a.splash||0,wall:a.w||1,slow:a.slow||0,size:a.splash?3:2,el:e.el})}
      Sfx.play(a.splash?'shoot':'pew');break}
    case'lob':{
      let dx=Math.cos(ang),dy=Math.sin(ang),d=a.rng||7;
      if(tx!==undefined){const td=Math.hypot(tx-e.x,ty-e.y);d=Math.min(a.rng||7,td);dx=(tx-e.x)/(td||1);dy=(ty-e.y)/(td||1)}
      lob(world,e,e.x+dx*d,e.y+dy*d,{dmg:a.dmg*dm,r:a.r,wall:a.w,col:a.col,el:e.el});Sfx.play('shoot');break}
    case'heal':{
      let n=0;for(const t of world.ents)if(!t.dead&&t.team===e.team&&t.hp<t.max&&Math.hypot(t.x-e.x,t.y-e.y)<=a.r){t.hp=Math.min(t.max,t.hp+a.amt*dm);n++;spark(world,t.x,t.y,'#3ddc5a',3)}
      if(!n)return false;Sfx.play('coin');break}
    case'suicide':{areaDamage(world,e.x,e.y,a.r,a.dmg*dm,e.team,{wall:a.w});e.dead=true;e.hp=0;break}
  }
  if(alt)e.cool2=a.cd;else e.cool=a.cd*(e.rateMul||1);
  return true;
}
function areaDamageSelf(world,e,a,dm){areaDamage(world,e.x,e.y,a.r,a.dmg*dm,e.team,{wall:a.w,slow:a.slow,stun:a.stun,el:e.el,col:a.slow?'#bff3ff':'#fff'})}
function stepEnt(world,e,dt){
  if(e.burn>0){e.burn-=dt;hurt(world,e,e.burnDps*dt,true)}
  if(e.poison>0){e.poison-=dt;hurt(world,e,e.poisonDps*dt,true)}
  if(e.regen&&e.hp<e.max&&!e.dead)e.hp=Math.min(e.max,e.hp+e.regen*dt);
  e.cool=Math.max(0,e.cool-dt);e.cool2=Math.max(0,e.cool2-dt);
  if(e.swing>0)e.swing-=dt;if(e.frozen>0)e.frozen-=dt;if(e.stun>0)e.stun-=dt;if(e.slow>0)e.slow-=dt;if(e.invuln>0)e.invuln-=dt;
  if(e.dash){
    const d=e.dash,st=d.spd*dt;d.t-=dt;
    const moved=moveEnt(world,e,Math.cos(d.a)*st,Math.sin(d.a)*st,true);
    for(const t of world.ents)if(!t.dead&&t.team>=0&&t.team!==e.team&&!d.hit.has(t)&&Math.hypot(t.x-e.x,t.y-e.y)<t.r+e.r+.45){d.hit.add(t);hurt(world,t,d.dmg,false,e.el)}
    if(!moved){const b=blockAt(world,e.x+Math.cos(d.a)*(e.r+.3),e.y+Math.sin(d.a)*(e.r+.3));if(b&&b.friendly!==e.team)hitBlock(world,b,d.dmg*d.w,e.el);d.t=0}
    if(Math.random()<.6)spark(world,e.x,e.y,'#fff8',1);
    if(d.t<=0)e.dash=null;
  }
}
function stepFx(world,dt){
  for(const p of world.parts){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.92;p.vy*=.92;p.vz-=7*dt;p.z=Math.max(0,p.z+p.vz*dt)}
  world.parts=world.parts.filter(p=>p.life>0);
  for(const f of world.floats){f.life-=dt;f.y-=dt*.8}
  world.floats=world.floats.filter(f=>f.life>0);
  for(const f of world.fx)f.life-=dt;
  world.fx=world.fx.filter(f=>f.life>0);
  for(const e of world.ents)e.flash=Math.max(0,e.flash-dt);
  for(const b of world.blocks){if(b.hitT>0)b.hitT-=dt;if(b.burn>0&&!b.dead){b.burn-=dt;hitBlock(world,b,b.burnDps*dt,null,true);if(Math.random()<dt*8)spark(world,b.x+Math.random()*b.w,b.y+Math.random()*b.h,'#ff8a2a',1)}}
  world.shake=Math.max(0,world.shake-dt*28);world.time+=dt;
}
/* ---------- الفخاخ ---------- */
function stepTraps(world,dt){
  for(const t of world.traps){
    if(t.gone)continue;
    for(const e of world.ents){
      if(e.dead||e.team!==0||e.fly)continue;
      const d=Math.hypot(e.x-t.x,e.y-t.y);
      if(t.type==='spike'){if(d<t.r){t.revealed=true;hurt(world,e,TRAP.spike.dps*pw(t.lv)*dt,true);e.slow=Math.max(e.slow,.25);if(Math.random()<dt*6)spark(world,e.x,e.y,'#ff3d5a',1)}}
      else if(d<t.r){triggerTrap(world,t,e);break}
    }
  }
}
function triggerTrap(world,t,e){
  t.gone=true;t.revealed=true;Sfx.play('trap');floatText(world,t.x,t.y-.5,'💥');
  const m=pw(t.lv);
  if(t.type==='bomb')areaDamage(world,t.x,t.y,TRAP.bomb.r,TRAP.bomb.dmg*m,1,{noBlocks:true});
  else if(t.type==='freeze'){areaDamage(world,t.x,t.y,TRAP.freeze.r,0,1,{freeze:TRAP.freeze.t,noBlocks:true,col:'#bff3ff'})}
  else if(t.type==='spring'){
    hurt(world,e,TRAP.spring.dmg*m);
    const a=Math.random()*6.28;let k=0;
    while(k++<TRAP.spring.knock*4&&!isSolid(world,e.x+Math.cos(a)*.25,e.y+Math.sin(a)*.25,e.r)){e.x+=Math.cos(a)*.25;e.y+=Math.sin(a)*.25}
    world.fx.push({t:'ring',x:t.x,y:t.y,r:1.2,life:.3,max:.3,col:'#ff8a2a'});e.stun=Math.max(e.stun,.6);
  }
}
/* ---------- المدنيون: يتجولون ويهربون من المهاجمين ---------- */
function stepCivs(world,dt,fearTeam){
  for(const c of world.ents){
    if(c.kind!=='civ'&&c.kind!=='worker')continue;
    if(c.kind==='worker'&&c.job)continue; // العامل المنشغل يُدار من خارج
    c.cool-=dt;
    let threat=null,td=5;
    if(fearTeam!==undefined)for(const e of world.ents)if(!e.dead&&e.team===fearTeam&&e.kind!=='civ'){const d=Math.hypot(e.x-c.x,e.y-c.y);if(d<td){td=d;threat=e}}
    if(threat){
      if(!c.scared){c.scared=true;floatText(world,c.x,c.y-.8,'😱','#fff')}
      const a=Math.atan2(c.y-threat.y,c.x-threat.x),sp=3.8*dt;
      for(const o of[0,.8,-.8,1.6,-1.6,2.4])if(moveEnt(world,c,Math.cos(a+o)*sp,Math.sin(a+o)*sp,true)){c.ang=a+o;break}
      continue;
    }
    c.scared=false;
    if(c.wait>0){c.wait-=dt;continue}
    if(c.tx===undefined||Math.hypot(c.tx-c.x,c.ty-c.y)<.25||(c.stuck||0)>1.2){
      c.tx=2+Math.random()*(world.w-4);c.ty=2+Math.random()*(world.h-4);c.stuck=0;c.wait=Math.random()<.4?1+Math.random()*2:0;
      if(cellAt(world,c.tx,c.ty)){c.tx=c.x;c.ty=c.y}
    }
    const a=Math.atan2(c.ty-c.y,c.tx-c.x),sp=1.2*dt;c.ang=a;
    let ok=moveEnt(world,c,Math.cos(a)*sp,Math.sin(a)*sp,true);
    if(!ok)ok=moveEnt(world,c,Math.cos(a+1.2)*sp,Math.sin(a+1.2)*sp,true)||moveEnt(world,c,Math.cos(a-1.2)*sp,Math.sin(a-1.2)*sp,true);
    c.stuck=ok?0:(c.stuck||0)+dt;
  }
}

/* ---------- إيجاد الطريق ---------- */
function flowField(world,goals,opt){
  const n=world.w*world.h,dist=new Float32Array(n).fill(1e9);
  const pass=typeof opt==='number'?(b=>b.type==='gate'?opt:Infinity):(opt&&opt.pass)||(()=>Infinity);
  const heap=[];
  const push=(d,i)=>{heap.push([d,i]);let k=heap.length-1;while(k>0){const p=(k-1)>>1;if(heap[p][0]<=heap[k][0])break;[heap[p],heap[k]]=[heap[k],heap[p]];k=p}};
  const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let k=0;for(;;){let l=2*k+1,r=l+1,m=k;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===k)break;[heap[m],heap[k]]=[heap[k],heap[m]];k=m}}return top};
  for(const[x,y]of goals){const i=(y|0)*world.w+(x|0);if(i>=0&&i<n){dist[i]=0;push(0,i)}}
  while(heap.length){
    const[d,i]=pop();if(d>dist[i])continue;
    const x=i%world.w;
    for(const j of[x>0?i-1:-1,x<world.w-1?i+1:-1,i-world.w,i+world.w]){
      if(j<0||j>=n)continue;
      const c=world.grid[j];let cost=1;
      if(c){const b=c>=2?world.blocks[c-2]:null;if(!b)continue;const k=pass(b);if(!(k<1e8))continue;cost=k}
      if(d+cost<dist[j]){dist[j]=d+cost;push(dist[j],j)}
    }
  }
  return dist;
}
function followFlow(world,e,dist,dt){
  const cx=e.x|0,cy=e.y|0;let best=null,bd=dist[cy*world.w+cx];
  for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=cx+dx,ny=cy+dy;if(nx<0||ny<0||nx>=world.w||ny>=world.h)continue;const d=dist[ny*world.w+nx];if(d<bd){bd=d;best=[nx,ny]}}
  if(!best)return null;
  const b=blockAt(world,best[0],best[1]);if(b)return b;
  const tx=best[0]+.5,ty=best[1]+.5,a=Math.atan2(ty-e.y,tx-e.x);e.ang=a;
  if(!moveEnt(world,e,Math.cos(a)*e.spd*dt,Math.sin(a)*e.spd*dt))moveEnt(world,e,(cx+.5-e.x)*dt*4,(cy+.5-e.y)*dt*4);
  return null;
}
function sees(world,a,b){
  const d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.ceil(d*6);
  for(let i=1;i<n;i++)if(cellAt(world,lerp(a.x,b.x,i/n),lerp(a.y,b.y,i/n)))return false;
  return true;
}
function canHit(world,from,b){
  const tx=b.x+b.w/2,ty=b.y+b.h/2,n=Math.ceil(Math.hypot(tx-from.x,ty-from.y)*24);
  for(let i=1;i<=n;i++){const x=lerp(from.x,tx,i/n),y=lerp(from.y,ty,i/n);if(cellAt(world,x,y))return blockAt(world,x,y)===b}
  return false;
}

/* ---------- تحكم اللاعب ---------- */
const input={up:0,down:0,left:0,right:0,fire:0,alt:0,aim:null,drag:null};
function readMove(){
  return{
    f:(keys.KeyW||keys.ArrowUp||input.up)?1:(keys.KeyS||keys.ArrowDown||input.down)?-1:0,
    l:(keys.ArrowLeft||input.left)?1:0,r:(keys.ArrowRight||input.right)?1:0,
    a:keys.KeyA?1:0,d:keys.KeyD?1:0
  };
}
function drivePlayer(world,p,fp,dt){
  const m=readMove(),step=p.spd*dt;
  if(fp){
    p.ang+=((m.r?1:0)-(m.l?1:0))*2.6*dt;
    const strafe=m.d-m.a,cos=Math.cos(p.ang),sin=Math.sin(p.ang);
    return moveEnt(world,p,(cos*m.f-sin*strafe)*step,(sin*m.f+cos*strafe)*step)&&!!(m.f||strafe);
  }
  let dx=(m.r||m.d?1:0)-(m.l||m.a?1:0),dy=-m.f;
  if(dx||dy){const len=Math.hypot(dx,dy);dx/=len;dy/=len;p.ang=Math.atan2(dy,dx);moveEnt(world,p,dx*step,dy*step);return true}
  return false;
}
function aimAssist(world,p,fp){
  if(!fp&&input.aim)return Math.atan2(input.aim.y-p.y,input.aim.x-p.x);
  let best=null,bd=p.range;
  const consider=(x,y,bias,visible)=>{
    const d=Math.hypot(x-p.x,y-p.y)+bias,a=Math.atan2(y-p.y,x-p.x),off=Math.abs(Math.atan2(Math.sin(a-p.ang),Math.cos(a-p.ang)));
    if(d<bd&&(!fp||off<.16)&&visible()){bd=d;best=a}
  };
  for(const e of world.ents)if(!e.dead&&e.team>0)consider(e.x,e.y,0,()=>sees(world,p,e));
  if(best===null)for(const b of world.blocks)if(!b.dead&&b.hp!==Infinity&&b.friendly!==p.team)consider(b.x+b.w/2,b.y+b.h/2,2,()=>canHit(world,p,b));
  return best===null?p.ang:best;
}

/* ---------- الرسم من الأعلى ---------- */
function topCamera(world,w,h,focus,showAll,zoom){
  const full=Math.min(w/(world.w*TS),h/(world.h*TS));
  const base=showAll&&full>=.9?full:Math.max(full,Math.min(w,h)/(11*TS));
  const s=Math.max(.3,(showAll&&zoom?base*zoom:base)),vw=w/s,vh=h/s,ww=world.w*TS,wh=world.h*TS;
  return{s,x:vw>=ww?(ww-vw)/2:clamp(focus.x*TS-vw/2,0,ww-vw),y:vh>=wh?(wh-vh)/2:clamp(focus.y*TS-vh/2,0,wh-vh)};
}
function drawBlockLegacy(x,b,t){
  const px=b.x*TS,py=b.y*TS,w=b.w*TS,h=b.h*TS,col=bcol(b.type);
  x.fillStyle='#07060d';x.fillRect(px,py,w,h);
  if(b.type==='gate'){x.fillStyle=col;for(let i=1;i<w-1;i+=4)x.fillRect(px+i,py+1,3,h-2);x.fillStyle='#ffcc29';x.fillRect(px+1,py+h/2-1,w-2,2)}
  else{
    x.fillStyle=col;x.fillRect(px+2,py+h*.4,w-4,h*.6-2);x.fillStyle='#ffffff22';x.fillRect(px+2,py+h*.4,w-4,3);
    x.fillStyle='#07060d';x.fillRect(px+w/2-5,py+h-12,10,10);
    if(b.type==='turret'||b.type==='tower'){x.fillStyle='#b9bfd6';x.fillRect(px+1,py+h*.28,w-2,h*.16);x.fillStyle='#07060d';x.save();x.translate(px+w/2,py+h*.22);x.rotate(b.aim??-.5);x.fillRect(-3,-4,w*.55,8);x.fillStyle='#ff3d5a';x.fillRect(w*.55-5,-4,3,8);x.restore();x.fillStyle='#ffcc29';x.fillRect(px+w/2-3,py+h*.2-3,6,6)}
    else{x.fillStyle=b.type==='core'?'#ff3d5a':'#4a1530';for(let i=0;i<h*.4;i+=2)x.fillRect(px+w/2-(i/(h*.4))*w/2,py+i,(i/(h*.4))*w,2);if(b.type==='core')x.drawImage(SPR.flag,px+w/2,py-6)}
    x.fillStyle=(t*2|0)%2?'#ffcc29':'#ff8a2a';x.fillRect(px+5,py+h*.55,4,4);x.fillRect(px+w-9,py+h*.55,4,4);
  }
}
function drawBlockTop(x,b,t,opt){
  const px=b.x*TS,py=b.y*TS,w=b.w*TS,h=b.h*TS;
  if(PAINT[b.type]){
    const spr=bldSprite(b.type,b.lv||1);
    if(b.building){x.globalAlpha=.55}
    x.drawImage(spr,px,py+h-spr.height);
    x.globalAlpha=1;
    if(b.hitT>0){x.fillStyle='#ffffff66';x.fillRect(px,py+h-spr.height+4,w,spr.height-4)}
    if(b.type==='cannon'){const a=b.aim??-.6;x.save();x.translate(px+w/2,py+h-18);x.rotate(a);x.fillStyle=OUT;x.fillRect(-2,-3,12,6);x.fillStyle='#8a90a0';x.fillRect(-1,-2,10,4);x.restore()}
  }else drawBlockLegacy(x,b,t);
  if(b.hp!==Infinity&&b.hp<b.max&&b.type!=='wall'||(b.type==='wall'&&b.hp<b.max)){x.fillStyle='#000';x.fillRect(px,py-4,w,3);x.fillStyle=b.hp/b.max>.4?'#3ddc5a':'#ff3d5a';x.fillRect(px,py-4,w*b.hp/b.max,3)}
}
function drawEntTop(x,e,opt){
  const img=entImg(e),sc=(e.sc||1)*(e.kind==='brute'?1.6:(e.spr?1:1.15)),w=img.width*sc,h=img.height*sc,
    px=e.x*TS-w/2,py=e.y*TS-h+5-Math.abs(Math.sin(e.bob))*(e.kind==='civ'?1:2)-(e.fly?9:0);
  x.fillStyle='#0007';x.fillRect(e.x*TS-w*.35,e.y*TS+2,w*.7,3);
  x.save();
  if(Math.cos(e.ang)<-.1){x.translate(e.x*TS*2,0);x.scale(-1,1)}
  x.drawImage(img,px,py,w,h);
  if(e.wp&&!e.dead){
    const ws=weaponSprite(e.wp),fa=Math.cos(e.ang)<-.1?Math.PI-e.ang:e.ang;
    x.translate(e.x*TS+w*.28,py+h*.55);x.rotate(fa*.5+(e.swing>0?(1-e.swing/.15)*2.4-1.2:0));x.drawImage(ws,-2,-7);
  }
  x.restore();
  if(e.flash>0){x.fillStyle='#ffffffaa';x.fillRect(px+2,py+3,w-4,h-6)}
  if(e.frozen>0){x.fillStyle='#8fe3ff99';x.fillRect(px,py,w,h)}
  else if(e.slow>0){x.fillStyle='#8fe3ff44';x.fillRect(px,py+h*.6,w,h*.4)}
  if(e.stun>0){x.fillStyle='#ffcc29';const k=(e.bob*3|0)%3;x.fillRect(px+w/2-5+k*3,py-3,2,2);x.fillRect(px+w/2+3-k*2,py-4,2,2)}
  if(e.pilot){x.fillStyle='#ffcc29';x.fillRect(e.x*TS-2,py-9+Math.sin(world_t(e)*6)*1.5,5,3);x.fillRect(e.x*TS-1,py-6,3,2)}
  if(e.team>=0&&e.hp<e.max&&!e.dead){x.fillStyle='#000';x.fillRect(px,py-4,w,3);x.fillStyle=e.team?'#ff3d5a':'#3ddc5a';x.fillRect(px,py-4,w*Math.max(0,e.hp/e.max),3)}
}
const world_t=e=>e.bob;
function drawFx(x,world){
  for(const f of world.fx){
    const k=f.life/f.max;
    if(f.t==='ring'){x.strokeStyle=f.col;x.globalAlpha=Math.max(0,k);x.lineWidth=2;x.beginPath();x.arc(f.x*TS,f.y*TS,f.r*TS*(1.2-k*.6),0,7);x.stroke();x.globalAlpha=1}
    else if(f.t==='arc'||f.t==='spin'){
      x.fillStyle=f.col;x.globalAlpha=Math.max(0,k);
      const n=f.arc>=6?16:7,start=f.a-f.arc/2;
      for(let i=0;i<=n;i++){const a=start+f.arc*i/n,rr=f.r*TS*(.75+.25*(1-k));x.fillRect(f.x*TS+Math.cos(a)*rr-1.5,f.y*TS+Math.sin(a)*rr-1.5,3,3)}
      x.globalAlpha=1;
    }else if(f.t==='line'){x.fillStyle=f.col;x.globalAlpha=Math.max(0,k);for(let i=2;i<=f.r*TS;i+=3)x.fillRect(f.x*TS+Math.cos(f.a)*i-1,f.y*TS+Math.sin(f.a)*i-1,2,2);x.globalAlpha=1}
    else if(f.t==='zap'){x.strokeStyle=f.col;x.globalAlpha=Math.max(0,k);x.lineWidth=2;x.beginPath();x.moveTo(f.x*TS,f.y*TS);const n=5;for(let i=1;i<n;i++)x.lineTo(lerp(f.x,f.x2,i/n)*TS+(Math.random()-.5)*6,lerp(f.y,f.y2,i/n)*TS+(Math.random()-.5)*6);x.lineTo(f.x2*TS,f.y2*TS);x.stroke();x.globalAlpha=1}
  }
}
function drawTop(x,world,cam,w,h,theme,view){
  view=view||{};
  x.setTransform(1,0,0,1,0,0);x.fillStyle='#07060d';x.fillRect(0,0,w,h);
  const sx=(Math.random()-.5)*world.shake,sy=(Math.random()-.5)*world.shake;
  x.setTransform(cam.s,0,0,cam.s,Math.round((-cam.x+sx)*cam.s),Math.round((-cam.y+sy)*cam.s));
  x.imageSmoothingEnabled=false;
  const i0=Math.max(0,Math.floor(cam.x/TS)-1),i1=Math.min(world.w-1,Math.ceil((cam.x+w/cam.s)/TS)+1),j0=Math.max(0,Math.floor(cam.y/TS)-1),j1=Math.min(world.h-1,Math.ceil((cam.y+h/cam.s)/TS)+1);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
    x.fillStyle=(i+j)%2?theme.floor:theme.floor2;x.fillRect(i*TS,j*TS,TS+1,TS+1);
    if((i*7+j*13)%11===0){x.fillStyle=theme.deco;x.fillRect(i*TS+4,j*TS+9,2,3);x.fillRect(i*TS+7,j*TS+7,2,5)}
    if(world.grid[j*world.w+i]===1){x.fillStyle='#07060d';x.fillRect(i*TS,j*TS,TS,TS);x.fillStyle='#46416a';x.fillRect(i*TS+1,j*TS+1,TS-2,TS-5);x.fillStyle='#6a649a';x.fillRect(i*TS+1,j*TS+1,TS-2,3)}
  }
  if(view.under)view.under(x);
  if(view.grid){x.fillStyle='#ffffff14';for(let i=i0;i<=i1;i++)x.fillRect(i*TS,j0*TS,1,(j1-j0+1)*TS);for(let j=j0;j<=j1;j++)x.fillRect(i0*TS,j*TS,(i1-i0+1)*TS,1)}
  for(const t of world.traps){
    if(t.gone&&!t.revealed)continue;
    const show=t.vis||t.revealed||view.lens;
    if(!show&&!view.owner)continue;
    x.globalAlpha=t.gone?.35:1;x.drawImage(trapSprite(t.type,!show),t.x*TS-8,t.y*TS-8);x.globalAlpha=1;
  }
  // ترتيب العناصر حسب خط الأرض لتتداخل المباني والكيانات بشكل صحيح
  const items=[];
  for(const b of world.blocks){
    if(b.hidden&&!b.revealed&&!view.owner)continue;
    if((b.x+b.w)*TS<cam.x||b.x*TS>cam.x+w/cam.s||(b.y+b.h)*TS+20<cam.y||b.y*TS-40>cam.y+h/cam.s)continue;
    if(b.dead){items.push({y:b.y+b.h-.5,rubble:b});continue}
    items.push({y:b.y+b.h,b});
  }
  for(const e of world.ents)if(!e.dead)items.push({y:e.y,e});
  items.sort((a,b)=>a.y-b.y);
  for(const it of items){
    if(it.b)drawBlockTop(x,it.b,world.time,view);
    else if(it.e)drawEntTop(x,it.e,view);
    else{const b=it.rubble;x.fillStyle='#0008';for(let i=0;i<Math.max(3,b.w*b.h);i++)x.fillRect(b.x*TS+(i*11%(b.w*TS-3)),b.y*TS+(i*7%(b.h*TS-3)),4,3)}
  }
  for(const l of world.lobs){
    const u=l.t/l.dur,px=lerp(l.sx,l.tx,u)*TS,py=lerp(l.sy,l.ty,u)*TS-Math.sin(u*Math.PI)*42;
    x.fillStyle='#0006';x.fillRect(lerp(l.sx,l.tx,u)*TS-3,lerp(l.sy,l.ty,u)*TS,6,3);
    x.fillStyle=OUT;x.fillRect(px-3,py-3,6,6);x.fillStyle=l.col;x.fillRect(px-2,py-2,4,4);
    x.strokeStyle='#ff3d5a88';x.lineWidth=1;x.beginPath();x.arc(l.tx*TS,l.ty*TS,l.r*TS*(1-u*.4),0,7);x.stroke();
  }
  for(const s of world.shots){x.fillStyle=s.color;const z=s.size||2;x.fillRect(s.x*TS-z,s.y*TS-z,z*2,z*2);x.fillStyle='#fff';x.fillRect(s.x*TS-1,s.y*TS-1,2,2);x.fillStyle=s.color+'66';x.fillRect((s.x-s.vx*.02)*TS-1,(s.y-s.vy*.02)*TS-1,3,3)}
  drawFx(x,world);
  for(const p of world.parts){x.fillStyle=p.color;x.fillRect(p.x*TS,(p.y-p.z)*TS,p.size,p.size)}
  x.textAlign='center';x.font='bold 10px Handjet,Tahoma';
  for(const f of world.floats){x.fillStyle='#000';x.fillText(f.text,f.x*TS+1,f.y*TS+1);x.fillStyle=f.color;x.fillText(f.text,f.x*TS,f.y*TS)}
}

/* ---------- المنظور الأول (Raycasting) ---------- */
const zbuf=[];
function shadeC(hex,k){const n=parseInt(hex.slice(1),16);return`rgb(${(n>>16)*k|0},${(n>>8&255)*k|0},${(n&255)*k|0})`}
function drawFP(x,world,p,w,h,theme){
  x.setTransform(1,0,0,1,0,0);x.imageSmoothingEnabled=false;
  const sh=(Math.random()-.5)*world.shake*1.5,horizon=h/2+sh+Math.sin(p.bob)*2;
  if(world.indoor){const ce=world.indoor;x.fillStyle=shadeC(ce.wall,.55);x.fillRect(0,0,w,horizon);x.fillStyle=shadeC(ce.wall,.4);x.fillRect(0,0,w,horizon*.25)}else{
  const sky=x.createLinearGradient(0,0,0,horizon);sky.addColorStop(0,'#08061a');sky.addColorStop(1,'#5a2a6e');
  x.fillStyle=sky;x.fillRect(0,0,w,horizon)}
  if(!world.indoor){x.fillStyle='#fff8';for(let i=0;i<30;i++)x.fillRect(((i*97-p.ang*160)%w+w)%w,(i*53)%Math.max(1,horizon*.7),1,1)}
  x.fillStyle=theme.floor;x.fillRect(0,horizon,w,h-horizon);
  for(let y=1;y<h-horizon;y+=Math.max(2,y/5)){x.fillStyle='#0003';x.fillRect(0,horizon+y,w,1)}
  const dirX=Math.cos(p.ang),dirY=Math.sin(p.ang),fov=clamp(w/h*.5,.45,.9),planeX=-dirY*fov,planeY=dirX*fov,proj=w/2/fov;
  for(let col=0;col<w;col++){
    const cam=2*col/w-1,rx=dirX+planeX*cam,ry=dirY+planeY*cam;
    let mx=p.x|0,my=p.y|0,side=0;
    const ddx=Math.abs(1/rx),ddy=Math.abs(1/ry),stepX=rx<0?-1:1,stepY=ry<0?-1:1;
    let sx=(rx<0?p.x-mx:mx+1-p.x)*ddx,sy=(ry<0?p.y-my:my+1-p.y)*ddy,cell=0;
    for(let i=0;i<64&&!cell;i++){
      if(sx<sy){sx+=ddx;mx+=stepX;side=0}else{sy+=ddy;my+=stepY;side=1}
      cell=cellAt(world,mx,my);
      if(cell>=2&&world.blocks[cell-2].ghost)cell=0;
    }
    const dist=Math.max(.05,side?sy-ddy:sx-ddx);zbuf[col]=dist;
    const b=cell>=2?world.blocks[cell-2]:null,base=b?bcol(b.type):'#5b557f';
    const unit=proj/dist,tall=b?(['tower','turret','core','hall','cannon','archer','tesla'].includes(b.type)?1.7:b.type==='gate'?1:1.25):1.1;
    const bottom=horizon+unit*.5,top=bottom-unit*tall;
    let u=side?p.x+dist*rx:p.y+dist*ry;u-=Math.floor(u);
    const light=clamp(1.15-dist/16,.25,1)*(side?.75:1);
    x.fillStyle=shadeC(base,light);x.fillRect(col,top,1,bottom-top);
    x.fillStyle='#0008';
    for(let row=0;row<5;row++){const y=top+(bottom-top)*row/5;x.fillRect(col,y,1,Math.max(1,unit/50));if((u+(row%2)*.25)%.5<.04)x.fillRect(col,y,1,(bottom-top)/5)}
    if(b&&b.type==='gate'&&(u*6)%1<.35){x.fillStyle='#07060d';x.fillRect(col,top+unit*.1,1,unit*.7)}
    else if(b&&b.type!=='wall'&&b.w>1&&u>.35&&u<.65){x.fillStyle=u>.4&&u<.6?'#ffcc29':'#07060d';x.fillRect(col,top+(bottom-top)*.28,1,(bottom-top)*.18)}
  }
  const items=[];
  for(const e of world.ents)if(!e.dead&&e!==p){const img=entImg(e);items.push({x:e.x,y:e.y,img,h:(e.kind==='brute'?1.1:e.kind==='chest'?.4:e.kind==='coin'?.3:.8)*(e.sc||1),z:0,flash:e.flash,hp:e.team>0?e.hp/e.max:null})}
  for(const pr of(world.props||[]))items.push({x:pr.x,y:pr.y,img:pr.img,h:pr.h,z:0});
  for(const s of world.shots)items.push({x:s.x,y:s.y,color:s.color,h:.09,z:.35});
  for(const q of world.parts)items.push({x:q.x,y:q.y,color:q.color,h:.035*q.size/2,z:q.z});
  for(const it of items){const dx=it.x-p.x,dy=it.y-p.y;it.depth=dx*dirX+dy*dirY;it.lat=(dx*planeX+dy*planeY)/(fov*fov)}
  items.sort((a,b)=>b.depth-a.depth);
  for(const it of items){
    if(it.depth<.2)continue;
    const screen=w/2*(1+it.lat/it.depth),unit=proj/it.depth,sh2=unit*it.h,sw=it.img?sh2*it.img.width/it.img.height:sh2;
    const left=screen-sw/2,top=horizon+unit*(.5-it.z)-sh2;
    for(let col=Math.max(0,Math.ceil(left));col<Math.min(w,left+sw);col++){
      if(zbuf[col]<it.depth)continue;
      if(it.img){const tx=clamp((col-left)/sw*it.img.width|0,0,it.img.width-1);x.drawImage(it.img,tx,0,1,it.img.height,col,top,1,sh2);if(it.flash>0){x.fillStyle='#fff9';x.fillRect(col,top+sh2*.2,1,sh2*.6)}}
      else{x.fillStyle=it.color;x.fillRect(col,top,1,Math.max(1,sh2))}
    }
    if(it.hp!==null&&it.hp!==undefined&&it.hp<1&&screen>0&&screen<w&&zbuf[screen|0]>it.depth){x.fillStyle='#000';x.fillRect(left,top-4,sw,3);x.fillStyle='#ff3d5a';x.fillRect(left,top-4,sw*Math.max(0,it.hp),3)}
  }
  const gx=w/2+Math.sin(p.bob)*4,gy=h+Math.abs(Math.cos(p.bob))*3+(p.swing>0?6:0);
  if(p.wp){const ws=weaponSprite(p.wp),k=Math.max(3,h/40);x.drawImage(ws,gx-7*k,gy-14*k,14*k,14*k)}
  x.fillStyle='#f2b98a';x.fillRect(gx-24,gy-18,14,18);x.fillRect(gx+10,gy-18,14,18);
  x.fillStyle='#fff';x.fillRect(w/2-5,horizon,3,1);x.fillRect(w/2+3,horizon,3,1);x.fillRect(w/2,horizon-5,1,3);x.fillRect(w/2,horizon+3,1,3);
  const mm=Math.max(2,Math.floor(Math.min(w,h)*.24/Math.max(world.w,world.h))),ox=w-world.w*mm-4,oy=h*.17;
  x.fillStyle='#000b';x.fillRect(ox-1,oy-1,world.w*mm+2,world.h*mm+2);
  for(let j=0;j<world.h;j++)for(let i=0;i<world.w;i++){const c=world.grid[j*world.w+i];if(c){x.fillStyle=c>=2?bcol(world.blocks[c-2].type):'#6a649a';x.fillRect(ox+i*mm,oy+j*mm,mm,mm)}}
  for(const e of world.ents)if(!e.dead){x.fillStyle=e===p?'#fff':e.kind==='chest'?'#ffcc29':e.team>0?'#ff3d5a':'#2fa8ff';x.fillRect(ox+e.x*mm-1,oy+e.y*mm-1,3,3)}
  x.fillStyle='#fff';x.fillRect(ox+(p.x+dirX)*mm,oy+(p.y+dirY)*mm,2,2);
}
