'use strict';
/* داخل المباني: غرف يمكن دخولها وتأثيثها (تلفزيون بقنوات وريموت، مجلس، سرير، بيانو…) */
let room=null;
const ROOM_KIND=t=>({hall:'house',hut:'house',gmine:'mine',imine:'mine',camp:'army',barracks:'army',yard:'army'}[t]||(IT[t]&&IT[t].k==='def'?'tower':'misc'));
const ROOM_THEME={
  house:{floor:'#a9744a',floor2:'#9a6840',wall:'#e8d7b0',wall2:'#d4c08c',name:'البيت'},
  mine:{floor:'#5a4a3a',floor2:'#51423a',wall:'#4a3f36',wall2:'#3a322b',name:'المنجم'},
  army:{floor:'#6a6f7a',floor2:'#60656f',wall:'#8a8f9a',wall2:'#777c88',name:'الثكنة'},
  tower:{floor:'#5f5a66',floor2:'#565160',wall:'#7a7487',wall2:'#686274',name:'البرج'},
  misc:{floor:'#8a7a5a',floor2:'#7e6f52',wall:'#c9b98a',wall2:'#b3a478',name:'الغرفة'}
};
/* [اسم, أيقونة, عرض, ارتفاع, ذهب, جواهر, راحة, الغرف] — الغرف: * للكل */
const FURN={
  sofa:['كنبة','🛋️',2,1,300,0,2,'house,misc'],tv:['تلفزيون','📺',2,1,800,0,4,'*'],bigtv:['شاشة ضخمة','📺',3,1,0,20,7,'house'],
  bed:['سرير','🛏️',2,2,500,0,3,'house'],table:['طاولة','🪑',2,1,200,0,1,'*'],chair:['كرسي','💺',1,1,80,0,1,'*'],
  fridge:['ثلاجة','🧊',1,2,600,0,2,'house,misc'],shelf:['رف كتب','📚',2,1,250,0,1,'house,misc'],carpet:['سجادة','🟥',3,2,150,0,1,'house,misc,army'],
  plant:['نبتة','🪴',1,1,60,0,1,'*'],lamp:['مصباح','💡',1,1,90,0,1,'*'],aquarium:['حوض سمك','🐠',2,1,1500,0,3,'house,misc'],
  piano:['بيانو','🎹',2,1,3000,0,4,'house'],console:['جهاز ألعاب','🎮',1,1,1200,0,3,'house,misc'],computer:['حاسوب','💻',1,1,1500,0,3,'house,misc'],
  painting:['لوحة','🖼️',1,1,120,0,1,'*'],wardrobe:['خزانة ملابس','🚪',2,1,700,0,1,'house'],trophy:['خزانة كؤوس','🏆',1,1,400,0,2,'house,army'],
  fireplace:['مدفأة','🔥',2,1,900,0,3,'house,misc'],stove:['موقد','🍳',2,1,450,0,1,'house,misc'],majlis:['مجلس عربي','🛋️',3,1,2200,0,4,'house'],
  coffee:['دلّة قهوة','☕',1,1,150,0,1,'*'],throne:['عرش ذهبي','👑',1,1,0,15,5,'house'],
  lantern:['فانوس','🏮',1,1,100,0,1,'mine,tower,army'],cart:['عربة خام','🛒',2,1,400,0,1,'mine'],anvil:['سندان','⚒️',1,1,300,0,1,'mine,army'],
  pickrack:['رف معاول','⛏️',2,1,200,0,1,'mine'],crate:['صندوق','📦',1,1,80,0,1,'*'],cot:['سرير عامل','🛏️',2,1,200,0,1,'mine,tower,army'],radio:['مذياع','📻',1,1,300,0,2,'mine,tower,misc'],goldpile:['كومة ذهب','💰',1,1,0,5,3,'mine'],
  bunk:['سرير مزدوج','🛏️',2,2,400,0,2,'army'],rack:['رف أسلحة','🗡️',2,1,300,0,1,'army,tower'],dummy:['دمية تدريب','🎯',1,1,200,0,1,'army'],maptable:['طاولة الخريطة','🗺️',2,2,600,0,2,'army'],
  flag:['راية','🚩',1,1,100,0,1,'army,tower'],weights:['أثقال','🏋️',2,1,250,0,1,'army'],ammo:['ذخيرة','💣',1,1,150,0,1,'tower'],telescope:['منظار','🔭',1,1,350,0,2,'tower']
};
const furnIds=kind=>Object.keys(FURN).filter(k=>{const r=FURN[k][7];return r==='*'||r.split(',').includes(kind)});
const roomSize=kind=>kind==='house'?[14,10]:[12,9];
const NONSOLID=['carpet','painting'];
const comfortTotal=()=>Object.values(S.interiors||{}).reduce((a,l)=>a+l.reduce((b,f)=>b+(FURN[f.f]?FURN[f.f][6]:0),0),0);
const comfortBonus=()=>Math.min(25,Math.floor(comfortTotal()/6));

