'use strict';
/* طور سباق الجسور: فيزياء، بناء، عمال، مدفعية، طقس، إعادة بطيئة */
/* =============== عالم السباق =============== */
const G=1300,R=15,AXLE=54,DEATH=860,STEP=1/60,SUB=8;
let race=null;
function makeMap(seed){
  const rnd=mulberry(seed),segs=[],plats=[],rocks=[],gaps=[];
  let x=-200,y=450;
  const n=6;
  for(let i=0;i<=n;i++){
    const len=i===0?620:i===n?760:380+rnd()*260,pts=[[x,y]];
    if(i>0&&i<n){
      const steps=Math.floor((len-160)/90);
      pts.push([x+80,y]);
      for(let s=1;s<=steps;s++){y=clamp(y+(rnd()-.5)*80,340,540);pts.push([x+80+s*(len-160)/steps,y])}
    }
    pts.push([x+len,y]);
    plats.push(pts);
    if(i>=2&&i<n&&rnd()<.65){const rx=x+len*.55;rocks.push({x:rx,y:surfaceY(pts,rx)-14,r:22,alive:true})}
    x+=len;
    if(i<n){
      const w=140+rnd()*90+i*14,ny=clamp(y+(rnd()-.5)*130,340,540);
      gaps.push({x1:x,y1:y,x2:x+w,y2:ny});x+=w;y=ny;
    }
  }
  for(const p of plats){
    for(let i=1;i<p.length;i++)segs.push([p[i-1][0],p[i-1][1],p[i][0],p[i][1]]);
    segs.push([p[0][0],DEATH+200,p[0][0],p[0][1]],[p[p.length-1][0],p[p.length-1][1],p[p.length-1][0],DEATH+200]);
  }
  const finish=x-260;
  return{segs,plats,rocks,gaps,finish,end:x};
}
function surfaceY(pts,x){for(let i=1;i<pts.length;i++)if(x<=pts[i][0]){const[a,b]=[pts[i-1],pts[i]];return lerp(a[1],b[1],(x-a[0])/(b[0]-a[0]||1))}return pts[pts.length-1][1]}

