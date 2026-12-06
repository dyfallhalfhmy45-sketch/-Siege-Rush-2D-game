'use strict';
/* التشغيل: التنقل، الأزرار، لوحة المفاتيح، الحلقة الرئيسية */
function stopAll(){
  if(typeof meal!=='undefined'&&meal){cancelAnimationFrame(meal.raf);meal=null;$('meal').classList.remove('on')}if(typeof room!=='undefined'&&room){room=null}$('room').style.display='none';$('remote').classList.remove('on');
  if(typeof race!=='undefined'&&race)stopRace();
  if(arena)stopArena();
  village=null;$('village').style.display='none';
}
function render(){
  if(!S)return;
  topBar();
  const city=tab==='city';
  $('view').style.display=city?'none':'';
  $('village').style.display=city?'block':'';
  if(city){if(!village)startVillage();tickCity()}
  else{village=null;$('view').innerHTML={play:viewPlay,army:viewArmy,shop:viewShop,more:viewMore,look:viewLook}[tab]();$('view').scrollTop=0}
  document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('sel',b.dataset.tab===tab||(tab==='look'&&b.dataset.tab==='army')));
  document.querySelectorAll('canvas[data-skin]').forEach(c=>{const x=c.getContext('2d');x.setTransform(.5,0,0,.5,0,0);drawCar(x,{x:75,y:50,a:0,skin:c.dataset.skin,spin:0},1)});
}
function showStart(){stopAll();$('scrStart').classList.add('on');$('scrMain').classList.remove('on')}
function showMain(t){tab=t||tab;stopAll();$('scrStart').classList.remove('on');$('scrMain').classList.add('on');render()}

/* استرجاع الهوية بالرقم أو بملف .json في نافذة واحدة */
async function applyRecoveredIdentity(data) {
  if (!data || typeof data !== 'object') throw new Error('بيانات الهوية غير صالحة');
  if (typeof sanitizeSave === 'function') {
    S = sanitizeSave(data);
  } else {
    S = Object.assign(S || {}, data);
  }
  S.exported = true;
  save();
  if (typeof CLOUD !== 'undefined' && CLOUD && CLOUD.on()) {
    try {
      await CLOUD.login();
      await CLOUD.saveProgress();
      await CLOUD.claim();
      await CLOUD.refreshWallet();
    } catch (e) {
      console.warn('sync after recover:', e);
    }
  }
  closeModal();
  if (typeof topBar === 'function') topBar();
  showMain('city');
  if (typeof render === 'function') render();
  Sfx.play('gem');
  toast('✅ تم استرجاع الهوية بنجاح');
}

function openUnifiedRecoveryModal() {
  modal(
    `<h2>استرجاع الهوية</h2>
     <p class="sub">أدخل رقم الهوية (مثال: <span class="ltr">ID-2160-KSA-664EE54F16D6</span>) أو اختر ملف حفظ <span class="ltr">.json</span></p>
     <input id="recIdInput" type="text" placeholder="اكتب رقم الهوية أو كود JSON هنا" class="ltr" style="width:100%;margin-bottom:10px">
     <div id="recStatus" class="sub" style="min-height:20px"></div>`,
    [
      ['✓ استرجاع', 'green', async () => {
        const st = $('recStatus');
        const val = ($('recIdInput') && $('recIdInput').value || '').trim();
        if (st) st.textContent = '⏳ جاري البحث والاسترجاع...';
        try {
          if (typeof CLOUD !== 'undefined' && CLOUD && typeof CLOUD.recoverIdentity === 'function') {
            const d = await CLOUD.recoverIdentity({ inputValue: val });
            if (!d) throw new Error('لم يتم العثور على هوية بهذا الرقم');
            await applyRecoveredIdentity(d);
          } else if (typeof restoreId === 'function') {
            const d = await restoreId(val);
            if (!d) throw new Error('لم يتم العثور على هوية بهذا الرقم');
            await applyRecoveredIdentity(d);
          } else {
            throw new Error('دالة الاسترجاع غير متاحة');
          }
        } catch (err) {
          if (st) st.textContent = '❌ ' + (err && err.message ? err.message : 'تعذر الاسترجاع');
          Sfx.play('error');
        }
      }],
      ['📂 اختيار ملف', 'blue', () => {
        const f = $('file');
        if (f) f.click();
      }],
      ['إلغاء', '', closeModal]
    ]
  );
}