/* ---------- القنوات ---------- */
const CHANNELS=[
 ['شاشة الاختبار'],['الأخبار'],['كرتون'],['كرة القدم'],['الطبخ'],['الطبيعة'],['الموسيقى'],['الطقس'],['الدراما'],['الفضاء'],['الصحراء'],['مسابقات'],['التسوق'],['الأفلام القديمة'],['عالم البحار']
];
const NEWS=['تدشين أكبر جسر في المملكة','قافلة نادرة تعبر الصحراء','ارتفاع أسعار الحديد في الأسواق','فريق الحارة يفوز بالكأس','عاصفة رملية خفيفة غداً','اكتشاف منجم ذهب جديد','مهرجان القهوة يبدأ الخميس'];
function drawChannel(x,ch,t,w,h){
  const R=(a,b,c,d,col)=>{x.fillStyle=col;x.fillRect(a*w,b*h,c*w,d*h)},n=CHANNELS.length;ch=((ch%n)+n)%n;
  x.save();x.beginPath();x.rect(0,0,w,h);x.clip();
  switch(ch){
    case 0:{const c=['#fff','#ffe','#0ff','#0f0','#f0f','#f00','#00f'];c.forEach((col,i)=>R(i/7,0,1/7,.7,col));R(0,.7,1,.3,'#222');R(.45,.78,.1,.14,Math.sin(t*5)>0?'#fff':'#444');break}
    case 1:R(0,0,1,1,'#12306a');R(.35,.15,.3,.45,'#2a4a8a');R(.43,.18,.14,.17,'#e8c8a0');R(.38,.38,.24,.22,'#fff');R(0,.78,1,.14,'#c0392b');
      x.fillStyle='#fff';x.font=`bold ${h*.1}px Tahoma`;x.textAlign='left';x.fillText(NEWS[Math.floor(t/5)%NEWS.length],w-((t*w*.25)%(w*2.2)),h*.88);R(0,.92,1,.08,'#ffcc29');break;
    case 2:R(0,0,1,1,'#7fd6ff');R(.05,.1,.12,.2,'#ffcc29');R(0,.75,1,.25,'#3ddc5a');{const bx=.5+Math.sin(t*2)*.35,by=.6-Math.abs(Math.sin(t*3))*.35;R(bx-.05,by-.06,.1,.12,'#ff3d5a');R(bx-.02,by-.02,.02,.03,'#fff')}break;
    case 3:R(0,0,1,1,'#2a8a3a');R(.48,0,.04,1,'#fff8');R(.05,.15,.9,.7,'#0000');x.strokeStyle='#fff';x.strokeRect(w*.05,h*.15,w*.9,h*.7);
      for(let i=0;i<6;i++){R(.2+i*.12+Math.sin(t*2+i)*.03,.3+(i%3)*.15+Math.cos(t*2+i)*.03,.04,.07,i<3?'#e03030':'#3050e0')}R(.5+Math.sin(t*3)*.3,.5+Math.cos(t*4)*.15,.03,.05,'#fff');break;
    case 4:R(0,0,1,1,'#f4e6c0');R(.3,.4,.4,.35,'#555');R(.28,.38,.44,.06,'#777');for(let i=0;i<5;i++)R(.35+i*.06,.35-((t*.3+i*.2)%.3),.03,.04,'#fff');R(.1,.1,.2,.2,'#c0392b');break;
    case 5:R(0,0,1,.5,'#ff9a5a');R(0,.5,1,.5,'#2f7fd0');R(.7,.2,.15,.25,'#ffcc29');for(let i=0;i<4;i++)R(((i*.3+t*.05)%1),.55+i*.1+Math.sin(t*2+i)*.01,.2,.02,'#fff8');R(.2+(t*.08)%.6,.15+Math.sin(t*3)*.03,.05,.02,'#222');break;
    case 6:R(0,0,1,1,'#1a0a2a');for(let i=0;i<12;i++){const v=.15+Math.abs(Math.sin(t*3+i*1.7))*.6;R(.06+i*.075,.9-v,.05,v,`hsl(${i*30},90%,60%)`)}break;
    case 7:R(0,0,1,1,'#2a5a9a');R(.2,.2,.5,.6,'#3a8a4a');for(let i=0;i<3;i++)R(.1+((i*.3+t*.05)%.8),.15+i*.2,.15,.08,'#fff');x.fillStyle='#fff';x.font=`bold ${h*.14}px Tahoma`;x.textAlign='center';x.fillText(`${30+Math.floor(Math.sin(t)*3)}°`,w*.8,h*.5);break;
    case 8:R(0,0,1,1,'#4a2f3a');R(.2,.3,.2,.6,'#222');R(.6,.3,.2,.6,'#111');R(.22,.2,.16,.16,'#e8c8a0');R(.62,.2,.16,.16,'#c8a080');R(Math.sin(t*2)>0?.25:.58,.08,.18,.1,'#fff');break;
    case 9:R(0,0,1,1,'#05051a');for(let i=0;i<30;i++)R((i*.137)%1,(i*.291+t*.02*(1+i%3))%1,.01,.015,'#fff');R(.6,.55,.28,.4,'#a05a3a');R(.15+Math.sin(t)*.05,.4-Math.cos(t)*.05,.05,.15,'#ddd');R(.16,.55,.03,.05,'#ff8a2a');break;
    case 10:R(0,0,1,.55,'#ffdf8a');R(0,.55,1,.45,'#d8a050');R(.3,.5,.4,.1,'#c08a3a');R(.8,.1,.1,.18,'#fff6');{const cx=(t*.07)%1.2-.1;R(cx,.62,.12,.1,'#7a5a2a');R(cx+.1,.55,.03,.1,'#7a5a2a');R(cx+.02,.72,.02,.08,'#5a3a1a');R(cx+.09,.72,.02,.08,'#5a3a1a')}break;
    case 11:R(0,0,1,1,'#3a1a5a');x.translate(w/2,h/2);x.rotate(t*2);for(let i=0;i<8;i++){x.fillStyle=`hsl(${i*45},80%,55%)`;x.beginPath();x.moveTo(0,0);x.arc(0,0,h*.4,i*Math.PI/4,(i+1)*Math.PI/4);x.fill()}x.rotate(-t*2);R(-.02,-.5,.04,.14,'#fff');break;
    case 12:R(0,0,1,1,'#fff');R(.1,.15,.35,.5,'#ff3d5a');R(.55,.15,.35,.5,'#2fa8ff');x.fillStyle=Math.sin(t*6)>0?'#c00':'#000';x.font=`bold ${h*.16}px Tahoma`;x.textAlign='center';x.fillText(`${(Math.floor(t)%9+1)*49} ر.س`,w/2,h*.88);break;
    case 13:{const g=140+Math.random()*30;R(0,0,1,1,`rgb(${g},${g},${g})`);R(.35+Math.sin(t)*.1,.3,.15,.5,'#222');R(.38+Math.sin(t)*.1,.2,.1,.12,'#222');for(let i=0;i<14;i++)R(Math.random(),Math.random(),.003,.04+Math.random()*.1,'#fff8');break}
    case 14:R(0,0,1,1,'#0a4a8a');for(let i=0;i<7;i++){const fx=((t*(.04+i*.01)+i*.2)%1.2)-.1,fy=.15+i*.11+Math.sin(t*2+i)*.02;R(fx,fy,.07,.05,`hsl(${i*50},90%,60%)`);R(fx-.03,fy+.01,.03,.03,`hsl(${i*50},90%,50%)`)}R(0,.92,1,.08,'#d8c080');break;
  }
  x.restore();
}