/* ---------- الجسور ---------- */
function closest(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,t=clamp(((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1),0,1);return[ax+dx*t,ay+dy*t,t]}
function snapPoint(x,y,list){
  let best=null,bd=34;
  for(const s of race.map.segs){if(s[0]===s[2])continue;const[cx,cy]=closest(x,y,...s),d=Math.hypot(x-cx,y-cy);if(d<bd){bd=d;best=[cx,cy]}}
  for(const b of list)for(let i=0;i<b.nodes.length;i++){if(!(b.alive[i]||b.alive[i-1]))continue;const p=b.nodes[i],d=Math.hypot(x-p.x,y-p.y);if(d<bd){bd=d;best=[p.x,p.y]}}
  return best;
}
function resample(pts,step){
  const out=[pts[0]];let carry=0;
  for(let i=1;i<pts.length;i++){
    let[ax,ay]=pts[i-1];const[bx,by]=pts[i];let d=Math.hypot(bx-ax,by-ay);
    while(carry+d>=step){const t=(step-carry)/d;ax+=(bx-ax)*t;ay+=(by-ay)*t;out.push([ax,ay]);d=Math.hypot(bx-ax,by-ay);carry=0}
    carry+=d;
  }
  const last=pts[pts.length-1],prev=out[out.length-1];
  if(Math.hypot(last[0]-prev[0],last[1]-prev[1])>8||out.length<2)out.push(last);else out[out.length-1]=last;
  return out;
}
function pathLen(p){let l=0;for(let i=1;i<p.length;i++)l+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return l}
function makeBridge(id,type,pts){
  const nodes=pts.map(([x,y])=>({x,y,px:x,py:y,ox:x,oy:y,fix:false}));
  nodes[0].fix=true;nodes[nodes.length-1].fix=true;
  const n=nodes.length-1;
  return{id,type,nodes,alive:Array(n).fill(true),hp:Array(n).fill(TOOLS[type].hp),
    rest:nodes.slice(1).map((p,i)=>Math.hypot(p.x-nodes[i].x,p.y-nodes[i].y)),span:pathLen(pts),load:0};
}
function breakSeg(b,i,share){
  if(!b.alive[i])return;
  b.alive[i]=false;b.hp[i]=0;
  const p=b.nodes[i],q=b.nodes[i+1];
  race.debris.push({x:(p.x+q.x)/2,y:(p.y+q.y)/2,vx:(Math.random()-.5)*80,vy:-40,a:Math.atan2(q.y-p.y,q.x-p.x),va:(Math.random()-.5)*6,len:b.rest[i],color:TOOLS[b.type].color,w:TOOLS[b.type].w,life:3});
  Sfx.play('brk');
  if(share&&race.owned(b))Net.send({t:'brk',id:b.id,i});
}
function repairSeg(b,i){b.alive[i]=true;b.hp[i]=TOOLS[b.type].hp;for(const p of[b.nodes[i],b.nodes[i+1]]){p.x=p.px=p.ox;p.y=p.py=p.oy}}
function damageSeg(b,i,d,share){if(!b.alive[i])return;b.hp[i]-=d;if(b.hp[i]<=0)breakSeg(b,i,share)}
function stepRope(b,dt){
  const n=b.nodes;
  for(const p of n){if(p.fix)continue;const vx=(p.x-p.px)*.992,vy=(p.y-p.py)*.992;p.px=p.x;p.py=p.y;p.x+=vx;p.y+=vy+G*.28*dt*dt;
    p.x=lerp(p.x,p.ox,.004);p.y=lerp(p.y,p.oy,.004)}
  for(let k=0;k<8;k++)for(let i=0;i<n.length-1;i++){
    if(!b.alive[i])continue;
    const a=n[i],c=n[i+1],dx=c.x-a.x,dy=c.y-a.y,d=Math.hypot(dx,dy)||1,diff=(d-b.rest[i])/d;
    if(d<=b.rest[i])continue;
    const wa=a.fix?0:1,wc=c.fix?0:1,w=wa+wc;if(!w)continue;
    a.x+=dx*diff*wa/w;a.y+=dy*diff*wa/w;c.x-=dx*diff*wc/w;c.y-=dy*diff*wc/w;
  }
}

/* ---------- العربة ---------- */
function makeCar(x,y,skin,name){
  const w=(wx)=>({x:wx,y,px:wx,py:y,ground:false,nx:0,ny:-1});
  return{w:[w(x-AXLE/2),w(x+AXLE/2)],skin,name,input:0,frozen:0,spin:0,safe:[x,y],checkT:0,air:0,spinSum:0,lastA:0,flipT:0,done:null,falls:0,stuck:0,maxSpeed:260};
}
const carPose=c=>({x:(c.w[0].x+c.w[1].x)/2,y:(c.w[0].y+c.w[1].y)/2,a:Math.atan2(c.w[1].y-c.w[0].y,c.w[1].x-c.w[0].x),skin:c.skin,spin:c.spin,frozen:c.frozen>0,name:c.name});
function respawn(c){
  const[x,y]=c.safe;
  c.w.forEach((w,i)=>{w.x=w.px=x+(i?1:-1)*AXLE/2;w.y=w.py=y-4});
  c.air=0;c.spinSum=0;c.flipT=0;c.lastA=0;
}
function collide(w,ax,ay,bx,by,rad){
  const[cx,cy,t]=closest(w.x,w.y,ax,ay,bx,by),dx=w.x-cx,dy=w.y-cy,d=Math.hypot(dx,dy);
  if(d>=rad||d<1e-4)return null;
  return{nx:dx/d,ny:dy/d,pen:rad-d,t};
}
function contact(w,h){
  w.x+=h.nx*h.pen;w.y+=h.ny*h.pen;
  const vx=w.x-w.px,vy=w.y-w.py,vn=vx*h.nx+vy*h.ny;
  if(vn<0){w.px+=h.nx*vn;w.py+=h.ny*vn}
  if(h.ny<-.35){w.ground=true;w.nx=h.nx;w.ny=h.ny}
}
function stepCar(c,bridges,dt,wind){
  if(c.frozen>0)c.frozen-=dt;
  const input=c.frozen>0||c.done!==null?0:c.input;
  for(const w of c.w){
    let vx=(w.x-w.px)*.9995,vy=(w.y-w.py)*.9995;
    if(w.ground){
      const tx=-w.ny,ty=w.nx;
      let vt=(vx*tx+vy*ty)/dt;
      if(input){if(vt*input<c.maxSpeed){vx+=tx*input*880*dt*dt;vy+=ty*input*880*dt*dt}}
      else{const brake=c.done!==null||c.frozen>0?.9:.975;const cut=vt*(1-brake)*dt;vx-=tx*cut;vy-=ty*cut}
      if(input)vy-=ty*G*dt*dt*.55; // مساعدة المحرك في صعود المنحدرات
    }
    w.px=w.x;w.py=w.y;
    w.x+=vx+wind*dt*dt;w.y+=vy+G*dt*dt;
    w.ground=false;
  }
  const[a,b]=c.w;
  if(!a.groundPrev&&!b.groundPrev&&input){ // توجيه ميلان العربة في الهواء
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,k=input*140*dt*dt;
    a.x+=-dy/d*k;a.y+=dx/d*k;b.x-=-dy/d*k;b.y-=dx/d*k;
  }
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,f=(d-AXLE)/d/2;
  a.x+=dx*f;a.y+=dy*f;b.x-=dx*f;b.y-=dy*f;
  for(const w of c.w){
    for(const s of race.map.segs){
      if(w.x<Math.min(s[0],s[2])-R||w.x>Math.max(s[0],s[2])+R)continue;
      const h=collide(w,s[0],s[1],s[2],s[3],R);if(h)contact(w,h);
    }
    for(const br of bridges){
      const T=TOOLS[br.type];
      for(let i=0;i<br.alive.length;i++){
        if(!br.alive[i])continue;
        const p=br.nodes[i],q=br.nodes[i+1];
        if(w.x<Math.min(p.x,q.x)-R-8||w.x>Math.max(p.x,q.x)+R+8)continue;
        const h=collide(w,p.x,p.y,q.x,q.y,R+T.w/2);if(!h)continue;
        if(br.type==='rope'){
          const k=.18*h.pen;
          if(!p.fix){p.x-=h.nx*k*(1-h.t);p.y-=h.ny*k*(1-h.t)}
          if(!q.fix){q.x-=h.nx*k*(1-h.t);q.y-=h.ny*k*(1-h.t)}
          contact(w,{...h,pen:h.pen*.7});
        }else contact(w,h);
        br.load=.2;
        const over=br.span/T.span-1;
        if(over>0)damageSeg(br,br.alive.length>>1,over*(br.type==='stone'?90:300)*dt,true); // الحمل يتركز في منتصف الجسر
      }
    }
    for(const rk of race.map.rocks){
      if(!rk.alive)continue;
      const ox=w.x-rk.x,oy=w.y-rk.y,od=Math.hypot(ox,oy);
      if(od<rk.r+R&&od>.01)contact(w,{nx:ox/od,ny:oy/od,pen:rk.r+R-od});
    }
  }
  a.groundPrev=a.ground;b.groundPrev=b.ground;
  c.spin+=(b.x-b.px)/R;
}
function carStatus(c,dt,isMine){
  const p=carPose(c),grounded=c.w[0].ground||c.w[1].ground;
  let da=p.a-c.lastA;da=Math.atan2(Math.sin(da),Math.cos(da));c.lastA=p.a;
  if(!grounded){c.air+=dt;c.spinSum+=Math.abs(da)}else if(Math.abs(p.a)<1.2){c.air=0;c.spinSum=0}
  const upside=Math.cos(p.a)<-.15;
  c.flipT=upside&&Math.abs(c.w[0].x-c.w[0].px)<1.5?c.flipT+dt:0;
  c.checkT-=dt;
  if(c.checkT<=0&&c.w[0].ground&&c.w[1].ground&&Math.abs(p.a)<.5){
    const onLand=race.map.plats.some(pl=>p.x>pl[0][0]+40&&p.x<pl[pl.length-1][0]-40&&Math.abs(surfaceY(pl,p.x)-p.y)<45);
    if(onLand){c.safe=[p.x,p.y-6];c.checkT=.4}
  }
  if(p.y>DEATH||c.flipT>1.2){
    c.falls++;
    if(isMine){Sfx.play('fall');race.markFunny(1+c.air+c.spinSum)}
    respawn(c);c.frozen=.8;
  }
  if(c.done===null&&p.x>=race.map.finish){c.done=race.time;if(isMine)Sfx.play('horn')}
}

/* =============== بدء السباق ومنطقه =============== */
const cv=$('game'),ctx=cv.getContext('2d');
let view={s:1,w:800,h:600};
function resize(){
  const w=innerWidth,h=innerHeight,dpr=1/(Math.min(w,h)<500?2:2.5); // دقة منخفضة = مظهر بكسل
  cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
  view={w,h,dpr,s:Math.min(h/600,w/640)};
}
function startRace(opt){
  closeModal();Sfx.init();stopAll();resize();
  const online=opt.mode==='versus'||opt.mode==='coop',coop=opt.mode==='coop';
  const map=makeMap(opt.seed),rnd=mulberry(opt.seed^0x5eed);
  const me=makeCar(opt.slot?20:90,430,S.skin,S.name);
  const other=makeCar(opt.slot?90:20,430,opt.peer?opt.peer.skin:'blue',opt.peer?opt.peer.name:(opt.botName||'الروبوت'));
  if(opt.mode==='solo')other.maxSpeed={easy:110,normal:150,hard:200}[opt.diff||'normal'];
  const t1=14+rnd()*8,t2=44+rnd()*12,first=rnd()<.5?'wind':'quake';
  race={opt,online,coop,map,me,other,bridges:[],rivalBridges:[],debris:[],shells:[],parts:[],workers:[],
    time:0,limit:150,count:3,mat:150,tool:'wood',aim:null,cool:{iron:0,ice:0,bomb:0},unlocked:false,
    weather:null,events:[{at:t1,type:first},{at:t2,type:first==='wind'?'quake':'wind'}],windDir:rnd()<.5?-1:1,
    cam:{x:200,y:380},draw:null,shake:0,over:false,seq:0,botGap:0,botFire:25,sendT:0,
    frames:[],frameT:0,funny:null,pending:null,gas:0,back:0,otherTarget:null,otherDone:null,
    owned(b){return this.bridges.includes(b)&&b.id.startsWith(opt.slot?'g':'h')},
    markFunny(score){if(!this.funny||score>this.funny.score)this.pending={score,t:.7}}
  };
  $('scrMain').classList.remove('on');$('race').classList.add('on');keys={};
  $('banner').textContent='';buildTools();Sfx.play('click');
}
function banner(text,sec=2.5){$('banner').textContent=text;race.bannerT=sec}
function stopRace(){race=null;$('race').classList.remove('on')}
function buildTools(){
  const el=$('tools');el.innerHTML='';
  const add=(id,html,fn)=>{const b=document.createElement('button');b.className='btn';b.id=id;b.innerHTML=html;b.onclick=()=>{Sfx.init();fn()};el.appendChild(b)};
  for(const[k,t]of Object.entries(TOOLS))add('t_'+k,`${t.icon} ${t.name}<br><small>${t.cost}🧱</small>`,()=>{race.tool=k;race.aim=null;Sfx.play('click')});
  add('t_worker','👷 عامل<br><small>8🪙</small>',hireWorker);
  for(const[k,s]of Object.entries(SHELLS))if(LV().tower>=s.lv)add('s_'+k,'',()=>toggleAim(k));
}
function updateHud(){
  const left=Math.max(0,race.limit-race.time);
  $('hTime').textContent=`⏱ ${Math.floor(left/60)}:${String(Math.floor(left%60)).padStart(2,'0')}`;
  $('hMat').textContent=`🧱 ${Math.floor(race.mat)}`;$('hGold').textContent=`🪙 ${S.gold}`;
  const pos=c=>clamp(carPose(c).x/race.map.finish,0,1)*100+'%';
  $('pMe').style.left=pos(race.me);$('pRival').style.left=pos(race.other);
  $('pRival').style.background=race.coop?'#2f8fe8':'#f0543c';
  for(const k in TOOLS)$('t_'+k).classList.toggle('sel',!race.aim&&race.tool===k);
  for(const[k,s]of Object.entries(SHELLS)){
    const b=$('s_'+k);if(!b)continue;
    const c=Math.ceil(race.cool[k]);
    const html=`${s.icon} ${s.name}<br><small>${!race.unlocked?'🔒':c>0?c+'ث':'جاهزة'}</small>`;
    if(b._h!==html){b.innerHTML=html;b._h=html}
    b.disabled=!race.unlocked||c>0;b.classList.toggle('sel',race.aim===k);
  }
}
function toggleAim(k){
  if(!race.unlocked||race.cool[k]>0)return;
  race.aim=race.aim===k?null:k;race.draw=null;
  if(race.aim)banner(race.coop?'المس صخرة لتدميرها':'المس جسر الخصم أو عربته',2);
}
function finishDraw(){
  const d=race.draw;race.draw=null;if(!d)return;
  let pts=d.pts;
  if(race.tool==='ramp'||pts.length<2)pts=[pts[0],d.end];
  if(pathLen(pts)<30)return;
  const a=snapPoint(...pts[0],race.bridges),b=snapPoint(...pts[pts.length-1],race.bridges);
  if(!a&&!b){toast('ابدأ الجسر أو أنهِه عند أرض أو جسر');Sfx.play('error');return}
  if(race.tool==='rope'&&!(a&&b)){toast('الحبل يحتاج تثبيت الطرفين');Sfx.play('error');return}
  pts=pts.slice();if(a)pts[0]=a;if(b)pts[pts.length-1]=b;
  const len=pathLen(pts),cost=len/100*TOOLS[race.tool].cost;
  if(len>800){toast('الجسر طويل جداً');return}
  if(cost>race.mat){toast(`مواد البناء لا تكفي (تحتاج ${Math.ceil(cost)})`);Sfx.play('error');return}
  race.mat-=cost;
  const br=makeBridge((race.opt.slot?'g':'h')+(++race.seq),race.tool,resample(pts,30));
  if(!(a&&b))br.span*=1.8; // جسر معلق من طرف واحد أضعف
  race.bridges.push(br);Sfx.play('build');
  Net.send({t:'bridge',id:br.id,type:br.type,pts:br.nodes.map(p=>[Math.round(p.ox),Math.round(p.oy)]),span:br.span});
  if(br.span>TOOLS[br.type].span)banner('⚠️ الجسر طويل وقد ينكسر!',2);
}

/* ---------- العمال ---------- */
function hireWorker(){
  const max=1+Math.floor(LV().barracks/2);
  if(race.count>0||race.over)return;
  if(race.workers.length>=max){toast(`الحد ${max} عمال. رقِّ الثكنة للمزيد`);return}
  if(S.gold<8){toast('الذهب لا يكفي');Sfx.play('error');return}
  S.gold-=8;save();
  const p=carPose(race.me);
  race.workers.push({x:p.x-30,y:p.y,life:30,work:0,job:null,phase:Math.random()*6});
  Sfx.play('coin');banner('👷 العامل في الطريق!',1.5);
}
function nextGap(x){return race.map.gaps.find(g=>g.x2>x-20&&!bridgedGap(g,race.bridges))}
function bridgedGap(g,list){return list.some(b=>b.nodes[0]&&Math.min(b.nodes[0].ox,b.nodes[b.nodes.length-1].ox)<=g.x1+25&&Math.max(b.nodes[0].ox,b.nodes[b.nodes.length-1].ox)>=g.x2-25&&b.alive.every(Boolean))}
function findJob(x){
  for(const b of race.bridges){const i=b.alive.findIndex((v,j)=>(!v||b.hp[j]<TOOLS[b.type].hp*.6)&&Math.abs(b.nodes[j].ox-x)<600);if(i>=0)return{kind:'fix',b,i,x:b.nodes[i].ox,y:b.nodes[i].oy}}
  const g=nextGap(x);
  if(g&&g.x1-x<600&&!race.workers.some(w=>w.job&&w.job.g===g))return{kind:'build',g,x:g.x1-10,y:g.y1};
  return null;
}
function stepWorkers(dt){
  const speed=1+(LV().barracks-1)*.25,px=carPose(race.me).x;
  for(const w of race.workers){
    w.life-=dt;w.phase+=dt*14;
    if(!w.job){w.job=findJob(px);w.work=0}
    const tx=w.job?w.job.x:px-45,ty=(w.job?w.job.y:carPose(race.me).y)-8;
    const dx=tx-w.x,dist=Math.abs(dx);
    w.x+=Math.sign(dx)*Math.min(dist,230*speed*dt);w.y=lerp(w.y,ty,Math.min(1,dt*6));
    if(!w.job||dist>8)continue;
    const j=w.job;w.work+=dt*speed;
    if(Math.floor(w.work*4)!==Math.floor((w.work-dt*speed)*4))Sfx.play('build');
    if(j.kind==='fix'&&w.work>.9){
      repairSeg(j.b,j.i);Net.send({t:'rep',id:j.b.id,i:j.i});w.job=null;
    }else if(j.kind==='build'&&w.work>2.4){
      if(!bridgedGap(j.g,race.bridges)){
        const br=makeBridge((race.opt.slot?'g':'h')+(++race.seq),'wood',resample([[j.g.x1,j.g.y1],[j.g.x2,j.g.y2]],30));
        br.span=Math.min(br.span,TOOLS.wood.span*1.1);race.bridges.push(br);
        Net.send({t:'bridge',id:br.id,type:'wood',pts:br.nodes.map(p=>[Math.round(p.ox),Math.round(p.oy)]),span:br.span});
      }
      w.job=null;
    }
  }
  race.workers=race.workers.filter(w=>w.life>0);
}

/* ---------- المدفعية ---------- */
function fire(type,tx,ty,from,mine){
  race.shells.push({type,sx:from.x,sy:from.y-30,tx,ty,t:0,dur:.7,mine});
  Sfx.play('shoot');
}
function raceFire(x,y){
  const k=race.aim,sh=SHELLS[k];
  fire(k,x,y,carPose(race.me),true);
  race.cool[k]=sh.cool*(1-Math.max(0,LV().tower-3)*.15);
  race.aim=null;Net.send({t:'shot',k,x:Math.round(x),y:Math.round(y)});
}
function impact(s){
  const sh=SHELLS[s.type],{tx:x,ty:y}=s;
  const color=s.type==='ice'?'#bff3ff':'#ff9a2b';
  for(let i=0;i<30;i++){const a=Math.random()*7,v=60+Math.random()*240;race.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.4+Math.random()*.5,color:i%3?color:'#fff',r:3+Math.random()*6})}
  Sfx.play(s.type==='ice'?'ice':'boom');race.shake=Math.max(race.shake,s.type==='bomb'?22:12);
  for(let i=0;i<10;i++)race.debris.push({x,y,vx:(Math.random()-.5)*420,vy:-Math.random()*380,a:Math.random()*7,va:(Math.random()-.5)*14,len:7,w:7,color:i%2?'#ffcc29':'#6b4a32',life:1.2});
  // قذيفتي تصيب الخصم، وقذيفة الخصم تصيبني. في التعاون لا ضرر على اللاعبين.
  if(!race.coop){
    const list=s.mine?race.rivalBridges:race.bridges,car=s.mine?race.other:race.me;
    for(const b of list)for(let i=0;i<b.alive.length;i++){
      const[cx,cy]=closest(x,y,b.nodes[i].x,b.nodes[i].y,b.nodes[i+1].x,b.nodes[i+1].y);
      if(Math.hypot(cx-x,cy-y)<sh.radius)damageSeg(b,i,sh.damage*(b.type==='stone'?.7:1),false);
    }
    // في الأونلاين كل جهاز يحسب أثر القذيفة على عربته هو فقط
    if(!(race.online&&s.mine)){
      const p=carPose(car);
      if(Math.hypot(p.x-x,p.y-y)<sh.radius){
        if(s.type==='ice'){car.frozen=3;if(!s.mine)banner('🥶 تجمدت عربتك!',2)}
        else for(const w of car.w){w.py=w.y+3.2;w.px=w.x+(w.x<x?1.5:-1.5)}
      }
    }
  }
  race.map.rocks.forEach(rk=>{if(rk.alive&&s.type!=='ice'&&Math.hypot(rk.x-x,rk.y-y)<sh.radius+rk.r)rk.alive=false});
}