const ACTIONS={
  ...VACT,...TUTACT,...ROOMACT,...SOCACT,
  import:openUnifiedRecoveryModal,savecode:saveCode,copyid:copyId,export:exportSave,
  mute:()=>{S.mute=!S.mute;save();topBar()},
  buy:d=>buy(d.k),skin:d=>chooseSkin(d.k),shoptab:d=>{shopTab=d.k;render()},moretab:d=>{moreTab=d.k;render()},
  deal:d=>dealBuy(d.k),buywp:d=>buyWeapon(d.w),buychest:d=>buyChest(d.k),
  train:d=>trainTroop(d.t,+d.n),tup:d=>upTroop(d.t),heroup:upHero,rushlab:rushLab,legal:d=>showLegal(d.k),setwp:d=>{S.wp=d.w;save();render()},
  look:()=>showMain('look'),lookc:d=>{S.look[d.k]=+d.i;save();render()},lookg:d=>{const L=S.look;L.g=d.g;
    if(d.g==='f'){if(['bald','buzz','short','spiky','mohawk'].includes(L.hair))L.hair='long';if(L.top==='tee')L.top='blouse';if(L.bottom==='jeans'||L.bottom==='shorts')L.bottom='skirt'}
    else{if(['long','pony','bob','braid','bun'].includes(L.hair))L.hair='short';if(L.top==='blouse'||L.top==='dress')L.top='tee';if(L.bottom==='skirt')L.bottom='jeans'}
    save();render()},lookitem:d=>wearItem(d.c,d.id),
  claimm:d=>claimMission(+d.i),daily:claimDaily,openchest:d=>openChest(+d.i),
  global:()=>{boardLocal=false;render()},local:()=>{boardLocal=true;render()},
  reset:()=>modal('<h2>هوية جديدة؟</h2><p>ستُحذف بياناتك من هذا الجهاز. صدّر ملف الحفظ أولاً.</p>',[['احذف','red',()=>{try{localStorage.removeItem(CONFIG.SAVE_KEY);localStorage.removeItem(CONFIG.OLD_KEY)}catch(e){}S=null;closeModal();showStart()}],['إلغاء','',closeModal]]),
  solo:d=>startRace({mode:'solo',seed:rand32(),diff:d.d}),
  siege:startSiege,duel:d=>startDuel({diff:d.d}),breach:startBreach,raid:()=>findRaid(true),survive:()=>startSurvive(),range:()=>startRange(),corridor:()=>startCorridor(),boss:()=>startBoss(),heist:()=>startHeist(),puzzle:startPuzzleRoom,
  log:showLog,revenge:d=>revenge(+d.i),
  host:()=>Net.host($('roomMode').value),join:()=>Net.join($('roomCode').value),quick:()=>Net.quick()
};
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act],[data-tab]');if(!el||el.disabled)return;if(el.tagName==='A'&&!el.target)e.preventDefault();
  Sfx.init();Sfx.play('click');
  if(el.dataset.more)moreTab=el.dataset.more;
  if(el.dataset.tab)showMain(el.dataset.tab);else if(ACTIONS[el.dataset.act])ACTIONS[el.dataset.act](el.dataset);
});
addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT'||$('modal').classList.contains('on'))return;
  keys[e.code]=true;
  if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();
  if(e.code==='KeyV'&&!e.repeat){if(arena)toggleArenaView();else if(village)toggleVillageView()}
  if(e.code==='KeyQ'&&!e.repeat&&arena&&arena.type==='raid')cycleWeapon();
  if(e.code==='KeyE'&&village&&!arena&&village.fp)fpInteract();
  if(room&&room.fp&&e.code==='KeyE'&&!e.repeat)fpRoomInteract();
  if(room&&e.code==='KeyV'&&!e.repeat)toggleRoomView();
  if(room&&room.watch){if(e.code==='ArrowRight')tvCh(1);if(e.code==='ArrowLeft')tvCh(-1)}
});
addEventListener('keyup',e=>{keys[e.code]=false});
addEventListener('blur',resetInput);
addEventListener('resize',()=>{if(typeof race!=='undefined'&&race)resize()});
$('inCountry').innerHTML=COUNTRIES.map(c=>`<option value="${c[0]}">${flag(c[0])} ${c[2]}</option>`).join('');
$('btnCreate').onclick=()=>{
  const name=$('inName').value.trim();
  if(!name){toast('اكتب اسمك أولاً');return}
  Sfx.init();S=createPlayer(name,$('inCountry').value);save();Sfx.play('gem');
  modal('<h2>صدرت هويتك!</h2>'+idCardHtml()+'<p class="sub">احفظ رقمها، فكل تقدمك مرتبط بها.</p>',[['ادخل القرية','green',()=>{closeModal();showMain('city');tutStart()}]]);
};
if($('file')){
  $('file').onchange=async e=>{
    const file=e.target.files&&e.target.files[0];
    e.target.value='';
    if(!file)return;
    const st=$('recStatus');
    if(st)st.textContent='⏳ جاري قراءة الملف...';
    try{
      if(typeof CLOUD!=='undefined'&&CLOUD&&typeof CLOUD.recoverIdentity==='function'){
        const d=await CLOUD.recoverIdentity({file});
        await applyRecoveredIdentity(d);
      }else if(typeof importSave==='function'){
        await importSave(file);
        closeModal();
        toast('✅ تم استيراد الملف بنجاح');
      }
    }catch(err){
      if(st)st.textContent='❌ '+(err&&err.message?err.message:'ملف غير صالح');
      Sfx.play('error');
    }
  };
}
$('vView').onclick=()=>{Sfx.init();Sfx.play('click');toggleVillageView()};
$('aQuit').onclick=()=>{
  if(!arena||arena.over)return;
  const raid=arena.type==='raid';
  modal('<h2>مغادرة المعركة؟</h2>',[['غادر','red',()=>{closeModal();if(raid&&arena&&!arena.over)endRaid();else leaveArena()}],['أكمل','green',closeModal]]);
};
villagePointer();arenaPointer();roomPointer();