/* ---------- رسم الأثاث (وحدة = بلاطة 16 بكسل) ---------- */
function drawFurn(x,f,px,py,t,live){
  const d=FURN[f.f],W=d[2]*TS,H=d[3]*TS,R=(a,b,w,h,c)=>{x.fillStyle=c;x.fillRect(px+a,py+b,w,h)};
  switch(f.f){
    case'sofa':case'majlis':R(0,H-12,W,12,'#b03a3a');R(0,H-16,W,6,'#8a2a2a');R(0,H-12,3,12,'#7a2020');R(W-3,H-12,3,12,'#7a2020');if(f.f==='majlis'){R(0,H-4,W,4,'#ffcc29')}break;
    case'tv':case'bigtv':{R(0,0,W,H-3,'#111');x.save();x.translate(px+2,py+2);drawChannel(x,f.ch||0,live,W-4,H-8);x.restore();R(W/2-4,H-3,8,3,'#333');break}
    case'bed':R(0,6,W,H-6,'#8a5a2a');R(2,8,W-4,H-12,'#4a7ad0');R(2,8,W-4,8,'#f4f4f8');R(0,2,W,6,'#6a3a1a');break;
    case'bunk':R(0,6,W,H-6,'#555');R(2,8,W-4,H-12,'#6a8a5a');R(0,2,W,6,'#444');break;
    case'cot':R(0,4,W,H-4,'#7a5a3a');R(2,6,W-4,H-8,'#c9b98a');break;
    case'table':R(0,4,W,H-6,'#8a5a2a');R(1,H-3,2,3,'#5a3a1a');R(W-3,H-3,2,3,'#5a3a1a');break;
    case'chair':R(3,2,10,6,'#8a5a2a');R(3,8,10,6,'#a06a30');break;
    case'fridge':R(2,0,12,H,'#dfe6ee');R(2,H/2-1,12,1,'#8a93a0');R(11,4,1,6,'#8a93a0');break;
    case'shelf':R(0,0,W,H,'#6a4a2a');for(let i=0;i<W/4;i++)R(2+i*4,3,3,H-6,['#c0392b','#2f6fd0','#3ddc5a','#ffcc29'][i%4]);break;
    case'carpet':R(0,0,W,H,'#a02a2a');R(2,2,W-4,H-4,'#d8a020');R(4,4,W-8,H-8,'#a02a2a');break;
    case'plant':R(5,9,6,6,'#8a5a2a');R(3,1,10,9,'#3ddc5a');R(6,0,4,4,'#2fa84a');break;
    case'lamp':R(7,6,2,9,'#555');R(4,1,8,6,f.on===false?'#8a7a40':'#ffe08a');break;
    case'aquarium':R(0,2,W,H-2,'#0a4a8a');R(0,2,W,2,'#7fd6ff');for(let i=0;i<3;i++)R(4+((live*8*(i+1))%(W-10)),5+i*3,4,2,['#ff8a2a','#ffcc29','#ff5a8a'][i]);break;
    case'piano':R(0,2,W,H-2,'#111');R(2,H-7,W-4,5,'#fff');for(let i=0;i<7;i++)R(4+i*4,H-7,1,3,'#111');break;
    case'console':R(2,6,12,8,'#2a2a34');R(4,8,3,3,'#ff3d5a');R(9,8,3,3,'#2fa8ff');break;
    case'computer':R(2,1,12,8,'#222');R(3,2,10,6,'#2fa8ff');R(6,9,4,2,'#555');R(2,12,12,3,'#888');break;
    case'painting':R(2,1,12,11,'#6a4a2a');R(3,2,10,9,'#7fd6ff');R(3,8,10,3,'#3ddc5a');R(9,3,2,2,'#ffcc29');break;
    case'wardrobe':R(0,0,W,H,'#7a4a2a');R(W/2-.5,2,1,H-4,'#3a2010');R(W/2-4,H/2,2,2,'#ffcc29');R(W/2+2,H/2,2,2,'#ffcc29');break;
    case'trophy':R(3,2,10,12,'#c8a040');R(5,4,6,3,'#ffcc29');R(5,9,6,3,'#ffcc29');break;
    case'fireplace':R(0,0,W,H,'#7a3a2a');R(4,4,W-8,H-4,'#111');R(7,H-8+Math.sin(live*9)*1.5,6,6,'#ff8a2a');R(9,H-6,3,4,'#ffcc29');break;
    case'stove':R(0,2,W,H-2,'#9aa3b5');R(3,4,5,3,'#333');R(W-8,4,5,3,'#333');break;
    case'coffee':R(5,6,6,8,'#c8a040');R(3,6,2,2,'#c8a040');R(11,3,2,4,'#a08030');break;
    case'throne':R(2,0,12,6,'#ffcc29');R(2,6,12,8,'#c0392b');R(0,6,3,8,'#ffcc29');R(13,6,3,8,'#ffcc29');break;
    case'lantern':R(5,3,6,9,'#b07a2a');R(6,5,4,5,Math.sin(live*5)>-.5?'#ffe08a':'#ffcc29');R(7,1,2,2,'#555');break;
    case'cart':R(0,4,W,8,'#6a4a2a');R(2,2,W-4,3,'#c9a030');R(3,12,4,4,'#222');R(W-7,12,4,4,'#222');break;
    case'anvil':R(1,4,14,5,'#555');R(5,9,6,5,'#444');R(0,3,16,2,'#777');break;
    case'pickrack':R(0,2,W,4,'#6a4a2a');for(let i=0;i<4;i++){R(3+i*7,4,1,10,'#8a5a2a');R(1+i*7,3,5,2,'#aab')}break;
    case'crate':R(2,3,12,11,'#a06a30');R(2,8,12,1,'#5a3a1a');R(7,3,1,11,'#5a3a1a');break;
    case'radio':R(2,5,12,9,'#5a3a2a');R(4,7,5,5,'#aab');R(11,8,2,2,'#ffcc29');R(10,1,1,5,'#aaa');break;
    case'goldpile':R(2,8,12,6,'#ffcc29');R(4,5,8,4,'#ffd84a');R(6,3,4,3,'#fff3a0');break;
    case'rack':R(0,2,W,3,'#6a4a2a');for(let i=0;i<4;i++){R(3+i*7,5,2,9,'#d7dde5');R(2+i*7,12,4,2,'#6a4a2a')}break;
    case'dummy':R(7,2,2,13,'#8a5a2a');R(3,4,10,3,'#c9b98a');R(5,0,6,5,'#d8c090');break;
    case'maptable':R(0,2,W,H-2,'#6a4a2a');R(2,4,W-4,H-8,'#e8d7b0');R(6,8,3,3,'#c0392b');R(14,14,3,3,'#2fa8ff');break;
    case'flag':R(7,1,2,14,'#8a5a2a');R(9,1,6,5,'#c0392b');break;
    case'weights':R(2,8,W-4,2,'#555');R(0,5,4,8,'#222');R(W-4,5,4,8,'#222');break;
    case'ammo':R(2,6,12,8,'#4a5a3a');R(5,3,3,3,'#222');R(9,3,3,3,'#222');break;
    case'telescope':R(2,6,12,3,'#9aa3b5');R(7,9,2,6,'#555');R(1,5,3,5,'#7a80a0');break;
    default:if(typeof EQP==='undefined'||!EQP.draw(x,f,px,py,t,live,W,H))R(0,0,W,H,'#aaa');
  }
}