/* ---------- الذكاء الاصطناعي ---------- */
function stepBot(dt){
  const c=race.other,p=carPose(c),hard=race.opt.diff==='hard',easy=race.opt.diff==='easy';
  c.input=1;
  const g=race.map.gaps.find(g=>g.x2>p.x&&g.x1-p.x<140&&!bridgedGap(g,race.rivalBridges));
  if(g&&g.x1>p.x-40){
    race.botGap+=dt;
    if(p.x>g.x1-80)c.input=0;
    if(race.botGap>(easy?3.2:hard?1:2)){
      const type=hard||g.x2-g.x1>230?'stone':'wood';
      race.rivalBridges=race.rivalBridges.filter(b=>!(b.gap===g.x1));
      const br=makeBridge('b'+(++race.seq),type,resample([[g.x1,g.y1],[g.x2,g.y2]],30));br.gap=g.x1;
      race.rivalBridges.push(br);race.botGap=0;
    }
  }else race.botGap=0;
  const rock=race.map.rocks.find(r=>r.alive&&r.x>p.x&&r.x-p.x<60);
  c.stuck=Math.abs(c.w[0].x-c.w[0].px)<.03&&c.input?c.stuck+dt:0;
  if(c.stuck>1.5){ // يقفز فوق العائق إذا علق
    const jump=rock?rock.x+rock.r+50:p.x+60;
    c.w.forEach((w,i)=>{w.x=w.px=jump+(i?1:-1)*AXLE/2;w.y=w.py=p.y-45});c.stuck=0;
  }
  race.botFire-=dt;
  if(race.botFire<=0&&!easy){
    race.botFire=(hard?13:20)+Math.random()*6;
    const mp=carPose(race.me);
    if(mp.x>race.map.finish*.25&&race.me.done===null){fire(Math.random()<.45?'ice':'iron',mp.x+(Math.random()-.4)*130,mp.y+10,p,false);banner('🚨 قذيفة قادمة!',1.2)}
  }
}

