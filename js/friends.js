'use strict';
/* أصدقاء حقيقيون عبر Supabase: إضافة بالهوية العامة (ID-1234-KSA) وقبول وحالة اتصال ودعوات للعب.
   اللعب نفسه يبقى مباشراً بين الجهازين عبر Net (PeerJS)، والخادم يحمل الصداقات والدعوات فقط. */
const FRIEND_MODES=[['versus','🏁 سباق تنافسي'],['coop','🤝 سباق تعاوني'],['duel','💥 مبارزة مدافع'],['raid','⚔️ يغير على قريتي'],['hosting','🏠 يزورني (أنا المضيف)'],['visit','🚪 أزوره (أنا الضيف)'],['tourhost','🏡 يتجول في قريتي'],['tourgo','🚶 أتجول في قريته']];
const FR={
  list:[],err:'',loaded:false,busy:false,msg:'',pending:[],started:false,
  usable(){return CLOUD.on()&&CLOUD.ready&&!!CLOUD.uid},
  async rpc(name,args){await CLOUD.login();return CLOUD._f('/rest/v1/rpc/'+name,{method:'POST',body:JSON.stringify(args||{})})},
  view(){return tab==='more'&&moreTab==='friends'&&!$('modal').classList.contains('on')},
  async refresh(){
    if(this.busy||!CLOUD.on())return;this.busy=true;
    try{this.list=await this.rpc('friend_list');this.err=''}catch(e){this.err=cloudErr(e)}
    this.loaded=true;this.busy=false;if(this.view())render();
  },
  /* الهوية العامة فقط تُقبل: ID-1234-KSA. إن لصق اللاعب هويته الكاملة نقتطع منها الجزء العام */
  parse(t){
    t=String(t||'').trim().toUpperCase().replace(/\s+/g,'');
    const m=t.match(/^(ID-\d{4}-[A-Z]{3})(?:-[0-9A-F]{12})?$/);return m?m[1]:null;
  },
  async add(raw){
    const pid=this.parse(raw);
    if(!pid){toast('اكتب هوية صديقك مثل ID-1234-KSA');Sfx.play('error');return}
    if(pid===pubId(S.id)){toast('هذي هويتك أنت 🙂');return}
    try{
      const r=await this.rpc('friend_add',{p_public_id:pid});
      const T={sent:'📨 أُرسل الطلب. ينتظر قبول صديقك',accepted:'✅ صرتم أصدقاء',already:'موجود في قائمتك أو بانتظار القبول',no_player:'ما وجدنا لاعباً بهذه الهوية. تأكد أنه فتح اللعبة مرة وهو متصل بالإنترنت',
        ambiguous:'أكثر من لاعب بنفس الهوية العامة. اطلب منه إنشاء هوية جديدة',self:'هذي هويتك أنت',limit:'وصلت للحد الأقصى من الأصدقاء/الطلبات',bad_id:'الهوية غير صحيحة'};
      toast(T[r]||'تم');Sfx.play(r==='sent'||r==='accepted'?'gem':'error');
    }catch(e){toast(cloudErr(e));Sfx.play('error')}
    this.refresh();
  },
  async respond(fid,ok){try{await this.rpc('friend_respond',{p_fid:fid,p_accept:!!ok});toast(ok?'✅ صرتم أصدقاء':'تم الرفض')}catch(e){toast(cloudErr(e))}this.refresh()},
  async remove(fid){try{await this.rpc('friend_remove',{p_fid:fid});toast('تمت الإزالة')}catch(e){toast(cloudErr(e))}this.refresh()},
  /* ندعو: ننشئ غرفة PeerJS ثم نرسل رقمها لصديقك. هو يستلمها خلال ثوانٍ وتظهر له نافذة قبول */
  invite(fid,mode){
    if(!FRIEND_MODES.some(m=>m[0]===mode))mode='versus';
    Net.majRole=mode==='visit'||mode==='tourgo'?'guest':'host';
    Net.host(mode==='visit'||mode==='hosting'?'majlis':mode==='tourhost'||mode==='tourgo'?'tour':mode,code=>this.rpc('invite_send',{p_fid:fid,p_room:code,p_mode:mode}).then(r=>{
      toast(r==='ok'?'📨 أُرسلت الدعوة. انتظره في الغرفة':r==='rate'?'دعوات كثيرة، انتظر قليلاً':'تعذر إرسال الدعوة');
    }).catch(e=>toast(cloudErr(e))));
  },
  /* نشر نسخة من قريتك ليهاجمها لاعبون آخرون (فقط عند تفعيل CONFIG.LIVE_SEARCH) */
  async publish(){
    if(!this.usable()||!S.tut.done)return;
    try{await this.rpc('raid_publish',{p_name:S.name,p_cc:S.cc,p_th:hallLv(),p_score:S.score,p_pid:pubId(S.id),p_items:S.items.filter(i=>i.lv>=1&&IT[i.t]).map(i=>({t:i.t,x:i.x,y:i.y,lv:i.lv})),p_extra:{hl:S.heroLv,look:S.look,wl:wallLvMax(),army:Object.fromEntries(TROOP_IDS.filter(t=>S.army[t]>0).map(t=>[t,S.army[t]])),trl:S.tr&&S.tr.act||null}})}catch(e){}
  },
  board:{rows:null,at:0,busy:false},
  async loadBoard(){
    if(!this.usable()||this.board.busy||Date.now()-this.board.at<45000)return;
    this.board.busy=true;
    try{const r=await this.rpc('board_top');if(Array.isArray(r))this.board.rows=r.slice(0,50)}catch(e){}
    this.board.busy=false;this.board.at=Date.now();
    if(typeof moreTab!=='undefined'&&moreTab==='board'&&tab==='more'&&!$('modal').classList.contains('on')){const v=$('view'),st=v.scrollTop;showMain('more');$('view').scrollTop=st}
  },
  async viewVillage(k){
    if(!/^[0-9a-f]{12}$/.test(String(k)))return;
    toast('جارٍ تحميل القرية…');
    try{const r=await this.rpc('village_view',{p_k:k}),tg=snapTarget(r);if(!tg){toast('تعذر عرض القرية');return}this.profile(r,tg)}catch(e){toast(cloudErr(e))}
  },
  /* ملف اللاعب على طريقة كلاش: الشخصية، مستوى القرية، الجيش */
  profile(r,tg){
    const x=r.extra&&typeof r.extra==='object'?r.extra:{},hl=clamp(Math.floor(num(x.hl,1,99,1)),1,99),look=cleanLook(x.look);
    const army=Object.entries(x.army&&typeof x.army==='object'?x.army:{}).filter(([t])=>TROOPS[t]).map(([t,n])=>[t,Math.floor(num(n,0,999,0))]).filter(a=>a[1]>0);
    const tot=army.reduce((a,b)=>a+b[1],0),tr=TRAINER_MAP[x.trl];
    modal(`<h2>${flag(tg.cc)} ${esc(tg.name)}</h2>
      <canvas id="pfCv" width="64" height="80" style="width:96px;height:120px;image-rendering:pixelated;background:#0003;border:3px solid #000"></canvas>
      <p><b>الشخصية الرئيسية</b> · مستوى ${hl}${tr?` · 👨‍🏫 ${esc(tr.n)}`:''}</p>
      <p>🏰 مستوى القرية (القصر): <b>${tg.th}</b> · 🏆 ${fmt(Math.floor(num(r.score,0,1e7,0)))}${x.wl?` · 🧱 سور ${clamp(Math.floor(num(x.wl,1,MAXLV,1)),1,MAXLV)}`:''}</p>
      <p>⚔️ الجيش (${tot} جندي):</p>
      <p class="sub">${army.length?army.map(([t,n])=>`${n}× ${esc(TROOPS[t].n)}`).join('، '):'لم ينشر جيشه بعد'}</p>`,
      [['🏘️ شاهد القرية','blue',()=>{closeModal();scout={target:tg,lens:false};showScout()}],['إغلاق','',closeModal]]);
    const c=$('pfCv');if(c){const g=c.getContext('2d');g.imageSmoothingEnabled=false;try{const im=heroSprites(look,hl)[0];g.drawImage(im,0,0,64,80)}catch(e){}}
  },
  async beat(){try{await this.rpc('heartbeat')}catch(e){}},
  async poll(){
    if(!this.usable()||document.hidden)return;
    let inv=[];try{inv=await this.rpc('invite_poll')}catch(e){return}
    if(Array.isArray(inv))this.pending.push(...inv.filter(i=>/^\d{5}$/.test(String(i.room))&&MODE_NAMES[i.mode]));
    this.showInvite();
  },
  showInvite(){
    if(!this.pending.length||(typeof race!=='undefined'&&race)||arena||$('modal').classList.contains('on'))return;
    const i=this.pending.shift();
    Sfx.play('gem');
    const who=esc(String(i.name||'صديق').slice(0,16)),line=i.mode==='visit'?`يريد زيارتك — أنت <b>المضيف</b> 🏠`:i.mode==='hosting'?`يدعوك لزيارته — أنت <b>الضيف</b> 🙋`:i.mode==='tourhost'?`يريد التجول في قريتك 🏡 — أنت <b>المضيف</b>`:i.mode==='tourgo'?`يدعوك لتتجول في قريته 🚶 — أنت <b>الزائر</b>`:`يدعوك إلى ${MODE_NAMES[i.mode]}`;
    modal(`<h2>📨 دعوة</h2><p><b>${who}</b> ${line}</p>`,
      [['انضم','green',()=>{closeModal();Net.join(i.room)}],['لاحقاً','',closeModal]]);
  },
  start(){
    if(this.started||!CLOUD.on())return;this.started=true;
    this.beat();this.refresh();this.publish();setInterval(()=>this.publish(),300000);
    setInterval(()=>{if(!document.hidden)this.beat()},60000);
    setInterval(()=>{this.poll();if(!document.hidden&&this.view())this.refresh()},7000);
  },
  /* واجهة تبويب «أصدقاء» داخل المزيد */
  html(){
    if(!CLOUD.on())return'<div class="panel wide"><p class="sub">الأصدقاء يحتاجون ربط الخادم (Supabase).</p></div>';
    if(!this.loaded&&!this.busy&&this.usable())setTimeout(()=>this.refresh(),0);
    const mine=pubId(S.id),row=f=>{
      const dot=f.online?'<span style="color:#4cd964">●</span> متصل':'<span style="opacity:.6">○ غير متصل</span>';
      const nm=`<b>${esc(String(f.name||'لاعب').slice(0,16))}</b> ${f.cc?flag(f.cc):''} <small class="ltr">${esc(f.pid||'')}</small>`;
      if(f.rel==='in')return`<div class="panel wide mis">${nm}<span>يريد إضافتك</span><button class="btn green" data-act="frok" data-f="${esc(f.fid)}">قبول</button><button class="btn red" data-act="frno" data-f="${esc(f.fid)}">رفض</button></div>`;
      if(f.rel==='out')return`<div class="panel wide mis">${nm}<span>⏳ بانتظار القبول</span><button class="btn" data-act="frdel" data-f="${esc(f.fid)}">إلغاء</button></div>`;
      return`<div class="panel wide mis">${nm}<span>${dot} · 🏆${fmt(f.score||0)}</span><button class="btn gold" data-act="frinv2" data-f="${esc(f.fid)}" data-m="hosting">🏠 يزورني</button><button class="btn blue" data-act="frinv2" data-f="${esc(f.fid)}" data-m="visit">🚪 أزوره</button><button class="btn" data-act="frinv" data-f="${esc(f.fid)}">🎮 ادعُه</button><button class="btn" data-act="frdel" data-f="${esc(f.fid)}">إزالة</button></div>`;
    };
    const ins=this.list.filter(f=>f.rel==='in'),fr=this.list.filter(f=>f.rel==='friend'),out=this.list.filter(f=>f.rel==='out');
    return`<div class="panel wide card"><h2>🪪 هويتك للأصدقاء</h2>
      <div class="ltr" style="font-size:1.6rem;font-weight:800">${esc(mine)}</div>
      <p class="sub">أعطها لصديقك فقط. هذا الجزء العام ولا يكفي للدخول إلى حسابك.</p>
      <button class="btn" data-act="frcopy">📋 نسخ</button></div>
    <div class="panel wide card"><h2>➕ أضف صديقاً</h2>
      <input id="frId" name="friend-id" type="text" maxlength="24" placeholder="ID-1234-KSA…" class="ltr" style="text-align:center;max-width:260px" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="هوية صديقك">
      <button class="btn green" data-act="fradd">إرسال طلب</button>
      <p class="sub">يجب أن يكون صديقك فتح اللعبة مرة واحدة على الأقل وهو متصل بالإنترنت.</p></div>
    ${this.err?`<div class="panel wide"><p class="sub">⚠️ ${esc(this.err)}</p></div>`:''}
    ${ins.length?`<h2>📩 طلبات إضافة</h2>${ins.map(row).join('')}`:''}
    <div class="panel wide card"><h2>👥 أصدقائي (${fr.length})</h2>
      <div class="row"><select id="frMode" aria-label="نوع اللعب عند الدعوة">${FRIEND_MODES.map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select><button class="btn" data-act="frrefresh">🔄 تحديث</button></div></div>
    ${fr.length?fr.map(row).join(''):`<p class="sub">${this.loaded?'لا أصدقاء بعد. أضف أخاك بهويته.':'جارٍ التحميل…'}</p>`}
    ${out.length?`<h2>⏳ طلباتك المرسلة</h2>${out.map(row).join('')}`:''}`;
  }
};
const FRACT={
  fradd:()=>FR.add($('frId')&&$('frId').value),
  frok:d=>FR.respond(d.f,true),frno:d=>FR.respond(d.f,false),frdel:d=>modal('<h2>إزالة الصديق؟</h2><p class="sub">يمكنك إرسال طلب جديد لاحقاً.</p>',[['إزالة','red',()=>{closeModal();FR.remove(d.f)}],['إلغاء','',closeModal]]),
  frinv2:d=>FR.invite(d.f,d.m),
  boardv:d=>FR.viewVillage(d.k),
  frinv:d=>FR.invite(d.f,$('frMode')?$('frMode').value:'versus'),
  frrefresh:()=>{FR.loaded=false;FR.refresh()},
  frcopy:()=>{const t=pubId(S.id);navigator.clipboard&&navigator.clipboard.writeText(t).then(()=>toast('تم النسخ'),()=>toast(t))||toast(t)},
  frgo:()=>{moreTab='friends';showMain('more')}
};