/* ---------- الدخول والخروج ---------- */
function enterRoom(id,fp){
  const it=itemById(id);if(!it||it.lv<1||it.up&&it.lv<1)return;
  const d=IT[it.t];if(['wall','trap','deco','obst'].includes(d.k)){toast('لا يمكن دخول هذا');return}
  const kind=ROOM_KIND(it.t),[W,H]=roomSize(kind);
  room={id,it,kind,W,H,theme:ROOM_THEME[kind],t:0,fp:!!fp,edit:false,sel:null,drag:null,path:null,flow:null,watch:null,hero:null,world:null,hits:0};
  S.interiors=S.interiors||{};room.list=S.interiors[id]=S.interiors[id]||[];
  $('scrMain').classList.add('on');
  village=null;tab='room';
  $('village').style.display='none';$('view').style.display='none';$('room').style.display='block';
  rebuildRoom();room.hero=makeEnt('hero',W/2,H-2,{team:0,spr:heroSprites(S.look,S.heroLv),wp:S.wp,r:.3,spd:4,ang:-Math.PI/2});room.world.ents.push(room.hero);if(kind==='army'){TR.spawn();setTimeout(()=>{if(room&&room.fp)toast('المس جندياً أو المدرب لتتحدث معه')},900)}
  buildPad($('rPad'),room.fp);syncRoomUi();Sfx.tone(160,.35,'sawtooth',.05,90);
  $('rView').textContent=room.fp?'🗺 منظور ثالث':'👁 منظور أول';$('rTitle').textContent=`${d.n} · ${ROOM_THEME[kind].name}`;
  if(!room.list.length)toast('غرفة فارغة. اضغط 🛋️ تأثيث لتشتري أثاثاً');
}
function leaveRoom(){TR.onLeave();room=null;$('room').style.display='none';$('remote').classList.remove('on');showMain('city')}
function rebuildRoom(){
  const r=room,old=r.world?r.world.ents:[];r.world=makeWorld(r.W,r.H);
  for(let x=1;x<r.W-1;x++)for(let y=0;y<2;y++)addBlock(r.world,'wall',x,y,1,1,Infinity,{friendly:-5});
  for(const f of r.list){const d=FURN[f.f];if(NONSOLID.includes(f.f))continue;for(let i=0;i<d[2];i++)for(let j=0;j<d[3];j++)if(f.y+j>=2||true)addBlock(r.world,'wall',f.x+i,f.y+j,1,1,Infinity,{friendly:-5,ghost:true})}
  for(const e of old){r.world.ents.push(e)}
  r.world.indoor=r.theme;r.world.props=[];
  for(const f of r.list){if(NONSOLID.includes(f.f))continue;const d=FURN[f.f],cv=document.createElement('canvas');cv.width=d[2]*TS;cv.height=d[3]*TS+4;const cx=cv.getContext('2d');cx.imageSmoothingEnabled=false;try{drawFurn(cx,f,0,0,1,1)}catch(_){}r.world.props.push({x:f.x+d[2]/2,y:f.y+d[3]/2,img:cv,h:Math.max(.55,d[3]*.8),f})}
  r.flow=null;
}
function furnFree(x,y,w,h,ign){
  if(x<1||y<2||x+w>room.W-1||y+h>room.H-1)return false;
  for(const f of room.list){if(f===ign)continue;const d=FURN[f.f];if(NONSOLID.includes(f.f)&&NONSOLID.includes(ign&&ign.f||'')===false&&false)continue;
    if(NONSOLID.includes(f.f)||ign&&NONSOLID.includes(ign.f))continue;
    if(x<f.x+d[2]&&x+w>f.x&&y<f.y+d[3]&&y+h>f.y)return false}
  return true;
}
function roomSpot(w,h){for(let y=2;y<=room.H-1-h;y++)for(let x=1;x<=room.W-1-w;x++)if(furnFree(x,y,w,h)&&!(x<=room.W/2&&x+w>room.W/2-1&&y+h>=room.H-2))return[x,y];return null}
function openFurnShop(){
  const r=room;
  modal(`<h2>🛋️ أثاث ${r.theme.name}</h2><p class="sub">راحة الغرف تمنحك مكافأة ${comfortBonus()}% على الغنائم${r.kind==='army'?'<br>💪 '+EQP.summary():''}</p><div class="build-grid">${furnIds(r.kind).map(k=>{const d=FURN[k];return`<button class="btn build-row" data-act="buyfurn" data-k="${k}"><span style="font-size:1.8rem">${d[1]}</span><span><b>${d[0]}</b><br><small>${costHtml({gold:d[4],gems:d[5]})} · راحة ${d[6]}${typeof EQ!=='undefined'&&EQ[k]?'<br>💪 '+EQP.txt(k):''}</small></span></button>`}).join('')}</div>`,[['إغلاق','',closeModal]]);
}
function buyFurn(k){
  const d=FURN[k],r=room;if(r.list.length>=26){toast('الغرفة ممتلئة');return}
  const sp=roomSpot(d[2],d[3]);if(!sp){toast('لا توجد مساحة');return}
  if(!spend({gold:d[4],gems:d[5]}))return;
  const f={f:k,x:sp[0],y:sp[1]};if(k==='tv'||k==='bigtv')f.ch=1;
  r.list.push(f);r.sel=f;r.edit=true;rebuildRoom();save();Sfx.play('place');closeModal();syncRoomUi();topBar();if(typeof TR!=='undefined')TR.onFurn();
}
function sellFurn(f){
  const d=FURN[f.f];S.gold+=Math.round(d[4]*.5);S.gems+=Math.floor(d[5]*.3);
  room.list.splice(room.list.indexOf(f),1);room.sel=null;rebuildRoom();save();Sfx.play('brk');topBar();syncRoomUi();if(typeof TR!=='undefined')TR.onFurn();
}
function syncRoomUi(){
  const r=room;if(!r)return;
  $('rEdit').textContent=r.edit?'✔ تم':'🛋️ تأثيث';$('rEdit').classList.toggle('sel',r.edit);
  $('rTools').style.display=r.edit?'flex':'none';
  $('rComfort').textContent=`⭐ راحة ${comfortTotal()} (+${comfortBonus()}%)`+(r.kind==='army'?' · '+MOODS[TR.comfort().lvl]:'');$('rTr').style.display=$('rOrd').style.display=r.kind==='army'?'':'none';
  const s=r.sel;$('rSel').style.display=r.edit&&s?'flex':'none';if(s)$('rSelName').textContent=FURN[s.f][0];
}

