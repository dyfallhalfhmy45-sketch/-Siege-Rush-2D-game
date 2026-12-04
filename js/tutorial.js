'use strict';
/* التعليم: بيت صغير، أهمية الهوية، أول بناء، أول جمع، أول تدريب، أول غارة */
const TUT_TEXT={
  2:'🔨 ابنِ أول منجم ذهب: افتح قائمة البناء واختر «منجم الذهب»، ثم اضغط ✔ تم.',
  3:'🪙 المنجم يعمل! اضغط على المنجم (عليه رمز 🪙) لتجمع الذهب.',
  4:'🪖 درّب بعض الجنود من شاشة «الجيش» (يحتاجون حديداً وسكناً في المعسكر).',
  5:'⚔️ حان وقت أول غارة على قرية المبتدئين. انشر جنودك من حواف الخريطة واقتل البرج.'
};
function tutStart(){
  if(S.tut.done||S.tut.step>=2)return;
  if(S.tut.step===0){
    modal(`<h2>🏡 أهلاً بك يا ${esc(S.name)}</h2><p>هذا بيتك الصغير. ستبني قرية تكبر معك: مناجم ذهب وحديد، معسكرات لجيشك، أبراج وأسوار وفخاخ. ثم تغير على قرى الآخرين وتجمع الغنائم وتطوّر بطلك حتى المستوى 500.</p><p class="sub">البنّاؤون يعملون بالوقت، والتطوير الأعلى أصعب وأطول.</p>`,[['التالي','green',()=>{S.tut.step=1;save();tutStart()}]]);
  }else if(S.tut.step===1){
    modal(`<h2>🪪 هويتك أهم شيء</h2>${idCardHtml()}<p><b>كل تقدمك مربوط بهذه الهوية</b> ومحفوظ في متصفحك فقط، بلا حساب ولا خادم. إن مُسح المتصفح أو غيّرت الجهاز فستخسر كل شيء ما لم يكن عندك ملف الهوية.</p><p>صدّر الملف الآن واحتفظ به، وحدّثه كل فترة.</p>
    <label><input type="checkbox" id="tutOk"> فهمت، وسأحتفظ بملف هويتي</label>`,[['⬇ تصدير الهوية','gold',()=>{exportSave();tutStart()}],['متابعة','green',()=>{if(!S.exported&&!$('tutOk').checked){toast('اقرأ التنبيه وأكّد أولاً');Sfx.play('error');return}S.tut.step=2;save();closeModal();topBar();showMain('city')}]]);
    const ok=$('tutOk');if(ok&&S.exported){ok.checked=true}
  }
}
function renderTut(){
  const el=$('tutBar');if(!el||!S)return;
  if(S.tut.done||S.tut.step<2){el.style.display='none';return}
  const s=S.tut.step;
  el.style.display='flex';
  el.innerHTML=`<span>${TUT_TEXT[s]||''}</span>${s===2?'<button class="btn gold" data-act="tutbuild">قائمة البناء</button>':s===4?'<button class="btn blue" data-tab="army">الجيش</button>':s===5?'<button class="btn red" data-act="tutraid">ابدأ الغارة</button>':''}<button class="btn" data-act="tutskip" aria-label="تخطي">تخطي</button>`;
}
function tutAdvance(ev){
  if(!S||S.tut.done)return;
  const s=S.tut.step;
  if(s===2&&ev==='built:gmine'){S.tut.step=3;const m=S.items.find(i=>i.t==='gmine');if(m)m.col=Date.now()-6*60000;toast('✔ ممتاز!')}
  else if(s===3&&ev==='collect')S.tut.step=4;
  else if(s===4&&ev==='train'){if(armyUsed()>0)S.tut.step=5;else return}
  else if(s===5&&ev==='raid'){
    S.tut.step=6;S.tut.done=true;S.chests.push('wood');S.gold+=300;
    setTimeout(()=>modal(`<h2>🎉 أنهيت التعليم</h2><p>حصلت على 300 ذهب وصندوق خشبي. الآن:</p><p class="sub">✏️ عدّل تصميم قريتك وضع الأسوار والفخاخ المخفية · 👕 غيّر مظهر بطلك · 🎯 جرّب الأطوار في «العب» · 🪪 لا تنسَ تصدير هويتك!</p>`,[['هيا','green',()=>{closeModal();leaveArenaToCity()}]]),900);
  }else return;
  save();topBar();
}
function leaveArenaToCity(){if(arena)stopArena();showMain('city')}
const TUTACT={
  tutbuild:()=>{if(village&&village.edit)VACT.edit();openBuildMenu()},
  tutraid:()=>{if(!(armyUsed()>0)){toast('درّب جنوداً أولاً');return}startTutorialRaid()},
  tutskip:()=>modal('<h2>تخطي التعليم؟</h2><p class="sub">يمكنك المتابعة وحدك. لا تنسَ تصدير هويتك.</p>',[['تخطّى','red',()=>{S.tut.done=true;S.tut.step=6;save();closeModal();topBar()}],['أكمل','green',closeModal]])
};
