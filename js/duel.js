'use strict';
/* مبارزة المدافع السريعة: أرض بكسل تتفجر، رياح، تصويب بالسحب */
const DW=320,DH=180,DG=170;
function startDuel(opt={}){
  const seed=opt.seed??rand32(),rnd=mulberry(seed),ground=[];
  const a1=rnd()*6,a2=rnd()*6,hill=20+rnd()*35;
  for(let x=0;x<DW;x++)ground.push(clamp(135-Math.sin(x/37+a1)*10-Math.sin(x/17+a2)*5-Math.exp(-(((x-160)/38)**2))*hill,60,165));
  const mk=(x,dir)=>({x,hp:100,angle:45,power:170,cool:0,dir,flash:0});
  openArena({type:'duel',ground,cannons:[mk(30,1),mk(290,-1)],me:opt.slot||0,online:!!opt.online,diff:opt.diff||'normal',
    names:opt.slot?[opt.peerName||'الخصم',S.name]:[S.name,opt.peerName||'🤖 المدفعي'],
    shells:[],parts:[],wind:(rnd()-.5)*30,shake:0,aiT:2,aiError:opt.diff==='easy'?45:opt.diff==='hard'?14:26,drag:null,time:90,hpT:0,
    intro:'اسحب في الاتجاه المطلوب ثم أفلت للإطلاق',count:1,fp:false,opt});
}
const cannonY=(a,c)=>a.ground[c.x|0]-5;
function duelShoot(a,i,angle,power){
  const c=a.cannons[i],rad=angle*Math.PI/180;
  a.shells.push({owner:i,x:c.x+Math.cos(rad)*9*c.dir,y:cannonY(a,c)-Math.sin(rad)*9,vx:Math.cos(rad)*power*c.dir,vy:-Math.sin(rad)*power,trail:[]});
  c.angle=angle;c.power=power;c.flash=.15;a.shake=Math.max(a.shake,2);Sfx.play('shoot');
}
function myShot(){
  const a=arena;if(!a||a.type!=='duel'||a.over||a.count>0)return;
  const c=a.cannons[a.me];if(c.cool>0)return;
  c.cool=1.1;duelShoot(a,a.me,c.angle,c.power);
  Net.send({t:'dshot',a:c.angle,p:c.power});
}
function duelPoint(e){const c=$('acv'),r=c.getBoundingClientRect(),k=Math.min(r.width/DW,r.height/DH);return{x:(e.clientX-r.left-(r.width-DW*k)/2)/k,y:(e.clientY-r.top-(r.height-DH*k)/2)/k}}
function duelAim(a){
  const c=a.cannons[a.me],d=a.drag,dx=(d.now.x-d.from.x)*c.dir,dy=d.from.y-d.now.y,len=Math.hypot(dx,dy);
  if(len<6)return;
  c.angle=clamp(Math.atan2(dy,dx)*180/Math.PI,5,88);c.power=clamp(60+len*2,60,280);
}
function duelDown(e){const a=arena,p=duelPoint(e);if(!a.drag)a.drag={id:e.pointerId,from:p,now:p}}
function duelMove(e){const a=arena;if(a.drag&&a.drag.id===e.pointerId){a.drag.now=duelPoint(e);duelAim(a)}}
function duelUp(e){const a=arena;if(a.drag&&a.drag.id===e.pointerId){duelMove(e);a.drag=null;myShot()}}
function crater(a,x,y,r){
  for(let i=Math.max(0,x-r|0);i<Math.min(DW,x+r);i++){
    const depth=Math.sqrt(Math.max(0,r*r-(i-x)**2));
    if(a.ground[i]<y+depth&&a.ground[i]>y-depth-12)a.ground[i]=Math.min(DH-6,Math.max(a.ground[i],y+depth*.7));
  }
}
function duelExplode(a,s){
  crater(a,s.x,s.y,13);a.shake=9;Sfx.play('boom');
  for(let i=0;i<45;i++){const g=Math.random()*7,v=20+Math.random()*90;a.parts.push({x:s.x,y:s.y,vx:Math.cos(g)*v,vy:Math.sin(g)*v-40,life:.3+Math.random()*.7,color:['#ffcc29','#ff3d5a','#fff','#6b4a32'][i%4],size:i%5?2:3})}
  a.cannons.forEach((c,i)=>{
    // في الأونلاين كل جهاز يحسب ضرر مدفعه فقط ثم يرسله
    if(a.online&&i!==a.me)return;
    const d=Math.hypot(c.x-s.x,cannonY(a,c)-s.y);
    if(d<24){c.hp=Math.max(0,c.hp-Math.round(34*(1-d/36)));c.flash=.3;Sfx.play('hit')}
  });
  if(a.online)Net.send({t:'dhp',v:a.cannons[a.me].hp});
}
/* يحاكي مسار قذيفة ليختار الخصم الآلي أفضل قوة */
function predict(a,i,angle,power){
  const c=a.cannons[i],rad=angle*Math.PI/180;
  let x=c.x,y=cannonY(a,c)-6,vx=Math.cos(rad)*power*c.dir,vy=-Math.sin(rad)*power;
  for(let t=0;t<6;t+=.03){
    vx+=a.wind*.03;vy+=DG*.03;x+=vx*.03;y+=vy*.03;
    if(x<0||x>=DW)break;
    if(y>=a.ground[x|0])break;
  }
  return x;
}
function duelAI(a){
  const goal=a.cannons[0].x+(Math.random()-.5)*2*a.aiError;
  let best=null;
  for(const angle of[45,55,65,75])for(let power=90;power<=280;power+=5){
    const miss=Math.abs(predict(a,1,angle,power)-goal);
    if(!best||miss<best.miss)best={miss,angle,power};
  }
  duelShoot(a,1,best.angle,best.power);
  a.aiError=Math.max(6,a.aiError*.85);
}
function endDuel(){
  const a=arena,mine=a.cannons[a.me].hp,theirs=a.cannons[1-a.me].hp,win=mine>theirs,draw=mine===theirs;
  Net.send({t:'dhp',v:mine}); // آخر قيمة حتى تنتهي الجولة عند الطرفين
  const text=award(win||a.online,win||a.online?10:3,win?22:draw||a.online?0:-8);
  const again=a.online?null:()=>startDuel({diff:a.diff});
  finishArena(win,win?'🏆 دمرت مدفع الخصم!':draw?'🤝 تعادل':'💥 تحطم مدفعك',text,again);
}
function updateDuel(dt){
  const a=arena;
  const live=tickArenaCommon(dt);
  const c=a.cannons[a.me];
  if(live&&!a.over){
    a.time-=dt;
    const turn=(keys.ArrowUp||keys.KeyW?1:0)-(keys.ArrowDown||keys.KeyS?1:0),force=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0);
    c.angle=clamp(c.angle+turn*50*dt,5,88);c.power=clamp(c.power+force*c.dir*90*dt,60,280);
    if(keys.Space)myShot();
    if(!a.online){a.aiT-=dt;if(a.aiT<=0){a.aiT=a.diff==='hard'?1.7:a.diff==='easy'?3.2:2.3;duelAI(a)}}
  }
  for(const k of a.cannons){k.cool=Math.max(0,k.cool-dt);k.flash=Math.max(0,k.flash-dt)}
  for(const s of a.shells){
    for(let i=0;i<3&&!s.dead;i++){
      const h=dt/3;s.vx+=a.wind*h;s.vy+=DG*h;s.x+=s.vx*h;s.y+=s.vy*h;
      const hitCannon=a.cannons.some((k,n)=>n!==s.owner&&Math.hypot(k.x-s.x,cannonY(a,k)-s.y)<7);
      if(s.x<-20||s.x>DW+20||s.y>DH)s.dead=true;
      else if(hitCannon||(s.x>=0&&s.x<DW&&s.y>=a.ground[s.x|0])){s.dead=true;duelExplode(a,s)}
    }
    s.trail.push([s.x,s.y]);if(s.trail.length>12)s.trail.shift();
  }
  a.shells=a.shells.filter(s=>!s.dead);
  for(const p of a.parts){p.life-=dt;p.vy+=DG*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}
  a.parts=a.parts.filter(p=>p.life>0);
  a.shake=Math.max(0,a.shake-dt*25);
  if(a.online&&!a.over){a.hpT-=dt;if(a.hpT<=0){a.hpT=.5;Net.send({t:'dhp',v:c.hp})}}
  if(!a.over&&(a.cannons.some(k=>k.hp<=0)||a.time<=0))endDuel();
  $('aStat').textContent=`⏱ ${Math.max(0,Math.ceil(a.time))} · 🌬️ ${a.wind>0?'→':'←'} ${Math.abs(a.wind).toFixed(0)}`;
  $('aInfo').textContent=`📐 ${Math.round(c.angle)}° · ⚡ ${Math.round(c.power)}`;
}
function drawDuel(){
  const a=arena,cv2=$('acv'),W=cv2.clientWidth||innerWidth,H=cv2.clientHeight||innerHeight;
  const k=Math.min(W/DW,H/DH),cw=Math.round(W/k),ch=Math.round(H/k);
  if(cv2.width!==cw||cv2.height!==ch){cv2.width=cw;cv2.height=ch}
  const x=cv2.getContext('2d'),ox=Math.round((cw-DW)/2),oy=Math.round((ch-DH)/2);
  x.setTransform(1,0,0,1,0,0);
  const sky=x.createLinearGradient(0,0,0,ch);sky.addColorStop(0,'#08061a');sky.addColorStop(1,'#6e2a55');x.fillStyle=sky;x.fillRect(0,0,cw,ch);
  x.fillStyle='#fff9';for(let i=0;i<60;i++)x.fillRect((i*83)%cw,(i*47)%(ch*.7),1,1);
  x.translate(ox+Math.round((Math.random()-.5)*a.shake),oy+Math.round((Math.random()-.5)*a.shake));
  x.fillStyle='#fde8a8';x.beginPath();x.arc(250,32,11,0,7);x.fill();
  for(let i=-ox;i<DW+ox;i++){
    const g=Math.round(a.ground[clamp(i,0,DW-1)]);
    x.fillStyle='#4a3226';x.fillRect(i,g,1,ch);x.fillStyle='#3ddc5a';x.fillRect(i,g,1,3);
    if((i*13)%17===0){x.fillStyle='#6b4a32';x.fillRect(i,g+10+(i*7%20+20)%20,2,2)}
  }
  a.cannons.forEach((c,i)=>{
    const y=Math.round(cannonY(a,c));
    x.save();x.translate(c.x,y);x.scale(c.dir,1);x.rotate(-c.angle*Math.PI/180);x.fillStyle='#07060d';x.fillRect(-1,-3,14,6);x.fillStyle='#b9bfd6';x.fillRect(0,-2,11,4);
    if(c.flash>0){x.fillStyle='#ffcc29';x.fillRect(12,-4,6,8)}x.restore();
    x.fillStyle='#07060d';x.fillRect(c.x-8,y-1,16,8);x.fillStyle=i===a.me?'#2fa8ff':'#ff3d5a';x.fillRect(c.x-7,y,14,6);
    x.fillStyle='#000';x.fillRect(c.x-15,y-24,30,5);x.fillStyle=c.hp>35?'#3ddc5a':'#ff3d5a';x.fillRect(c.x-14,y-23,28*c.hp/100,3);
    x.fillStyle='#fff';x.font='9px Handjet,Tahoma';x.textAlign='center';x.fillText(a.names[i],c.x,y-28);
  });
  const me=a.cannons[a.me];
  if(!a.over){
    // بداية المسار المتوقع فقط، للمساعدة دون إلغاء التحدي
    const rad=me.angle*Math.PI/180;let px=me.x,py=cannonY(a,me),vx=Math.cos(rad)*me.power*me.dir,vy=-Math.sin(rad)*me.power;
    x.fillStyle='#fff';for(let i=1;i<=24;i++){vx+=a.wind*.02;vy+=DG*.02;px+=vx*.02;py+=vy*.02;if(i%3===0)x.fillRect(px|0,py|0,1,1)}
    x.fillStyle=me.cool>0?'#ff3d5a':'#3ddc5a';x.fillRect(me.x-8,cannonY(a,me)+9,16*(1-me.cool/1.1),2);
  }
  for(const s of a.shells){
    s.trail.forEach(([tx,ty],i)=>{x.fillStyle=`rgba(255,138,42,${i/s.trail.length})`;x.fillRect(tx-1,ty-1,2,2)});
    x.fillStyle='#fff';x.fillRect(s.x-2,s.y-2,4,4);x.fillStyle='#ffcc29';x.fillRect(s.x-1,s.y-1,2,2);
  }
  for(const p of a.parts){x.fillStyle=p.color;x.fillRect(p.x,p.y,p.size,p.size)}
}
