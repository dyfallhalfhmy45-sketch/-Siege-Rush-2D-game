'use strict';
/* الاتصال المباشر بين لاعبين عبر PeerJS / WebRTC */
const MODE_NAMES={versus:'سباق تنافسي',coop:'سباق تعاوني',duel:'مبارزة مدافع',raid:'غارة على قريتي',majlis:'ضيافة ومجلس',tour:'جولة في القرية',tourhost:'جولة في قريتي',tourgo:'جولة في قريته',visit:'زيارة (أنت المضيف)',hosting:'استضافة (أنت الضيف)'};
/* =============== الاتصال المباشر (PeerJS / WebRTC) =============== */
const Net={
  peer:null,conn:null,info:null,gen:0,timer:null,
  me(){return{name:S.name,cc:S.cc,id:pubId(S.id),skin:S.skin,score:S.score,look:S.look,lv:S.heroLv}},
  ready(){if(typeof Peer==='undefined'){toast('تعذر تحميل مكتبة الاتصال. تحقق من الإنترنت');return false}return true},
  close(){
    this.gen++;clearTimeout(this.timer);
    const p=this.peer;this.peer=this.conn=this.info=this.guarding=null;
    if(p)setTimeout(()=>p.destroy(),300);
  },
  send(m){if(this.conn&&this.conn.open)this.conn.send(m)},
  wait(text){modal(`<h2>${text}</h2>`,[['إلغاء','red',()=>{this.close();closeModal()}]])},
  host(mode,onCode){
    if(!this.ready())return;
    this.onBusy=null;
    this.close();const gen=this.gen,code=String(10000+rand32()%90000);
    this.wait('جارٍ إنشاء الغرفة…');
    const p=this.peer=new Peer(CONFIG.ROOM_PREFIX+code);
    p.on('open',()=>{if(gen!==this.gen)return;modal(`<h2>رقم الغرفة</h2><div class="ltr" style="font-size:3rem;font-weight:800;letter-spacing:8px">${code}</div><p>${MODE_NAMES[mode]} · أرسل الرقم لصديقك وانتظر انضمامه</p>`,
      [['انسخ الرقم','blue',()=>navigator.clipboard&&navigator.clipboard.writeText(code).then(()=>toast('تم النسخ'),()=>{})],['إلغاء','red',()=>{this.close();closeModal()}]]);if(onCode)try{onCode(code)}catch(e){}});
    p.on('connection',c=>this.accept(c,mode,gen));
    p.on('error',e=>this.fail(e,gen));
  },
  join(code){
    code=String(code).replace(/\D/g,'');
    if(code.length!==5){toast('رقم الغرفة 5 أرقام');return}
    if(!this.ready())return;
    this.onBusy=null;
    this.close();const gen=this.gen;this.wait('جارٍ الاتصال…');
    const p=this.peer=new Peer();
    p.on('open',()=>{if(gen===this.gen)this.bind(p.connect(CONFIG.ROOM_PREFIX+code,{reliable:true}),gen,false)});
    p.on('error',e=>this.fail(e,gen));
    this.timer=setTimeout(()=>{if(gen===this.gen&&!race&&!arena){this.close();modal('<h2>تعذر الاتصال بالغرفة</h2><p>تأكد من الرقم. بعض شبكات الجوال تمنع الاتصال المباشر.</p>',[['حسناً','green',closeModal]])}},12000);
  },
  fail(e,gen){
    if(gen!==this.gen||race||arena)return;
    this.close();Sfx.play('error');
    modal(`<h2>خطأ في الاتصال</h2><p>${e.type==='peer-unavailable'?'لا توجد غرفة بهذا الرقم':'تعذر الوصول لخدمة الربط، حاول لاحقاً'}</p>`,[['حسناً','green',closeModal]]);
  },
  accept(c,mode,gen){
    if(gen!==this.gen||this.conn){c.on('open',()=>{c.send({t:'busy'});setTimeout(()=>c.close(),500)});return}
    this.mode=mode;this.bind(c,gen,true);
  },
  bind(c,gen,isHost){
    this.conn=c;
    c.on('open',()=>{if(gen===this.gen&&!isHost)c.send({t:'hello',p:this.me()})});
    c.on('data',m=>{if(gen===this.gen&&m&&typeof m==='object')this.onData(m,isHost)});
    c.on('close',()=>{
      if(gen!==this.gen)return;
      if(typeof TOUR!=='undefined'&&TOUR.a){toast('غادر صديقك الجولة');TOUR.end(false);return}
      if(meal&&meal.online){meal.online.remote=1;mealEnd();modal('<h2>غادر صديقك المجلس</h2>',[['حسناً','green',closeModal]]);return}
      const live=(race&&race.online&&!race.over)||(arena&&arena.online&&!arena.over);
      if(live){if(race)race.over=true;if(arena)arena.over=true;modal('<h2>انقطع الاتصال</h2><p>لن تُحتسب نتيجة هذه الجولة.</p>',[['العودة','green',()=>{closeModal();showMain('city')}]])}
      else if(!race&&!arena&&!this.guarding){this.close();modal('<h2>غادر اللاعب الآخر</h2>',[['حسناً','green',closeModal]])}
    });
  },
  cleanPeer(p){p=p||{};return{name:String(p.name||'صديق').slice(0,16),cc:country(p.cc)[0],id:ID_RE.test(p.id)?p.id:'ID-0000-KSA',skin:SKINS[p.skin]?p.skin:'blue',score:Math.floor(num(p.score,0,1e7)),look:cleanLook(p.look),lv:Math.floor(num(p.lv,1,99,1))}},
  remember(p){S.friends=[{name:p.name,cc:p.cc,id:p.id,score:p.score},...S.friends.filter(f=>f.id!==p.id)].slice(0,20);save()},
  begin(seed,mode,slot,extra,role){
    clearTimeout(this.timer);this.remember(this.info);
    if(mode==='tour'){TOUR.start(slot,role==='guest'?'guest':'host');return}
    if(mode==='majlis'){MAJ.start(slot,role==='guest'?'guest':'host');return}
    if(mode==='duel'){startDuel({seed,slot,online:true,peerName:this.info.name});return}
    if(mode==='raid'){
      if(slot){const t=extra||{},items=sanitizeItems(t.items,400),th=Math.floor(num(t.th,1,MAXLV,1));startRaid({name:this.info.name,cc:this.info.cc,owner:this.info.name,arch:'open',th,items:items.length?items:genVillage(seed,1,'open').items,civs:4,gold:Math.floor(num(t.gold,0,1e9)),iron:Math.floor(num(t.gold,0,1e9)/2),wallLv:Math.floor(num(t.wl,1,MAXLV,1)),seed,stars:2,trophies:15},{online:true,pilot:S.pilot,army:true})}
      else{this.guarding={gold:S.gold};modal(`<h2>⚔️ ${esc(this.info.name)} يغير على قريتك</h2><p>انتظر النتيجة، ولا تغلق الصفحة.</p>`,[['انسحاب','red',()=>{this.close();closeModal()}]])}
      return;
    }
    startRace({mode,seed,slot,peer:this.info});
  },
  village(){return{items:S.items.map(({t,x,y,lv})=>({t,x,y,lv})),th:hallLv(),gold:S.gold,wl:wallLvMax()}},
  onData(m,isHost){
    const busy=race||arena||this.guarding;
    if(m.t==='hello'&&!busy&&isHost){
      this.info=this.cleanPeer(m.p);
      const seed=rand32(),mode=this.mode;
      const cr=this.majRole==='guest'?'guest':'host';
      this.send({t:'start',p:this.me(),seed,mode,role:cr==='host'?'guest':'host',village:mode==='raid'?this.village():null});this.begin(seed,mode,0,null,cr);
      return;
    }
    if(m.t==='start'&&!isHost&&!busy){this.info=this.cleanPeer(m.p);this.begin(m.seed>>>0,MODE_NAMES[m.mode]?m.mode:'versus',1,m.village,m.role);return}
    if(m.t==='busy'&&!busy){if(this.onBusy)this.onBusy();else{this.close();modal('<h2>الغرفة ممتلئة</h2>',[['حسناً','green',closeModal]])}return}
    // نتيجة غارة صديق على قريتي: تُسجل مرة واحدة والمنهوب محدود بنسبة السور
    if(m.t==='raided'&&this.guarding){
      const loot=Math.floor(num(m.loot,0,Math.floor(this.guarding.gold*lootRate(wallLvMax())),0)),stars=Math.floor(num(m.stars,0,3,0));
      this.guarding=null;
      addAttack({name:this.info.name,cc:this.info.cc,loot:Math.min(loot,S.gold),stars,bot:false,seed:rand32(),th:hallLv()});
      closeModal();Sfx.play(stars?'lose':'win');showMain('city');showLog();return;
    }
    if(typeof m.t==='string'&&m.t.startsWith('tr_')){TOUR.recv(m);return}
    if(typeof m.t==='string'&&m.t.startsWith('m_')){if(meal&&meal.online)MAJ.recv(m);return}
    if(arena&&arena.online&&arena.type==='duel'){
      if(m.t==='dshot'&&!arena.over)duelShoot(arena,1-arena.me,num(m.a,5,88,45),num(m.p,60,280,150));
      else if(m.t==='dhp'){const c=arena.cannons[1-arena.me];c.hp=Math.min(c.hp,num(m.v,0,100,c.hp))}
      return;
    }
    if(!race||!race.online)return;
    const r=race,list=r.coop?r.bridges:r.rivalBridges,theirPrefix=r.opt.slot?'h':'g';
    const find=id=>[...r.bridges,...r.rivalBridges].find(b=>b.id===id);
    if(m.t==='state'&&Array.isArray(m.p)&&m.p.length===4){
      r.otherTarget=m.p.map(v=>num(v,-1000,20000));r.other.frozen=m.f?.2:0;
      if(m.done!==null&&r.otherDone===null)r.otherDone=num(m.done,0,999);
    }else if(m.t==='bridge'&&TOOLS[m.type]&&Array.isArray(m.pts)&&m.pts.length>1&&m.pts.length<60&&String(m.id).startsWith(theirPrefix)&&!find(m.id)&&list.length<80){
      const b=makeBridge(String(m.id),m.type,m.pts.map(p=>[num(p[0],-1000,20000),num(p[1],-500,1500)]));
      b.span=num(m.span,0,3000);list.push(b);Sfx.play('build');
    }else if(m.t==='brk'||m.t==='rep'){
      const b=find(m.id),i=m.i|0;
      if(b&&i>=0&&i<b.alive.length){if(m.t==='brk')breakSeg(b,i,false);else repairSeg(b,i)}
    }else if(m.t==='shot'&&SHELLS[m.k]){
      fire(m.k,num(m.x,-1000,20000),num(m.y,-1000,2000),carPose(r.other),false);
      if(!r.coop)banner('🚨 قذيفة من الخصم!',1.2);
    }else if(m.t==='end'&&!r.over){
      endRace(!!m.win,r.coop?(m.win?'وصل الفريق إلى خط النهاية!':'لم يصل الفريق في الوقت'):(m.win?'فزت على خصمك':`${r.other.name} فاز بالسباق`));
    }
  },
  // مباراة سريعة: تجرّب الغرف العامة كضيف، ثم تفتح غرفة وتنتظر، ثم تنتقل لمنافس آلي
  quick(){
    if(!this.ready()){this.botMatch();return}
    this.close();const gen=this.gen;this.wait('🔎 نبحث عن منافس…');
    const slots=[1,2,3,4].map(i=>CONFIG.ROOM_PREFIX+'public-'+i);
    const p=this.peer=new Peer();let i=0,tryTimer=null;
    const next=()=>{
      clearTimeout(tryTimer);
      if(gen!==this.gen||race||arena)return;
      if(this.conn){const old=this.conn;this.conn=null;old.removeAllListeners&&old.removeAllListeners();old.close()}
      if(i>=slots.length){p.destroy();this.hostPublic(slots,0,gen);return}
      const c=p.connect(slots[i++],{reliable:true});this.bind(c,gen,false);
      tryTimer=setTimeout(next,3000);
      c.on('open',()=>{clearTimeout(tryTimer);tryTimer=setTimeout(next,4000)});
      c.on('data',m=>{if(m&&m.t==='start')clearTimeout(tryTimer)});
    };
    this.onBusy=next;
    p.on('open',next);
    p.on('error',e=>{if(gen!==this.gen)return;if(e.type==='peer-unavailable')next();else{clearTimeout(tryTimer);this.botMatch()}});
    this.timer=setTimeout(()=>{if(gen===this.gen&&!race&&!arena){clearTimeout(tryTimer);this.botMatch()}},30000);
  },
  hostPublic(slots,i,gen){
    if(gen!==this.gen||race||arena)return;
    this.onBusy=null;
    if(i>=slots.length){this.botMatch();return}
    const p=this.peer=new Peer(slots[i]);
    p.on('connection',c=>this.accept(c,'versus',gen));
    p.on('error',e=>{if(gen!==this.gen||race||arena)return;if(e.type==='unavailable-id'){p.destroy();this.hostPublic(slots,i+1,gen)}else this.botMatch()});
  },
  botMatch(){
    this.close();this.onBusy=null;
    const bot=BOTS[rand32()%BOTS.length];
    toast(`لم نجد لاعباً. منافسك الآلي: ${bot[0]}`);
    startRace({mode:'solo',seed:rand32(),diff:'normal',botName:'🤖 '+bot[0]});
  }
};