/* ---------- الطقس ---------- */
function stepWeather(dt){
  const ev=race.events[0];
  if(ev&&race.time>=ev.at){
    race.events.shift();race.weather={type:ev.type,t:6};
    banner(ev.type==='wind'?'🌪️ رياح قوية!':'🌋 زلزال! الجسور الضعيفة في خطر',3);Sfx.play(ev.type);
  }
  const w=race.weather;if(!w)return 0;
  w.t-=dt;
  if(w.type==='quake'){
    race.shake=Math.max(race.shake,6);
    for(const list of[race.bridges,race.rivalBridges])for(const b of list){
      if(b.type==='stone')continue;
      const weak=b.span/TOOLS[b.type].span;
      if(weak>.75)for(let i=0;i<b.alive.length;i++)if(Math.random()<dt*.8)damageSeg(b,i,12*weak,list===race.bridges);
      if(b.type==='rope')for(const p of b.nodes)if(!p.fix)p.y+=(Math.random()-.5)*1.6;
    }
  }else if(Math.random()<dt*30){
    const c=race.cam;race.parts.push({x:c.x-race.windDir*view.w/view.s/2,y:c.y+(Math.random()-.5)*500,vx:race.windDir*500,vy:20,life:1.6,color:'#d9f2a8',r:4});
  }
  if(w.t<=0)race.weather=null;
  return w.type==='wind'?race.windDir*240:0;
}

