'use strict';
/* ألغاز غريبة: أحاجٍ، ذاكرة ألوان، متتاليات، أضواء، المختلف، موازين. تظهر في بعض الجولات وفي «غرفة الألغاز» */
let RB=1;
const takeRB=()=>{const v=RB;RB=1;return v};
const shuffle=(a,r=Math.random)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=(r()*(i+1))|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const RIDDLES=[
 ['ما الشيء الذي كلما أخذت منه كبر؟','الحفرة',['الجبل','الكيس','الظل']],
 ['له أسنان ولا يعض، فما هو؟','المشط',['المنشار','الفأر','الثوم']],
 ['يمشي بلا أرجل ويبكي بلا عيون؟','السحاب',['النهر','الظل','الريح']],
 ['يكتب ولا يقرأ، فما هو؟','القلم',['الكتاب','الورقة','المسطرة']],
 ['يسمع بلا أذن ويتكلم بلا لسان؟','الصدى',['الراديو','الببغاء','الجرس']],
 ['بيت بلا أبواب ولا نوافذ؟','البيضة',['الصندوق','الخيمة','القلعة']],
 ['له مفاتيح كثيرة ولا يفتح باباً؟','البيانو',['القفل','الحارس','الخزنة']],
 ['كلما جف ابتل، فما هو؟','المنشفة',['الشمس','الطين','السمكة']],
 ['يسير ولا يمشي، وله عقارب بلا سموم؟','الساعة',['السلحفاة','الخريطة','القطار']],
 ['يتبعك أينما ذهبت ولا يتكلم؟','ظلك',['كلبك','صدى','ذكرك']],
 ['يرتفع ولا ينزل أبداً؟','العمر',['البالون','الدخان','الجبل']],
 ['له رأس وليس له عين، وله حلق وليس له فم؟','الإبرة',['الدبوس','الزجاجة','الثوم']],
 ['ما هو الشيء الذي إذا قلت اسمه اختفى؟','الصمت',['السراب','الشبح','الظل']]
];
function puzzleBox(title,body,onGive){
  modal(`<h2>${title}</h2><div class="pz">${body}</div>`,[['تخطّى','',()=>{closeModal();onGive()}]]);
}
function puzzleRiddle(done){
  const [q,ans,wr]=RIDDLES[(Math.random()*RIDDLES.length)|0],opts=shuffle([ans,...wr]);
  puzzleBox('🧩 لغز',`<p>${q}</p><div class="row">${opts.map(o=>`<button class="btn" data-pz="${esc(o)}">${o}</button>`).join('')}</div>`,()=>done(false));
  $('modalBox').onclick=e=>{const b=e.target.closest('[data-pz]');if(!b)return;if(b.dataset.pz===ans){closeModal();$('modalBox').onclick=null;done(true)}else{b.disabled=true;b.style.opacity=.4;Sfx.play('error')}};
}
function puzzleSeq(done){
  const len=4+((Math.random()*2)|0),seq=Array.from({length:len},()=>(Math.random()*4)|0),cols=['#e03030','#30a0e0','#3ddc5a','#ffcc29'];
  let input=[],lock=true;
  puzzleBox('🧠 تذكّر التسلسل',`<p id="pzMsg">شاهد الألوان…</p><div class="pzgrid g2">${cols.map((c,i)=>`<button class="pzc" id="pc${i}" data-pc="${i}" style="background:${c}" aria-label="لون ${i+1}"></button>`).join('')}</div>`,()=>done(false));
  const flash=(i)=>{const b=$('pc'+i);if(!b)return;b.classList.add('lit');Sfx.tone(260+i*90,.18,'sine',.1);setTimeout(()=>b.classList.remove('lit'),260)};
  seq.forEach((s,k)=>setTimeout(()=>flash(s),700+k*600));
  setTimeout(()=>{lock=false;const m=$('pzMsg');if(m)m.textContent='الآن أعد التسلسل'},700+len*600);
  $('modalBox').onclick=e=>{const b=e.target.closest('[data-pc]');if(!b||lock)return;const i=+b.dataset.pc;flash(i);
    if(i!==seq[input.length]){lock=true;Sfx.play('error');$('pzMsg').textContent='خطأ! جرّب مرة أخرى';input=[];setTimeout(()=>{seq.forEach((s,k)=>setTimeout(()=>flash(s),k*600));setTimeout(()=>{lock=false;if($('pzMsg'))$('pzMsg').textContent='أعد التسلسل'},seq.length*600)},700);return}
    input.push(i);if(input.length===seq.length){closeModal();$('modalBox').onclick=null;done(true)}};
}
function puzzlePattern(done){
  const k=(Math.random()*4)|0,a=2+((Math.random()*5)|0),d=2+((Math.random()*5)|0);let s=[];
  if(k===0)s=[0,1,2,3,4].map(i=>a+d*i);
  else if(k===1)s=[0,1,2,3,4].map(i=>a*Math.pow(2,i));
  else if(k===2)s=[0,1,2,3,4].map(i=>(i+1)*(i+1)+d);
  else{s=[a,d];for(let i=2;i<5;i++)s.push(s[i-1]+s[i-2])}
  const next=k===0?a+d*5:k===1?a*32:k===2?36+d:s[3]+s[4],opts=shuffle([next,next+d,next-1,next+a+1].filter((v,i,ar)=>ar.indexOf(v)===i));
  puzzleBox('🔢 ما الرقم التالي؟',`<p class="ltr" style="font-size:1.6rem">${s.join(' , ')} , ؟</p><div class="row">${opts.map(o=>`<button class="btn" data-pz="${o}">${o}</button>`).join('')}</div>`,()=>done(false));
  $('modalBox').onclick=e=>{const b=e.target.closest('[data-pz]');if(!b)return;if(+b.dataset.pz===next){closeModal();$('modalBox').onclick=null;done(true)}else{b.disabled=true;b.style.opacity=.4;Sfx.play('error')}};
}
function puzzleLights(done){
  const g=Array(9).fill(0),press=i=>{const x=i%3,y=(i/3)|0;for(const[dx,dy]of[[0,0],[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;if(nx>=0&&nx<3&&ny>=0&&ny<3)g[ny*3+nx]^=1}};
  for(let i=0;i<4+((Math.random()*3)|0);i++)press((Math.random()*9)|0);if(g.every(v=>!v))press(4);
  const draw=()=>{$('pzl').innerHTML=g.map((v,i)=>`<button class="pzc ${v?'lit on':''}" data-pl="${i}" style="background:${v?'#ffcc29':'#2a2450'}" aria-label="ضوء ${i+1}"></button>`).join('')};
  puzzleBox('💡 أطفئ كل الأضواء',`<p>اللمس يبدّل الضوء والمجاورين له</p><div class="pzgrid g3" id="pzl"></div>`,()=>done(false));draw();
  $('modalBox').onclick=e=>{const b=e.target.closest('[data-pl]');if(!b)return;press(+b.dataset.pl);Sfx.tone(400,.06,'square',.06);draw();if(g.every(v=>!v)){closeModal();$('modalBox').onclick=null;done(true)}};
}
function puzzleOdd(done){
  const P=[['🙂','🙃'],['😀','😃'],['🐶','🐕'],['🌞','🌝'],['🍎','🍅'],['⚽','🏀'],['🔴','🟠'],['🐱','🐈']],[a,b]=P[(Math.random()*P.length)|0],odd=(Math.random()*16)|0;
  puzzleBox('👀 اعثر على المختلف',`<div class="pzgrid g4">${Array.from({length:16},(_,i)=>`<button class="pzc em" data-po="${i}">${i===odd?b:a}</button>`).join('')}</div>`,()=>done(false));
  $('modalBox').onclick=e=>{const x=e.target.closest('[data-po]');if(!x)return;if(+x.dataset.po===odd){closeModal();$('modalBox').onclick=null;done(true)}else{x.disabled=true;x.style.opacity=.3;Sfx.play('error')}};
}
function puzzleScale(done){
  const A=2+((Math.random()*8)|0),B=1+((Math.random()*8)|0),C=1+((Math.random()*8)|0),ans=2*C+A,opts=shuffle([ans,ans+2,ans-1,ans+5].filter((v,i,ar)=>ar.indexOf(v)===i&&v>0));
  puzzleBox('⚖️ موازين الفاكهة',`<p style="font-size:1.4rem;line-height:2" class="ltr">🍎 + 🍎 = ${2*A}<br>🍎 + 🍌 = ${A+B}<br>🍌 + 🍇 = ${B+C}<br><b>🍇 + 🍇 + 🍎 = ؟</b></p><div class="row">${opts.map(o=>`<button class="btn" data-pz="${o}">${o}</button>`).join('')}</div>`,()=>done(false));
  $('modalBox').onclick=e=>{const b=e.target.closest('[data-pz]');if(!b)return;if(+b.dataset.pz===ans){closeModal();$('modalBox').onclick=null;done(true)}else{b.disabled=true;b.style.opacity=.4;Sfx.play('error')}};
}
const PUZZLES=[puzzleRiddle,puzzleSeq,puzzlePattern,puzzleLights,puzzleOdd,puzzleScale];
function runPuzzle(done){PUZZLES[(Math.random()*PUZZLES.length)|0](done)}
/* بوابة الجولة: لغز اختياري يمنح مكافأة ×1.5 */
function roundGate(start,chance=.35){
  if(Math.random()>chance){start();return}
  modal('<h2>🧩 لغز غريب ظهر!</h2><p>حلّه قبل الجولة لتحصل على مكافأة ×1.5.</p>',[['أحلّه','gold',()=>{runPuzzle(ok=>{if(ok){RB=1.5;toast('✔ مكافأة ×1.5 لهذه الجولة');Sfx.play('win')}else toast('لا بأس، ابدأ الجولة');start()})}],['ابدأ مباشرة','',()=>{closeModal();start()}]]);
}
/* غرفة الألغاز: 5 أبواب، ثلاث محاولات خاطئة */
function startPuzzleRoom(){
  let door=0,lives=3,solved=0;
  const next=()=>{
    if(door>=5){finish();return}
    door++;modal(`<h2>🚪 الباب ${door} من 5</h2><p>❤️ ${lives} · ✔ ${solved}</p>`,[['افتح','gold',()=>{
      runPuzzle(ok=>{if(ok){solved++;Sfx.play('gem')}else{lives--;Sfx.play('error')}
        if(lives<=0)finish();else next()})}]]);
  };
  const finish=()=>{const win=solved>=3;modal(`<h2>${win?'🎉 خرجت من الغرفة!':'🔒 بقيت محبوساً'}</h2><p>حللت ${solved} من 5<br>${award(win,2+solved*1.6,win?10:-2)}</p>`,[['مرة أخرى','green',()=>startPuzzleRoom()],['عودة','',()=>{closeModal();showMain('play')}]])};
  stopAll();$('scrStart').classList.remove('on');$('scrMain').classList.add('on');showMain('play');next();
}