/* ---------- التفاعل ---------- */
const TIPS=['القلاع ذات الأسوار المتعرجة تحتاج فجّارين.','الفخاخ المخفية تنكشف بالعدسة.','التنين والخفافيش يتجاوزون الأسوار.','الحارق يشعل المباني فتحترق وحدها.','الصبر مفتاح البناء: الأقوى يحتاج وقتاً.','لا تنسَ تصدير هويتك!','حامل الراية يقوّي كل من حوله.'];
function interactFurn(f){
  Sfx.init();
  switch(f.f){
    case'tv':case'bigtv':openTv(f);break;
    case'bed':toast('😴 نمت قليلاً… استعدت نشاطك');S.xpRest=Date.now();addXp(2);Sfx.tone(300,.5,'sine',.08,150);break;
    case'fridge':toast(['🥤 شربت عصيراً','🍎 أكلت تفاحة','🍫 أخذت قطعة شوكولاتة','🥪 صنعت ساندويتش'][(Math.random()*4)|0]);Sfx.play('click');break;
    case'shelf':toast('📖 '+TIPS[(Math.random()*TIPS.length)|0]);break;
    case'piano':{const sc=[262,294,330,349,392,440,494,523],seq=[0,2,4,2,5,4,2,0].map(i=>sc[i]);seq.forEach((fq,i)=>Sfx.tone(fq,.35,'triangle',.12,null,i*.22));break}
    case'console':modal('<h2>🎮 اختر لعبة</h2>',[['🎯 رماية','blue',()=>{closeModal();leaveRoom();startRange()}],['🧟 البقاء','red',()=>{closeModal();leaveRoom();startSurvive()}],['🧩 غرفة الألغاز','gold',()=>{closeModal();leaveRoom();startPuzzleRoom()}],['إلغاء','',closeModal]]);break;
    case'computer':modal(`<h2>💻 إحصائياتك</h2><p>المستوى ${plvl()} · الكؤوس ${S.score}<br>المعارك ${S.races} · الانتصارات ${S.wins}<br>راحة القصور +${comfortBonus()}%</p>`,[['إغلاق','',closeModal]]);break;
    case'wardrobe':leaveRoom();showMain('look');break;
    case'trophy':modal(`<h2>🏆 خزانة الكؤوس</h2><p>${S.score} كأساً · ${S.wins} انتصاراً · رتبة ${rankName(S.score)}</p>`,[['إغلاق','',closeModal]]);break;
    case'rack':cycleWeaponHome();break;
    case'maptable':leaveRoom();findRaid(true);break;
    case'dummy':{room.hits++;Sfx.play('hit');floatText(room.world,f.x+.5,f.y,'💥','#ffcc29');if(room.hits%10===0){addXp(3);toast('تدريب جيد! +3 خبرة')}break}
    case'coffee':toast('☕ قهوة عربية… صحتين وعافية');Sfx.play('click');break;
    case'majlis':case'sofa':case'chair':case'throne':toast('🪑 جلست قليلاً');break;
    case'radio':toast('📻 '+NEWS[(Math.random()*NEWS.length)|0]);Sfx.tone(600,.15,'square',.05);break;
    case'lamp':f.on=f.on===false;save();break;
    case'fireplace':toast('🔥 دفء لطيف');break;
    case'telescope':toast('🔭 ترى القرية من بعيد');break;
    case'goldpile':toast('💰 كومة ذهب للزينة فقط!');break;
    default:Sfx.play('click');
  }
}
function cycleWeaponHome(){const i=(S.weapons.indexOf(S.wp)+1)%S.weapons.length;S.wp=S.weapons[i];if(room)room.hero.wp=S.wp;save();toast(`${WP[S.wp].ic} ${WP[S.wp].n}`)}
/* التلفزيون والريموت */
function openTv(f){room.watch=f;$('remote').classList.add('on');Sfx.tone(180,.1,'square',.06);Sfx.noise&&Sfx.noise(.15,3000,.08);updRemote()}
function updRemote(){if(room&&room.watch){const c=room.watch.ch||0;$('rName').textContent=`قناة ${c+1}: ${CHANNELS[c][0]}`}}
function tvCh(d){
  const f=room&&room.watch;if(!f)return;const n=CHANNELS.length;
  f.ch=((f.ch||0)+d+n)%n;room.chFlash=.6;Sfx.noise&&Sfx.noise(.12,2500,.1);Sfx.tone(500+f.ch*30,.06,'square',.05);updRemote();save();
}
function tvOff(){if(room){room.watch=null}$('remote').classList.remove('on')}