/* ---------- الحلقة ---------- */
function update(dt){
  const r=race;
  if(r.count>0){const b=Math.ceil(r.count);r.count-=dt;$('banner').textContent=r.count>0?Math.ceil(r.count):'انطلق!';r.bannerT=1;if(Math.ceil(r.count)!==b)Sfx.play(r.count>0?'click':'horn')}
  else if(!r.over)r.time+=dt;
  if(r.bannerT>0){r.bannerT-=dt;if(r.bannerT<=0)$('banner').textContent=''}
  const go=r.count<=0;
  r.mat=Math.min(220,r.mat+dt*4);
  for(const k in r.cool)r.cool[k]=Math.max(0,r.cool[k]-dt);
  const mp=carPose(r.me);
  if(!r.unlocked&&(mp.x>r.map.finish*.25||mp.y<360&&mp.x>400)){r.unlocked=true;banner('💥 المدفعية جاهزة!',2.5);Sfx.play('horn')}
  const fwd=keys.ArrowRight||keys.KeyD||r.gas,bwd=keys.ArrowLeft||keys.KeyA||r.back;
  r.me.input=go&&!r.over?(fwd?1:bwd?-1:0):0;
  const wind=go?stepWeather(dt):0;
  if(r.opt.mode==='solo'){if(go&&!r.over)stepBot(dt);else r.other.input=0}
  const sd=dt/SUB;
  for(let i=0;i<SUB;i++){
    for(const b of r.bridges)if(b.type==='rope')stepRope(b,sd);
    for(const b of r.rivalBridges)if(b.type==='rope')stepRope(b,sd);
    stepCar(r.me,r.bridges,sd,wind);
    if(!r.online)stepCar(r.other,r.rivalBridges,sd,wind);
  }
  for(const list of[r.bridges,r.rivalBridges])for(const b of list)b.load=Math.max(0,b.load-dt);
  carStatus(r.me,dt,true);
  if(!r.online)carStatus(r.other,dt,false);
  else if(r.otherTarget){
    const t=r.otherTarget,k=Math.min(1,dt*14);
    r.other.w.forEach((w,i)=>{w.x=lerp(w.x,t[i*2],k);w.y=lerp(w.y,t[i*2+1],k);w.px=w.x;w.py=w.y});
  }
  if(go)stepWorkers(dt);
  for(const s of r.shells){s.t+=dt;if(s.t>=s.dur)impact(s)}
  r.shells=r.shells.filter(s=>s.t<s.dur);
  for(const d of r.debris){d.life-=dt;d.vy+=G*.6*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.a+=d.va*dt}
  r.debris=r.debris.filter(d=>d.life>0);
  for(const p of r.parts){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=120*dt}
  r.parts=r.parts.filter(p=>p.life>0);
  r.shake=Math.max(0,r.shake-dt*20);
  // الكاميرا
  let focus=carPose(r.me);
  if(r.aim&&!r.coop)focus=carPose(r.other);
  else if(r.aim){const rk=r.map.rocks.find(k=>k.alive&&k.x>focus.x-100);if(rk)focus=rk}
  const k=Math.min(1,dt*5);
  r.cam.x=lerp(r.cam.x,focus.x+(r.draw?r.cam.x-focus.x:view.w/view.s*.18),r.draw?0:k);
  r.cam.y=lerp(r.cam.y,clamp(focus.y-40,260,500),r.draw?0:k);
  // تسجيل لقطات الإعادة
  r.frameT+=dt;
  if(r.frameT>=1/20){r.frameT=0;r.frames.push(snapshot());if(r.frames.length>60)r.frames.shift()}
  if(r.pending){r.pending.t-=dt;if(r.pending.t<=0){r.funny={score:r.pending.score,frames:r.frames.slice(-48)};r.pending=null}}
  if(r.online){
    r.sendT-=dt;
    if(r.sendT<=0){r.sendT=.06;const w=r.me.w;Net.send({t:'state',p:[w[0].x,w[0].y,w[1].x,w[1].y].map(Math.round),f:r.me.frozen>0,done:r.me.done})}
  }
  checkEnd();
  if(!r.over)updateHud();
}
function checkEnd(){
  const r=race;if(r.over||r.count>0)return;
  const mine=r.me.done,theirs=r.online?r.otherDone:r.other.done,timeUp=r.time>=r.limit;
  if(r.coop){
    if(mine!==null&&theirs!==null)endRace(true,'وصل الفريق إلى خط النهاية!');
    else if(timeUp)endRace(false,'انتهى الوقت قبل وصول الفريق');
  }else{
    if(mine!==null&&(theirs===null||mine<=theirs))endRace(true,'وصلت أولاً!');
    else if(theirs!==null)endRace(false,`${r.other.name} وصل قبلك`);
    else if(timeUp){const a=carPose(r.me).x,b=carPose(r.other).x;endRace(false,a>b?'انتهى الوقت (كنت متقدماً)':'انتهى الوقت')}
  }
}
/* مكافأة السباق: أصغر من السابق، وبلا مكافأة للسباقات الخاطفة، وتتناقص مع تكرار السباقات خلال ساعة (ضد التكرار/الفارمنج) */
function raceFactor(r,win){
  const now=Date.now();S.rlog=(S.rlog||[]).filter(t=>now-t<36e5).slice(-20);
  if(r.time<12)return 0;                               // انتهاء فوري/غير منطقي
  if(!win&&carPose(r.me).x<r.map.finish*.2)return 0;   // خاسر لم يتحرك: لا مكافأة (يمنع الجلوس حتى انتهاء الوقت)
  return Math.max(.25,1-S.rlog.length*.15)*(r.online?.8:1);
}
function endRace(win,why){
  const r=race;if(r.over)return;                      // يمنع احتساب المكافأة مرتين (رسالة الشبكة بعد النهاية المحلية)
  r.over=true;r.aim=null;r.draw=null;
  if(r.pending)r.funny={score:r.pending.score,frames:r.frames.slice(-48)};
  const f=raceFactor(r,win);let res='لا مكافأة (سباق قصير أو بلا تقدم)';
  if(f>0){S.rlog.push(Date.now());res=award(win||r.online,(win||r.online?4.5:1.2)*f,win?Math.round(30*f):r.online?0:-10)}
  Net.send({t:'end',win:r.coop?win:!win});
  Sfx.play(win?'win':'lose');if(win)burst('🎉',20);
  setTimeout(()=>{
    if(race!==r)return;
    modal(`<h2>${win?'🏆 فوز!':'😅 حظاً أوفر'}</h2><p>${esc(why)}</p><p>${res}</p>
    ${r.funny?'<b>🎬 أطرف سقطة (بالتصوير البطيء)</b><canvas id="replay" width="240" height="135"></canvas>':'<p class="sub">لم تسقط ولا مرة، لا توجد لقطة طريفة!</p>'}`,
    [['العودة للمدينة','green',leaveRace],...(r.opt.mode==='solo'?[['جولة جديدة','blue',()=>startRace({...r.opt,seed:rand32()})]]:[])]);
    if(r.funny)playReplay(r);
  },900);
}
function leaveRace(){
  stopRace();closeModal();Net.close();showMain('city');
}
function playReplay(r){
  const c=$('replay'),x=c.getContext('2d');let t=0,prev=performance.now();
  const step=now=>{
    if(!c.isConnected)return;
    t+=Math.min(.1,(now-prev)/1000)*20*.4;prev=now;
    const f=r.funny.frames[Math.floor(t)%r.funny.frames.length];
    const mid=r.funny.frames[Math.floor(r.funny.frames.length*.6)].cars[0];
    x.setTransform(.5,0,0,.5,0,0);
    drawScene(x,f,{x:mid.x,y:clamp(mid.y,250,600),s:.75,w:480,h:270},r.map);
    x.setTransform(1,0,0,1,0,0);x.fillStyle='#f0543c';x.font='bold 20px sans-serif';x.direction='ltr';x.textAlign='left';x.fillText('● REPLAY 0.4x',10,24);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* =============== الرسم =============== */
function snapshot(){
  const br=(list,ghost)=>list.map(b=>({type:b.type,ghost,pts:b.nodes.map(p=>[p.x,p.y]),alive:b.alive.slice(),hp:b.hp.map(h=>h/TOOLS[b.type].hp)}));
  return{cars:[carPose(race.me),carPose(race.other)],bridges:[...br(race.rivalBridges,!race.coop),...br(race.bridges,false)],
    debris:race.debris.map(d=>({...d})),rocks:race.map.rocks.map(r=>({...r}))};
}
function drawCar(x,p,alpha=1){
  const sk=SKINS[p.skin]||SKINS.red;
  x.save();x.globalAlpha=alpha;x.translate(p.x,p.y);x.rotate(p.a);x.lineWidth=3;x.strokeStyle='#17324d';
  x.fillStyle=sk.body;x.beginPath();x.moveTo(-44,-4);x.lineTo(-40,-22);x.lineTo(-14,-24);x.lineTo(-6,-40);x.lineTo(18,-40);x.lineTo(28,-23);x.lineTo(44,-17);x.lineTo(44,-4);x.closePath();x.fill();x.stroke();
  x.fillStyle='#bfefff';x.beginPath();x.moveTo(-3,-36);x.lineTo(15,-36);x.lineTo(22,-24);x.lineTo(-8,-24);x.closePath();x.fill();x.stroke();
  x.fillStyle=sk.trim;x.fillRect(-38,-15,76,5);
  x.fillStyle='#fff';x.beginPath();x.arc(7,-29,5,0,7);x.fill();x.fillStyle='#17324d';x.beginPath();x.arc(9,-29,2,0,7);x.fill();
  for(const dx of[-AXLE/2,AXLE/2]){
    x.save();x.translate(dx,0);x.rotate(p.spin||0);
    x.fillStyle='#2b2f38';x.beginPath();x.arc(0,0,R,0,7);x.fill();x.stroke();
    x.fillStyle='#d7dde5';x.beginPath();x.arc(0,0,7,0,7);x.fill();
    x.beginPath();x.moveTo(-6,0);x.lineTo(6,0);x.moveTo(0,-6);x.lineTo(0,6);x.stroke();x.restore();
  }
  if(p.frozen){x.fillStyle='#bff3ffaa';x.fillRect(-50,-46,100,64);x.strokeRect(-50,-46,100,64)}
  x.restore();
}
function drawScene(x,sc,cam,map){
  const{s,w,h}=cam;
  const sky=x.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#120c2b');sky.addColorStop(1,'#5a2a6e');
  x.fillStyle=sky;x.fillRect(0,0,w,h);
  // خلفية متعددة الطبقات
  for(const[par,color,base,amp]of[[.15,'#2c2350',.62,60],[.35,'#1c2b45',.74,45]]){
    x.fillStyle=color;x.beginPath();x.moveTo(0,h);
    for(let i=0;i<=w+30;i+=30){const u=(i+cam.x*par)/130;x.lineTo(i,h*base-Math.sin(u)*amp*.6-Math.sin(u*2.3)*amp*.3)}
    x.lineTo(w,h);x.fill();
  }
  x.fillStyle='#ffffff22';
  for(let i=0;i<6;i++){const cx=((i*310-cam.x*.08)%(w+240)+w+240)%(w+240)-120,cy=40+(i*53)%130;x.beginPath();x.arc(cx,cy,22,0,7);x.arc(cx+26,cy-10,28,0,7);x.arc(cx+56,cy,20,0,7);x.fill()}
  x.save();x.translate(w/2,h/2);x.scale(s,s);x.translate(-cam.x,-cam.y);
  x.fillStyle='#ff3d5a66';x.fillRect(cam.x-w/s,DEATH-70,w/s*2,h/s+400);
  for(const p of map.plats){
    x.beginPath();x.moveTo(p[0][0],DEATH+600);for(const[px,py]of p)x.lineTo(px,py);x.lineTo(p[p.length-1][0],DEATH+600);x.closePath();
    x.fillStyle='#4a3226';x.fill();x.lineWidth=4;x.strokeStyle='#5c3a1e';x.stroke();
    x.beginPath();p.forEach(([px,py],i)=>i?x.lineTo(px,py+5):x.moveTo(px,py+5));x.lineWidth=14;x.lineCap='round';x.strokeStyle='#3ddc5a';x.stroke();
    x.fillStyle='#6b4a32';for(let u=p[0][0]+30;u<p[p.length-1][0]-20;u+=67){x.beginPath();x.arc(u,surfaceY(p,u)+45+(Math.abs(u)*7%60),6,0,7);x.fill()}
  }
  const fx=map.finish,last=map.plats[map.plats.length-1],fy=surfaceY(last,fx);
  x.fillStyle='#17324d';x.fillRect(fx-3,fy-150,6,150);
  for(let i=0;i<6;i++)for(let j=0;j<3;j++){x.fillStyle=(i+j)%2?'#17324d':'#fff';x.fillRect(fx+3+i*12,fy-150+j*12,12,12)}
  for(const rk of sc.rocks){
    if(!rk.alive)continue;
    x.fillStyle='#7d8794';x.strokeStyle='#17324d';x.lineWidth=3;x.beginPath();x.arc(rk.x,rk.y,rk.r,0,7);x.fill();x.stroke();
    x.beginPath();x.moveTo(rk.x-8,rk.y-12);x.lineTo(rk.x+2,rk.y-2);x.lineTo(rk.x-4,rk.y+10);x.stroke();
  }
  for(const b of sc.bridges){
    const T=TOOLS[b.type];x.globalAlpha=b.ghost?.45:1;x.lineCap='round';
    for(let i=0;i<b.alive.length;i++){
      if(!b.alive[i])continue;
      const[ax,ay]=b.pts[i],[bx,by]=b.pts[i+1];
      x.strokeStyle=b.ghost?'#c0392b':'#17324d';x.lineWidth=T.w+4;x.beginPath();x.moveTo(ax,ay);x.lineTo(bx,by);x.stroke();
      x.strokeStyle=b.hp[i]<.35?'#e2432f':b.hp[i]<.7?'#e9b23c':T.color;x.lineWidth=T.w;x.stroke();
      if(b.type!=='rope'){x.fillStyle='#17324d88';x.beginPath();x.arc(ax,ay,3,0,7);x.fill()}
    }
    x.globalAlpha=1;
  }
  for(const d of sc.debris){x.save();x.translate(d.x,d.y);x.rotate(d.a);x.fillStyle=d.color;x.fillRect(-d.len/2,-d.w/2,d.len,d.w);x.restore()}
  const ghostCar=sc.cars[1];
  drawCar(x,ghostCar,race&&race.coop?1:.8);drawCar(x,sc.cars[0],1);
  x.textAlign='center';x.font='bold 22px Handjet,Tahoma';x.fillStyle='#fff';
  x.fillText(ghostCar.name,ghostCar.x,ghostCar.y-55);
  x.restore();
}
function drawGame(){
  const r=race;
  ctx.setTransform(view.dpr,0,0,view.dpr,0,0);
  const sx=(Math.random()-.5)*r.shake,sy=(Math.random()-.5)*r.shake;
  const cam={x:r.cam.x+sx,y:r.cam.y+sy,s:view.s,w:view.w,h:view.h};
  drawScene(ctx,snapshot(),cam,r.map);
  ctx.save();ctx.translate(view.w/2,view.h/2);ctx.scale(view.s,view.s);ctx.translate(-cam.x,-cam.y);
  for(const w of r.workers){
    const leg=Math.sin(w.phase)*6;ctx.strokeStyle='#17324d';ctx.lineWidth=4;ctx.beginPath();
    ctx.moveTo(w.x,w.y-8);ctx.lineTo(w.x-leg,w.y+8);ctx.moveTo(w.x,w.y-8);ctx.lineTo(w.x+leg,w.y+8);ctx.stroke();
    ctx.fillStyle='#2f8fe8';ctx.fillRect(w.x-7,w.y-22,14,16);
    ctx.fillStyle='#f2c096';ctx.beginPath();ctx.arc(w.x,w.y-29,8,0,7);ctx.fill();
    ctx.fillStyle='#ffc62b';ctx.beginPath();ctx.arc(w.x,w.y-31,10,Math.PI,0);ctx.fill();ctx.lineWidth=2;ctx.stroke();
  }
  for(const s of r.shells){
    const u=s.t/s.dur,px=lerp(s.sx,s.tx,u),py=lerp(s.sy,s.ty,u)-Math.sin(u*Math.PI)*220;
    ctx.fillStyle=s.type==='ice'?'#8fe3ff':'#222';ctx.beginPath();ctx.arc(px,py,s.type==='bomb'?16:10,0,7);ctx.fill();
    ctx.strokeStyle='#e2432f';ctx.lineWidth=3;ctx.beginPath();ctx.arc(s.tx,s.ty,SHELLS[s.type].radius*(1-u*.5),0,7);ctx.stroke();
  }
  for(const p of r.parts){ctx.globalAlpha=clamp(p.life*2,0,1);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill()}
  ctx.globalAlpha=1;
  if(r.draw){
    const pts=r.tool==='ramp'?[r.draw.pts[0],r.draw.end]:r.draw.pts;
    const cost=pathLen(pts)/100*TOOLS[r.tool].cost;
    ctx.setLineDash([10,8]);ctx.lineWidth=TOOLS[r.tool].w;ctx.strokeStyle=cost>r.mat?'#e2432f':TOOLS[r.tool].color;
    ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.stroke();ctx.setLineDash([]);
    for(const e of[pts[0],pts[pts.length-1]]){const sn=snapPoint(...e,r.bridges);ctx.fillStyle=sn?'#2ecc40':'#fff';ctx.beginPath();ctx.arc(...(sn||e),8,0,7);ctx.fill()}
    ctx.fillStyle='#fff';ctx.font='bold 26px Handjet,Tahoma';ctx.textAlign='center';ctx.fillText(Math.ceil(cost)+' 🧱',r.draw.end[0],r.draw.end[1]-22);
  }
  ctx.restore();
  if(r.aim){ctx.strokeStyle='#e2432f';ctx.lineWidth=8;ctx.strokeRect(4,4,view.w-8,view.h-8)}
}
/* =============== الإدخال =============== */
function toWorld(e){const b=cv.getBoundingClientRect();return[(e.clientX-b.left-view.w/2)/view.s+race.cam.x,(e.clientY-b.top-view.h/2)/view.s+race.cam.y]}
cv.addEventListener('pointerdown',e=>{
  if(!race||race.over||race.draw)return;
  Sfx.init();const p=toWorld(e);
  if(race.aim){raceFire(...p);return}
  if(race.count>0)return;
  race.draw={id:e.pointerId,pts:[p],end:p};cv.setPointerCapture(e.pointerId);
});
cv.addEventListener('pointermove',e=>{
  if(!race||!race.draw||race.draw.id!==e.pointerId)return;
  const p=toWorld(e),d=race.draw,q=d.pts[d.pts.length-1];d.end=p;
  if(Math.hypot(p[0]-q[0],p[1]-q[1])>12&&d.pts.length<200)d.pts.push(p);
});
cv.addEventListener('pointerup',e=>{if(race&&race.draw&&race.draw.id===e.pointerId){const p=toWorld(e);race.draw.end=p;race.draw.pts.push(p);finishDraw()}});
cv.addEventListener('pointercancel',()=>{if(race)race.draw=null});
function hold(id,prop){
  const el=$(id),set=v=>e=>{e.preventDefault();Sfx.init();if(race)race[prop]=v};
  el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);set(1)(e)});
  for(const ev of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,set(0));
  el.addEventListener('contextmenu',e=>e.preventDefault());
}
hold('bGas','gas');hold('bBack','back');
function manualReset(){if(race&&!race.over&&race.count<=0&&race.me.done===null){respawn(race.me);race.me.frozen=.6;Sfx.play('click')}}
$('bFlip').onclick=manualReset;
$('btnQuit').onclick=()=>{if(!race||race.over)return;modal('<h2>مغادرة السباق؟</h2>',[['غادر','red',leaveRace],['أكمل','green',closeModal]])};
addEventListener('keydown',e=>{
  if(!race)return;
  const i=['Digit1','Digit2','Digit3','Digit4'].indexOf(e.code);
  if(i>=0){race.tool=Object.keys(TOOLS)[i];race.aim=null}
  if(e.code==='KeyR')manualReset();
  if(e.code==='KeyW')hireWorker();
  if(e.code==='Escape')race.aim=null;
});