let last=performance.now(),acc=0;
const UPDATE={siege:updateSiege,raid:updateRaid,breach:updateBreach,duel:updateDuel,survive:updateSurvive,range:updateRange,corridor:updateCorridor,boss:updateBoss,heist:updateHeist,visit:updateVisit};
function loop(now){
  requestAnimationFrame(loop);
  acc+=Math.min(.1,(now-last)/1000);last=now;
  const paused=$('modal').classList.contains('on')&&!((race&&race.online)||(arena&&arena.online));
  while(acc>=STEP){
    acc-=STEP;
    if(race){if(!paused||race.over)update(STEP)}
    else if(arena){if(!paused||arena.over)UPDATE[arena.type](STEP)}
    else if(room){if(!paused)updateRoom(STEP)}
    else if(village&&!paused&&$('scrMain').classList.contains('on'))updateVillage(STEP);
  }
  if(race)drawGame();
  else if(arena)drawArena();
  else if(room)drawRoom();
  else if(village&&$('scrMain').classList.contains('on'))drawVillage();
}
S=load();
if(S&&/^ID-\d{4}-[A-Z]{3}$/.test(S.id)){S.id+='-'+secretHex(12);save()}   /* ترقية الهويات القديمة تلقائياً: لا يضيع التقدم */
if(S){
  finishBuilds();finishLab();
  const attack=offlineAttack();
  showMain('city');
  if(attack)modal(`<h2>🚨 هوجمت قريتك أثناء غيابك</h2><p>🤖 ${esc(attack.name)} ${attack.loot?`نهب ${fmt(attack.loot)} ذهباً`:'لم ينجح في نهب شيء'}</p><p class="sub">لديك الآن درع 30 دقيقة</p>`,[['حسناً','green',closeModal]]);
  else if(!S.tut.done)tutStart();
  else if(!S.exported)toast('⚠️ لم تصدّر هويتك بعد. من «المزيد» ← هويتي');
}else showStart();
setInterval(()=>{if(S)tickCity()},500);
setInterval(()=>{if(S&&!document.hidden)save()},20000);
requestAnimationFrame(loop);
/* PWA: تسجيل عامل الخدمة (يعمل على https أو localhost فقط) */
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){addEventListener('load',()=>navigator.serviceWorker.register('service-worker.js').catch(()=>{}))}