/* ---------- الحلقة والرسم ---------- */
function updateRoom(dt){
  const r=room;if(!r||!r.world)return;r.t+=dt;if(r.chFlash>0)r.chFlash-=dt;if(r.npcs&&!r.watch)TR.update(dt);
  if(r.watch)return;
  const h=r.hero,moved=drivePlayer(r.world,h,r.fp,dt);if(moved)r.flow=null;
  if(r.flow&&!moved){if(Math.hypot(r.path.x-h.x,r.path.y-h.y)<.4)r.flow=null;else followFlow(r.world,h,r.flow,dt)}
  stepEnt(r.world,h,dt);stepFx(r.world,dt);
  if(h.y>r.H-1.25&&Math.abs(h.x-r.W/2)<1.2&&r.t>1)leaveRoom();
}
function roomCam(c){const r=room,k=Math.min(c.width/(r.W*TS),c.height/(r.H*TS));return{s:k,x:(r.W*TS-c.width/k)/2,y:(r.H*TS-c.height/k)/2}}
function drawRoom(){
  const r=room;if(!r||!r.world)return;
  const c=$('rcv');fitCanvas(c,false,true);const x=c.getContext('2d');x.imageSmoothingEnabled=false;
  const T=r.theme;
  if(r.fp){fitCanvas(c,true,true);drawFP(x,r.world,r.hero,c.width,c.height,{floor:T.floor});x.setTransform(1,0,0,1,0,0)}else{
  r.cam=roomCam(c);
  x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);
  x.setTransform(r.cam.s,0,0,r.cam.s,-r.cam.x*r.cam.s,-r.cam.y*r.cam.s);
  const W=r.W*TS,H=r.H*TS;
  x.fillStyle=T.wall;x.fillRect(0,0,W,2*TS);x.fillStyle=T.wall2;x.fillRect(0,TS+4,W,TS-4);x.fillStyle='#0004';x.fillRect(0,2*TS-2,W,2);
  for(let i=0;i<r.W;i++)for(let j=2;j<r.H;j++){x.fillStyle=(i+j)%2?T.floor:T.floor2;x.fillRect(i*TS,j*TS,TS,TS)}
  x.fillStyle='#3a2010';x.fillRect((r.W/2-1)*TS,(r.H-1)*TS+8,2*TS,8);x.fillStyle='#ffcc2977';x.fillRect((r.W/2-1)*TS,(r.H-1)*TS+8,2*TS,2);
  x.fillStyle='#4a4f66';x.fillRect(0,0,TS/2,H);x.fillRect(W-TS/2,0,TS/2,H);
  const live=r.t,drawables=[];
  for(const f of r.list)drawables.push({y:f.y+FURN[f.f][3]+(NONSOLID.includes(f.f)?-9:0),f});
  drawables.push({y:r.hero.y,hero:1});if(r.npcs)for(const n of r.npcs)drawables.push({y:n.y,npc:n});
  drawables.sort((a,b)=>a.y-b.y);
  for(const d of drawables){
    if(d.npc){TR.drawNpc(x,d.npc,r.t);continue}
    if(d.hero){const e=r.hero,img=e.spr[Math.floor(r.t*6)%2];if(img){x.fillStyle='#0003';x.fillRect(e.x*TS-5,e.y*TS-1,10,3);x.drawImage(img,e.x*TS-img.width/2,e.y*TS-img.height+3)}continue}
    const f=d.f;drawFurn(x,f,f.x*TS,f.y*TS,live,live);
    if(r.sel===f&&r.edit){x.strokeStyle='#fff';x.lineWidth=1;x.strokeRect(f.x*TS,f.y*TS,FURN[f.f][2]*TS,FURN[f.f][3]*TS)}
    if(r.edit&&FURN[f.f]&&!r.drag)continue;
  }
  if(r.drag&&r.drag.moved){const d=FURN[r.drag.f.f],ok=furnFree(r.drag.x,r.drag.y,d[2],d[3],r.drag.f);x.fillStyle=ok?'#3ddc5a66':'#ff3d5a66';x.fillRect(r.drag.x*TS,r.drag.y*TS,d[2]*TS,d[3]*TS)}
  x.fillStyle='#000';x.font='bold 7px Tahoma';x.textAlign='center';
  for(const f of r.list)if(!r.edit&&['tv','bigtv','piano','console','computer','bed','dummy','fridge','shelf','wardrobe','maptable','rack','radio','trophy','coffee'].includes(f.f)){x.fillStyle='#ffcc29';x.fillText('•',(f.x+FURN[f.f][2]/2)*TS,f.y*TS-2+Math.sin(r.t*4)*1)}
  x.setTransform(1,0,0,1,0,0)}
  if(r.watch){
    const f=r.watch,k=Math.min(c.width/16,c.height/10),w=Math.floor(k*14),h=Math.floor(k*8),ox=(c.width-w)/2,oy=Math.max(8,(c.height-h)/2-40);
    x.fillStyle='#000c';x.fillRect(0,0,c.width,c.height);x.fillStyle='#111';x.fillRect(ox-8,oy-8,w+16,h+16);
    x.save();x.translate(ox,oy);drawChannel(x,f.ch||0,r.t,w,h);
    if(r.chFlash>0){x.fillStyle='#fff';x.globalAlpha=r.chFlash;x.fillRect(0,0,w,h);x.globalAlpha=1;for(let i=0;i<40;i++){x.fillStyle=`rgba(255,255,255,${Math.random()*.6})`;x.fillRect(Math.random()*w,Math.random()*h,w*.2,2)}}
    x.fillStyle='#000a';x.fillRect(8,8,Math.min(w-16,200),26);x.fillStyle='#3ddc5a';x.font='bold 16px Tahoma';x.textAlign='left';x.fillText(`${(f.ch||0)+1}`,14,27);
    x.restore();
  }
}
function roomTile(e){const c=$('rcv'),t=toTile(c,e,room.cam);return{x:t.x,y:t.y,fx:Math.floor(t.x),fy:Math.floor(t.y)}}
const furnAt=(fx,fy)=>room.list.slice().reverse().find(f=>{const d=FURN[f.f];return fx>=f.x&&fx<f.x+d[2]&&fy>=f.y&&fy<f.y+d[3]});
function fpRoomInteract(){
  const r=room;if(!r)return;
  if(TR.fpNpc())return;
  for(let d=.4;d<3.2;d+=.2){const tx=r.hero.x+Math.cos(r.hero.ang)*d,ty=r.hero.y+Math.sin(r.hero.ang)*d,f=furnAt(Math.floor(tx),Math.floor(ty));if(f){interactFurn(f);return}}
  toast('لا شيء أمامك');
}
function toggleRoomView(){
  const r=room;if(!r)return;r.fp=!r.fp;resetInput();buildPad($('rPad'),r.fp);$('rView').textContent=r.fp?'🗺 منظور ثالث':'👁 منظور أول';Sfx.play('click');
  if(r.fp&&r.edit){r.edit=false;r.sel=null;syncRoomUi()}
}
function roomPointer(){
  const c=$('rcv');
  c.addEventListener('pointerdown',e=>{
    const r=room;if(!r||r.watch)return;Sfx.init();try{c.setPointerCapture(e.pointerId)}catch(_){}
    if(r.fp){input.drag={id:e.pointerId,x:e.clientX,moved:0};return}
    const t=roomTile(e),f=furnAt(t.fx,t.fy);
    if(!r.edit&&TR.tapNpc(t))return;
    if(r.edit){r.sel=f||null;if(f)r.drag={f,ox:t.fx-f.x,oy:t.fy-f.y,x:f.x,y:f.y,moved:0,id:e.pointerId};syncRoomUi();return}
    if(f&&Math.hypot(f.x+FURN[f.f][2]/2-r.hero.x,f.y+FURN[f.f][3]/2-r.hero.y)<3.2){interactFurn(f);return}
    if(!cellAt(r.world,t.x,t.y)){r.path={x:t.x,y:t.y};r.flow=flowField(r.world,[[t.x,t.y]])}
    else if(f)toast('اقترب من '+FURN[f.f][0]+' ثم المسه');
  });
  c.addEventListener('pointermove',e=>{
    const r0=room;if(r0&&r0.fp){const d=input.drag;if(d&&d.id===e.pointerId){r0.hero.ang+=(e.clientX-d.x)*.008;d.moved+=Math.abs(e.clientX-d.x);d.x=e.clientX}return}
    const r=room;if(!r||!r.drag||r.drag.id!==e.pointerId)return;const t=roomTile(e),d=FURN[r.drag.f.f];
    r.drag.x=clamp(t.fx-r.drag.ox,1,r.W-1-d[2]);r.drag.y=clamp(t.fy-r.drag.oy,2,r.H-1-d[3]);r.drag.moved=1;
  });
  const up=e=>{
    if(room&&room.fp){const d=input.drag;if(d&&d.id===e.pointerId){input.drag=null;if(d.moved<8)fpRoomInteract()}return}
    const r=room;if(!r||!r.drag||r.drag.id!==e.pointerId)return;const d=r.drag;r.drag=null;
    if(d.moved){const fd=FURN[d.f.f];if(furnFree(d.x,d.y,fd[2],fd[3],d.f)){d.f.x=d.x;d.f.y=d.y;rebuildRoom();save();Sfx.play('place')}else{Sfx.play('error');toast('المكان غير صالح')}}
  };
  c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
}
const ROOMACT={
  enter:d=>enterRoom(+d.id),leave:leaveRoom,redit:()=>{if(room.fp&&!room.edit)toggleRoomView();room.edit=!room.edit;room.sel=null;syncRoomUi()},rshop:openFurnShop,buyfurn:d=>buyFurn(d.k),
  rsell:()=>{const f=room.sel;if(!f)return;const d=FURN[f.f];modal(`<h2>بيع ${esc(d[0])}؟</h2><p class="sub">تسترجع نصف السعر فقط.</p>`,[['بيع','red',()=>{closeModal();if(room&&room.list.includes(f))sellFurn(f)}],['إلغاء','',closeModal]])},tvnext:()=>tvCh(1),tvprev:()=>tvCh(-1),tvoff:tvOff,
  rview:toggleRoomView,rinteract:()=>{if(room.sel)interactFurn(room.sel)}
};
