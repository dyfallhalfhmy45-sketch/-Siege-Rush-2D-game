'use strict';
/* جولة مشتركة في قرية صديق: صاحب القرية (المضيف) يبقى في قريته، والزائر يرى نسخة منها،
   وكلاهما يتحرك ويرى الآخر مباشرة. لا بناء ولا تعديل ولا جمع أثناء الجولة. */
const TOUR={
  a:null,
  role(){return this.a?this.a.role:null},
  start(slot,role){
    closeModal();if(this.a)this.end(false,true);
    const p=Net.info||{},owner=role!=='guest';
    this.a={role:owner?'owner':'visitor',name:String(p.name||'صديق').slice(0,16),look:cleanLook(p.look),lv:clamp(Math.floor(num(p.lv,1,99,1)),1,99),remote:null,tx:0,ty:0,sendT:0,saved:null,ready:false};
    showMain('city');
    if(owner){
      if(!village)startVillage();
      this.mountUi();this.addRemote(village.hero.x+1.5,village.hero.y+1);this.a.ready=true;
      Net.send({t:'tr_v',items:S.items.filter(i=>i.lv>=1&&IT[i.t]).map(i=>({t:i.t,x:i.x,y:i.y,lv:i.lv})),th:hallLv(),wl:wallLvMax()});
      toast(`🏡 ${this.a.name} يتجول في قريتك — أنت المضيف`);
    }else modal('<h2>🏡 جارٍ دخول القرية…</h2><p class="sub">ننتظر صديقك يرسل قريته</p>',[['إلغاء','red',()=>{closeModal();TOUR.end(true)}]]);
  },
  addRemote(x,y){
    const a=this.a,w=village.world,e=makeEnt('npc',x,y,{team:0,spr:heroSprites(a.look,a.lv),sc:1,r:.3,hp:1,max:1,spd:4});
    w.ents.push(e);a.remote=e;a.tx=x;a.ty=y;
  },
  /* الزائر: يبني قرية المضيف مؤقتاً */
  enter(m){
    const a=this.a;if(!a||a.ready)return;
    const items=sanitizeItems(m.items,600);if(!items.some(i=>i.t==='hall')){toast('تعذر تحميل القرية');this.end(true);return}
    const wl=clamp(Math.floor(num(m.wl,1,MAXLV,1)),1,MAXLV);
    a.saved=village;closeModal();
    const v={world:null,bw:null,zoom:1,cx:WM.W/2,cy:WM.H/2,fp:false,edit:false,tool:null,sel:null,drag:null,hero:null,path:null,flow:null,pan:null,tour:true};
    v.bw=buildWorld(items,{home:true,friendly:0,owner:true,wallLv:wl});v.world=v.bw.world;
    let hx=18,hy=17;for(let k=0;k<400&&isSolid(v.world,hx,hy,.4);k++){hx=3+Math.random()*30;hy=3+Math.random()*24}
    v.hero=makeEnt('hero',hx,hy,{team:0,spr:heroSprites(S.look,S.heroLv),wp:S.wp,r:.3,spd:4.2,ang:Math.PI/2});
    v.world.ents.push(v.hero);
    for(let i=0;i<4;i++)for(let k=0;k<30;k++){const x=3+Math.random()*30,y=3+Math.random()*24;if(!isSolid(v.world,x,y,.3)){v.world.ents.push(makeEnt('civ',x,y,{team:-1,spr:[villagerSprite(i,0),villagerSprite(i,1)],hp:30,max:30,r:.25}));break}}
    village=v;a.ready=true;this.addRemote(hx+1.5,hy+1);
    $('vView').textContent='👁 منظور أول';buildPad($('vPad'),false);
    this.mountUi();toast(`🚶 أنت في قرية ${a.name}`);Sfx.play('coin');
  },
  mountUi(){
    const s=$('scrMain');s.classList.add('touring');
    let b=$('tourBar');if(!b){b=document.createElement('div');b.id='tourBar';s.appendChild(b)}
    b.innerHTML=`<span class="tn">🏡 ${esc(this.a.name)} · ${this.a.role==='owner'?'زائر عندك':'أنت زائر'}</span>
      ${['👋','☕','😂','👍','🔥'].map(e=>`<button class="btn" data-act="tremo" data-e="${e}" aria-label="إيموجي">${e}</button>`).join('')}
      <button class="btn red" data-act="trend">🚪 مغادرة</button>`;
  },
  update(dt){
    const a=this.a;if(!a||!a.ready||!village||!a.remote)return;
    const v=village,e=a.remote,dx=a.tx-e.x,dy=a.ty-e.y,d=Math.hypot(dx,dy);
    if(d>8){e.x=a.tx;e.y=a.ty}else if(d>.05){const k=Math.min(1,dt*10);e.x+=dx*k;e.y+=dy*k;e.ang=Math.atan2(dy,dx)}
    e.bob+=dt*(d>.15?9:2);
    if(!v.world.ents.includes(e))v.world.ents.push(e);
    a.sendT-=dt;if(a.sendT<=0){a.sendT=.12;Net.send({t:'tr_p',x:+v.hero.x.toFixed(2),y:+v.hero.y.toFixed(2)})}
  },
  recv(m){
    const a=this.a;if(!a)return;
    if(m.t==='tr_v'&&a.role==='visitor')this.enter(m);
    else if(m.t==='tr_p'&&a.ready){a.tx=num(m.x,0,60,a.tx);a.ty=num(m.y,0,60,a.ty)}
    else if(m.t==='tr_e'&&a.remote&&['👋','☕','😂','👍','🔥'].includes(m.e))floatText(village.world,a.remote.x,a.remote.y-1.2,m.e,'#fff');
    else if(m.t==='tr_bye'){toast(`👋 غادر ${a.name} الجولة`);this.end(false)}
  },
  emo(e){const a=this.a;if(!a||!a.ready)return;Net.send({t:'tr_e',e});floatText(village.world,village.hero.x,village.hero.y-1.2,e,'#7cf0ff');Sfx.play('click')},
  end(notify,silent){
    const a=this.a;if(!a)return;this.a=null;
    if(notify)Net.send({t:'tr_bye'});
    if(a.remote&&village&&village.world)village.world.ents=village.world.ents.filter(e=>e!==a.remote);
    if(a.role==='visitor'&&a.saved){village=a.saved;buildPad($('vPad'),village.fp);$('vView').textContent=village.fp?'🗺 من الأعلى':'👁 منظور أول'}
    const s=$('scrMain');s.classList.remove('touring');const b=$('tourBar');if(b)b.remove();
    setTimeout(()=>Net.close(),300);
    if(!silent){closeModal();showMain('city')}
  }
};
const _drawVillageT=drawVillage;
drawVillage=function(){
  _drawVillageT();
  const a=TOUR.a,v=village;if(!a||!a.remote||!v||v.fp||!v.cam)return;
  const c=$('vcv'),x=c.getContext('2d'),cam=v.cam,g=a.remote;
  x.setTransform(cam.s,0,0,cam.s,-cam.x*cam.s,-cam.y*cam.s);x.textAlign='center';x.font='bold 8px Tahoma';
  x.fillStyle='#000';x.fillText(a.name,g.x*TS+1,g.y*TS-23);x.fillStyle='#ffcc29';x.fillText(a.name,g.x*TS,g.y*TS-24);
  x.setTransform(1,0,0,1,0,0);
};
const _updateVillageT=updateVillage;
updateVillage=function(dt){_updateVillageT(dt);TOUR.update(dt)};

const TOURACT={tremo:d=>TOUR.emo(d.e),trend:()=>TOUR.end(true)};
