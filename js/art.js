'use strict';
/* الرسوم البكسلية المولّدة بالكود: الشخصيات (طبقات) والمباني (مراحل) والفخاخ والأسلحة */
const OUT='#07060d';
function cnv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function shade(hex,k){const n=parseInt(hex.slice(1),16);const f=v=>clamp(Math.round(v*k),0,255);return`rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`}
function hexOf(c){if(c[0]==='#')return c;const m=c.match(/\d+/g);return'#'+m.slice(0,3).map(v=>(+v).toString(16).padStart(2,'0')).join('')}
function outline(c){
  const t=cnv(c.width,c.height),tx=t.getContext('2d');tx.drawImage(c,0,0);tx.globalCompositeOperation='source-in';tx.fillStyle=OUT;tx.fillRect(0,0,c.width,c.height);
  const o=cnv(c.width,c.height),x=o.getContext('2d');
  for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])x.drawImage(t,dx,dy);x.drawImage(c,0,0);return o;
}

/* ---------- الشخصية: 14x20 داخل لوحة 18x24 ---------- */
const LONG_TOPS=['thobe','robe','abaya','dress','gown'];
function paintPerson(x,L,o){
  const O=2,Y=2,sk=SKIN_C[L.skin|0]||SKIN_C[0],skd=shade(sk,.82);
  const P=(a,b,w,h,c)=>{x.fillStyle=c;x.fillRect(a+O,b+Y,w,h)};
  const hairId=L.hair||'short',hc=HAIR_C[L.hairC|0]||HAIR_C[0],top=L.top||'tee',bot=L.bottom||'jeans';
  const tc=o.topC||TOP_C[L.topC|0]||TOP_C[1],metal=o.metal||'#9aa3b5',fr=o.frame|0,long=LONG_TOPS.includes(top);
  const female=L.g==='f';
  const hairF=female&&['bald','buzz','short','spiky','mohawk'].includes(hairId)?'bob':hairId;
  // الظهر
  const cp=L.cape||'none';
  if(cp==='red'||cp==='blue'||cp==='black'){const c={red:'#c0392b',blue:'#2f6fd0',black:'#2a2a34'}[cp];P(2,9,10,10,c);P(2,17,10,2,shade(c,.7))}
  else if(cp==='angel'){for(const s of[0,1]){const bx=s?11:-1;P(bx,6,4,3,'#fff');P(bx,9,4,4,'#e8f0ff');P(s?12:-2,8,2,3,'#fff')}}
  else if(cp==='dragon'){for(const s of[0,1]){const bx=s?11:-1;P(bx,5,4,2,'#7a1f2a');P(bx,7,4,5,'#b03040');P(s?13:-3,7,1,2,'#ff7a5a')}}
  if(o.aura){x.fillStyle=o.aura+'55';x.fillRect(O-1,Y+18,16,3)}
  // الساقان
  const lh=3+(fr?0:1),rh=3+(fr?1:0);
  const botC={skirt:'#2a2a34',jeans:'#2f4a8a',black:'#2a2a34',shorts:'#2f4a8a',camo:'#556b3a',gold:'#d8a020'}[bot]||'#2f4a8a';
  if(!long){
    if(bot==='skirt'){x.fillStyle=shade(tc,.85);x.fillRect(O+2,Y+14,11,4);x.fillStyle=shade(tc,.6);x.fillRect(O+2,Y+17,11,1)}
    P(4,15,3,lh+1,bot==='shorts'?sk:botC);P(8,15,3,rh+1,bot==='shorts'?sk:botC);
    if(bot==='shorts'){P(4,15,3,2,botC);P(8,15,3,2,botC)}
    if(bot==='camo'){x.fillStyle='#3a4a28';x.fillRect(O+5,Y+16,1,1);x.fillRect(O+9,Y+17,1,1)}
  }
  const shoe=SHOE_C[L.shoes|0]||SHOE_C[0];
  P(4,15+lh+1,3,2,shoe);P(8,15+rh+1,3,2,shoe);
  // الجذع والأكمام
  const arm=(sx,c,len)=>{P(sx,9,2,len,c);P(sx,9+len,2,2,sk)};
  if(top==='thobe'){P(3,9,9,11,'#f4f4f8');P(3,19,9,1,'#d0d0dc');arm(1,'#f4f4f8',5);arm(12,'#f4f4f8',5);P(7,9,1,3,'#d0d0dc')}
  else if(top==='robe'){P(3,9,9,3,tc);P(2,12,11,8,tc);P(2,12,11,1,shade(tc,1.3));arm(0,shade(tc,.9),5);arm(13,shade(tc,.9),5);P(7,9,1,11,'#ffcc29')}
  else if(top==='abaya'){P(3,9,9,3,'#16161e');P(2,12,11,8,'#16161e');arm(0,'#16161e',5);arm(13,'#16161e',5);P(2,19,11,1,'#d8a020');P(3,9,9,1,'#d8a020')}
  else if(top==='dress'){P(3,9,9,5,tc);P(2,14,11,6,tc);P(2,19,11,1,shade(tc,.7));arm(1,tc,2);arm(12,tc,2);P(3,13,9,1,shade(tc,1.3))}
  else if(top==='gown'){P(3,9,9,5,tc);P(1,14,13,6,tc);P(1,19,13,1,'#ffcc29');arm(1,tc,2);arm(12,tc,2);P(3,13,9,1,'#ffcc29')}
  else if(top==='blouse'){P(3,9,9,6,tc);P(6,9,3,2,'#fff');arm(1,tc,3);arm(12,tc,3);P(3,14,9,1,shade(tc,.75))}
  else if(top==='armor'){P(3,9,9,7,metal);P(3,13,9,1,shade(metal,.7));P(0,8,4,3,shade(metal,1.2));P(11,8,4,3,shade(metal,1.2));arm(1,shade(metal,.85),3);arm(12,shade(metal,.85),3);P(6,10,3,2,'#ffcc29')}
  else if(top==='tunic'){P(3,9,9,6,tc==='#2a2a34'?'#6b4a32':tc);P(3,13,9,1,'#ffcc29');P(3,9,9,1,shade(tc,1.25));arm(1,'#6b4a32',3);arm(12,'#6b4a32',3)}
  else if(top==='jacket'){P(3,9,9,6,tc);P(7,9,1,6,shade(tc,1.4));arm(1,tc,5);arm(12,tc,5);P(3,14,9,1,shade(tc,.7))}
  else if(top==='hoodie'){P(3,9,9,6,tc);P(4,8,7,2,shade(tc,.8));P(6,12,3,2,shade(tc,.8));arm(1,tc,5);arm(12,tc,5)}
  else if(top==='suit'){P(3,9,9,7,'#2a2a34');P(6,9,3,5,'#f4f4f8');P(7,10,1,4,'#c0392b');arm(1,'#2a2a34',5);arm(12,'#2a2a34',5)}
  else{P(3,9,9,6,tc);arm(1,tc,3);arm(12,tc,3);P(3,14,9,1,shade(tc,.75))}
  if(top!=='gown'&&top!=='thobe'&&top!=='robe'&&top!=='abaya'&&top!=='dress'&&top!=='armor')P(3,15,9,1,'#3a2418'); // حزام
  // الرأس
  P(5,8,5,1,skd);P(4,3,7,6,sk);P(4,8,7,1,skd);
  P(5,5,1,1,OUT);P(9,5,1,1,OUT);
  if(female){P(4,4,1,1,OUT);P(10,4,1,1,OUT);P(5,6,1,1,'#ff9aa8');P(9,6,1,1,'#ff9aa8');P(7,7,2,1,'#d0405a')}else P(7,7,2,1,skd);
  const face=L.face||'none';
  if(face==='glasses'){P(4,4,3,3,'#2a2a34');P(8,4,3,3,'#2a2a34');P(5,5,1,1,'#bfefff');P(9,5,1,1,'#bfefff');P(7,5,1,1,'#2a2a34')}
  else if(face==='shades'){P(4,4,7,2,'#111');P(4,6,1,1,'#111');P(10,6,1,1,'#111')}
  else if(face==='mustache')P(5,6,5,1,hc);
  else if(face==='beard'){P(4,7,7,3,hc);P(6,7,3,1,skd)}
  else if(face==='handlebar'){P(3,6,9,1,hc);P(2,5,1,2,hc);P(12,5,1,2,hc);P(1,4,1,2,hc);P(13,4,1,2,hc)}   // شنب طويل ملتوي
  else if(face==='walrus'){P(4,6,7,2,hc);P(3,7,1,2,hc);P(11,7,1,2,hc)}                                    // شنب كثيف
  else if(face==='bigbeard'){P(4,6,7,1,hc);P(3,7,9,4,hc);P(4,11,7,2,hc);P(6,7,3,1,skd)}                    // لحية طويلة
  else if(face==='goatee'){P(5,6,5,1,hc);P(6,8,3,3,hc)}
  // الشعر
  const hs=(a,b,w,h)=>P(a,b,w,h,hc);
  switch(hairF){
    case'bob':hs(4,2,7,2);hs(3,3,2,7);hs(10,3,2,7);hs(4,4,3,1);break;
    case'braid':hs(4,2,7,2);hs(3,3,2,4);hs(10,3,2,4);hs(11,6,2,9);hs(11,14,2,1);break;
    case'buzz':hs(4,3,7,1);break;
    case'short':hs(4,2,7,2);hs(4,4,1,2);hs(10,4,1,2);break;
    case'spiky':hs(4,2,7,2);hs(4,1,1,1);hs(6,0,1,2);hs(8,0,1,2);hs(10,1,1,1);break;
    case'long':hs(4,2,7,2);hs(3,3,2,9);hs(10,3,2,9);break;
    case'pony':hs(4,2,7,2);hs(4,4,1,2);hs(10,4,1,2);hs(11,4,2,6);break;
    case'bun':hs(4,2,7,2);hs(4,4,1,2);hs(10,4,1,2);hs(6,0,3,2);break;
    case'afro':hs(2,0,11,4);hs(2,4,2,4);hs(11,4,2,4);break;
    case'mohawk':hs(6,0,3,4);break;
  }
  // القبعات
  const hat=L.hat||'none',gold='#ffcc29';
  switch(hat){
    case'kufi':P(4,1,7,3,'#f4f4f8');P(4,2,7,1,'#c0c0d0');break;
    case'ghutra':P(3,1,9,3,'#f4f4f8');P(3,4,2,7,'#f4f4f8');P(10,4,2,7,'#f4f4f8');P(3,2,9,1,'#16161e');P(4,1,7,1,'#d0d0dc');break;
    case'shemagh':P(3,1,9,3,'#c0392b');P(3,4,2,7,'#e8e8f0');P(10,4,2,7,'#e8e8f0');P(3,2,9,1,'#16161e');P(5,1,1,1,'#fff');P(8,1,1,1,'#fff');P(4,6,1,1,'#c0392b');P(10,8,1,1,'#c0392b');break;
    case'helmet':P(3,1,9,4,metal);P(3,4,1,3,metal);P(11,4,1,3,metal);P(7,4,1,3,shade(metal,.8));P(4,1,7,1,shade(metal,1.3));break;
    case'goldhelm':P(3,1,9,4,gold);P(3,4,1,3,gold);P(11,4,1,3,gold);P(7,0,1,2,'#c0392b');P(6,-1,3,1,'#c0392b');P(4,1,7,1,'#fff3c0');break;
    case'fez':P(5,-1,6,4,'#b02a2a');P(5,-2,6,1,'#7a1a1a');P(11,0,1,4,gold);break;
    case'cowboy':P(2,2,11,2,'#8a5a2a');P(4,-1,7,4,'#a06a30');P(4,2,7,1,'#4a3226');break;
    case'wizard':P(2,2,11,2,'#4a2f8a');P(4,-1,7,3,'#5a3aa0');P(6,-4,3,3,'#5a3aa0');P(7,-5,1,2,'#5a3aa0');P(6,1,3,1,gold);break;
    case'pirate':P(2,1,11,3,'#1a1a22');P(4,-1,7,2,'#1a1a22');P(6,0,3,1,'#f4f4f8');break;
    case'viking':P(3,1,9,4,'#9aa3b5');P(1,0,2,3,'#f4f4f8');P(12,0,2,3,'#f4f4f8');P(1,3,2,1,'#f4f4f8');P(12,3,2,1,'#f4f4f8');P(4,1,7,1,'#c9d3e6');break;
    case'ninja':P(3,2,9,3,'#1a1a22');P(3,5,9,5,'#1a1a22');P(4,5,7,2,sk);P(5,5,1,1,OUT);P(9,5,1,1,OUT);break;
    case'bow':P(8,1,2,2,'#ff5a8a');P(11,1,2,2,'#ff5a8a');P(10,1,1,2,'#c02a5a');break;
    case'crown':P(4,0,7,3,gold);P(4,-2,1,2,gold);P(7,-2,1,2,gold);P(10,-2,1,2,gold);P(6,1,1,1,'#e0334f');P(9,1,1,1,'#2fa8ff');break;
    case'halo':P(4,-3,7,1,gold);P(3,-2,1,1,gold);P(11,-2,1,1,gold);P(4,-1,7,1,'#ffe88a');break;
  }
  if(o.sparkle){x.fillStyle='#fff';x.fillRect(O+1,Y+2,1,1);x.fillRect(O+13,Y+6,1,1);x.fillRect(O+12,Y+14,1,1)}
}
const _ps={};
function personSprite(L,o={}){
  const key=JSON.stringify([L,o.frame|0,o.metal||0,o.topC||0,o.aura||0,o.sparkle||0]);
  if(_ps[key])return _ps[key];
  const c=cnv(18,24),x=c.getContext('2d');paintPerson(x,L,o);return _ps[key]=outline(c);
}
function troopLook(type,lv){
  const T=TROOPS[type],t=tierOf(lv),L={...T.look,g:'m'};
  const o={metal:TIERCOL[Math.max(2,t)]};
  if(t>=1){o.topC=TIERCOL[t];if(['tee','jacket','hoodie','tunic','robe'].includes(L.top)&&t>=2)L.topC=L.topC}
  if(t>=3&&!L.cape)L.cape='red';
  if(t>=6&&L.cape==='red')L.cape='blue';
  if(t>=8)L.cape='dragon';
  if(t>=5)o.aura=TIERCOL[t];
  if(t>=9)o.sparkle=1;
  if(t>=2&&L.hat==='none')L.hat='helmet';
  return{L,o};
}
const _cs={};
function critSprite(kind,lv,fr){
  const key=kind+lv+fr;if(_cs[key])return _cs[key];
  const t=tierOf(lv),C=TIERCOL[t],c=cnv(26,26),x=c.getContext('2d'),R=(a,b,w,h,col)=>{x.fillStyle=col;x.fillRect(a,b,w,h)};
  const dk=shade(hexOf(C),.55);
  if(kind==='bat'){R(10,10,6,6,'#3a2a4a');R(9,8,2,3,'#3a2a4a');R(15,8,2,3,'#3a2a4a');R(11,11,1,1,'#ff3d5a');R(14,11,1,1,'#ff3d5a');
    const w=fr?4:7;R(2,w,8,3,dk);R(16,w,8,3,dk);R(1,w+2,3,3,'#2a1a3a');R(22,w+2,3,3,'#2a1a3a');R(3,w+1,6,2,C);R(17,w+1,6,2,C)}
  else if(kind==='drone'){R(8,10,10,6,'#7a80a0');R(9,11,8,3,'#4a4f66');R(12,12,2,2,'#ff3d5a');R(7,14,12,1,'#222');
    R(3,7+fr,6,1,C);R(17,7+fr,6,1,C);R(5,8,1,3,'#555');R(20,8,1,3,'#555');R(11,16,4,2,'#555')}
  else if(kind==='dragon'){R(7,11,12,8,dk);R(8,12,10,5,'#3a8a4a');R(16,8,6,5,'#3a8a4a');R(21,9,3,2,C);R(19,9,1,1,'#fff');R(3,15,5,3,'#3a8a4a');R(1,17,3,2,C);
    const w=fr?3:6;R(8,w,4,8,C);R(12,w+1,4,7,shade(hexOf(C),.8));R(10,19,2,3,dk);R(15,19,2,3,dk);R(17,7,1,2,C)}
  else if(kind==='golem'){R(5,6,16,14,'#7a7f8a');R(6,7,14,5,'#9aa0ac');R(8,9,3,2,C);R(15,9,3,2,C);R(2,9,4,9,'#6a6f7a');R(20,9,4,9,'#6a6f7a');R(7,20,5,4+fr,'#5a5f6a');R(14,20,5,4+(1-fr),'#5a5f6a');R(5,13,16,1,'#5a5f6a')}
  else if(kind==='phoenix'){R(10,9,6,9,'#ff8a2a');R(11,7,4,3,'#ffcc29');R(15,8,3,1,'#ffcc29');R(12,8,1,1,'#222');
    const w=fr?3:7;R(2,w,8,5,'#ff5a2a');R(16,w,8,5,'#ff5a2a');R(4,w+1,5,3,'#ffcc29');R(17,w+1,5,3,'#ffcc29');R(11,18,4,4+fr,'#ff3d1a');R(10,20,2,3,'#ffcc29');R(14,20,2,3,'#ffcc29')}
  return _cs[key]=outline(c);
}
function troopSprites(type,lv){
  if(TROOPS[type].crit)return[critSprite(TROOPS[type].crit,lv,0),critSprite(TROOPS[type].crit,lv,1)];
  const{L,o}=troopLook(type,lv);
  return[personSprite(L,{...o,frame:0}),personSprite(L,{...o,frame:1})];
}
function heroSprites(look,lv){
  const t=tierOf(lv),o={metal:TIERCOL[Math.max(2,t)]};
  if(t>=5)o.aura=TIERCOL[t];if(t>=9)o.sparkle=1;
  return[personSprite(look,{...o,frame:0}),personSprite(look,{...o,frame:1})];
}
/* أسلحة صغيرة تُرسم في اليد */
const _ws={};
function weaponSprite(id){
  if(_ws[id])return _ws[id];
  const c=cnv(14,14),x=c.getContext('2d'),R=(a,b,w,h,col)=>{x.fillStyle=col;x.fillRect(a,b,w,h)};
  const wood='#8a5a2a',steel='#d7dde5';
  switch(id){
    case'sword':R(2,6,10,2,steel);R(1,5,2,4,wood);R(11,6,2,2,'#fff');break;
    case'spear':R(1,6,12,1,wood);R(11,5,3,3,steel);break;
    case'axe':R(1,6,10,1,wood);R(8,3,4,6,steel);break;
    case'daggers':R(3,5,7,1,steel);R(3,8,7,1,steel);R(1,5,2,1,wood);R(1,8,2,1,wood);break;
    case'hammer':R(1,6,10,1,wood);R(9,3,4,7,'#7a80a0');break;
    case'bow':R(5,1,2,12,wood);R(7,2,1,10,'#fff');break;
    case'crossbow':R(2,6,10,2,wood);R(8,2,2,10,'#555');R(2,5,8,1,'#ccc');break;
    case'staff':R(1,7,11,1,wood);R(10,4,4,4,'#ff8a2a');R(11,5,2,2,'#ffcc29');break;
    case'wand':R(1,7,9,1,wood);R(9,4,4,4,'#3ddc5a');R(10,5,2,2,'#fff');break;
    case'bomb':R(4,4,6,6,'#222');R(5,5,2,2,'#555');R(7,2,2,2,'#ffcc29');break;
    case'keg':R(3,3,8,9,'#8a5a2a');R(3,5,8,1,'#222');R(3,9,8,1,'#222');R(6,1,2,2,'#ff3d5a');break;
    case'pistol':R(3,6,7,2,'#555');R(3,8,2,3,wood);R(9,5,2,1,'#888');break;
    case'musket':R(1,7,12,1,wood);R(7,6,6,1,'#777');R(2,8,2,2,wood);break;
    case'shuriken':R(5,2,4,10,'#cfd8e6');R(2,5,10,4,'#cfd8e6');R(6,6,2,2,'#555');break;
    case'katana':R(2,6,10,1,steel);R(1,5,3,3,'#222');R(11,6,2,1,'#fff');break;
    case'club':R(1,6,8,2,wood);R(8,4,4,6,'#6b4a32');break;
    case'flail':R(1,7,6,1,wood);R(6,5,2,1,'#888');R(8,3,5,5,'#7a80a0');break;
    case'whip':R(1,7,5,1,wood);R(5,5,3,1,'#c08040');R(8,3,4,1,'#c08040');R(11,3,2,3,'#c08040');break;
    case'scythe':R(1,7,11,1,wood);R(8,2,5,2,steel);R(11,3,2,5,steel);break;
    case'trident':R(1,7,12,1,wood);R(10,3,1,9,'#7fd6ff');R(12,3,1,4,'#7fd6ff');R(8,3,1,4,'#7fd6ff');break;
    case'laser':R(2,6,8,3,'#555');R(10,7,3,1,'#5ef2ff');R(3,5,3,1,'#888');break;
    case'rocket':R(2,5,10,4,'#4a5a4a');R(11,6,2,2,'#ff3d5a');R(2,4,3,1,'#777');break;
    case'sling':R(2,6,2,5,wood);R(2,6,8,1,'#c8b890');R(9,5,2,3,'#bdb3a0');break;
    case'claw':R(3,5,1,4,'#fff');R(5,5,1,4,'#fff');R(7,5,1,4,'#fff');break;
    case'breath':R(3,5,8,4,'#ff8a2a');R(8,6,4,2,'#ffcc29');break;
    case'stone':R(3,4,7,6,'#8a8f9a');R(4,5,2,2,'#aab');break;
    case'spark':R(1,7,10,1,wood);R(9,3,4,6,'#bff3ff');R(10,4,2,4,'#fff');break;
    case'banner':R(5,1,1,12,wood);R(6,1,6,5,'#c0392b');R(7,2,2,2,'#ffcc29');break;
    case'fists':R(3,4,5,5,'#f2c8a0');R(3,4,5,1,'#fff');break;
  }
  return _ws[id]=outline(c);
}

/* ---------- المباني بمراحل (10 مراحل تتغير بتطور المستوى) ---------- */
const WALLC=[['#9a7a52','#6b4a32'],['#b8865a','#8a5a3a'],['#9aa3b5','#6e7690'],['#c9d3e6','#8e9ab8'],['#e8c050','#a07a10'],['#d0405a','#8a1f38'],['#4aa8ff','#1f5fa8'],['#4adc7a','#1f8a4a'],['#6a52b0','#2a1f4a'],['#fff3c0','#d8a020']];
const ROOFC=['#a07a32','#a0522d','#b03a3a','#4a6ab0','#d8a020','#8a2a8a','#1f8aa8','#2a8a4a','#3a2a7a','#ffd34d'];
function Bx(x,a,b,w,h,c,d){x.fillStyle=OUT;x.fillRect(a,b,w,h);x.fillStyle=c;x.fillRect(a+1,b+1,w-2,h-2);if(d){x.fillStyle=d;x.fillRect(a+1,b+h-3,w-2,2)}}
function roof(x,cx,y,w,h,c){for(let i=0;i<h;i++){const ww=Math.round(w*(1-i/h));x.fillStyle=OUT;x.fillRect(cx-ww/2-1,y+h-i-1,ww+2,1);x.fillStyle=i%2?shade(c,.85):c;x.fillRect(cx-ww/2,y+h-i-1,ww,1)}}
function flagSpr(x,a,b,c){x.fillStyle=OUT;x.fillRect(a,b,1,9);x.fillStyle=c;x.fillRect(a+1,b,5,3);x.fillStyle=shade(c,.7);x.fillRect(a+1,b+2,5,1)}
function glow(x,W,H,t){if(t<8)return;x.fillStyle=(t===9?'#fff3c0':'#8a6aff')+'55';x.fillRect(2,H-5,W-4,3)}
const PAINT={
  hall(x,W,H,t){
    const wc=WALLC[t],rc=ROOFC[t],bw=[26,34,40,48,52,54,56,58,60,62][t],bh=[16,20,24,28,32,34,36,38,40,42][t],cx=W/2,by=H-3;
    x.fillStyle='#0006';x.fillRect(cx-bw/2-2,by-2,bw+4,5);
    if(t>=2)for(const s of[-1,1]){const tw=10,th=bh+12,tx=Math.round(cx+s*(bw/2-2)-tw/2);Bx(x,tx,by-th,tw,th,wc[0],wc[1]);roof(x,tx+tw/2,by-th-7,tw+4,8,rc);if(t>=4)flagSpr(x,tx+tw/2,by-th-14,'#e0334f')}
    Bx(x,cx-bw/2,by-bh,bw,bh,wc[0],wc[1]);
    roof(x,cx,by-bh-(t<2?8:12),bw+6,t<2?9:13,rc);
    if(t>=5){x.fillStyle=OUT;x.fillRect(cx-4,by-bh-24,8,8);x.fillStyle='#ffcc29';x.fillRect(cx-3,by-bh-23,6,6);x.fillStyle='#fff';x.fillRect(cx-1,by-bh-22,2,2)}
    Bx(x,cx-4,by-12,9,12,'#3a2418',null);x.fillStyle='#ffcc29';x.fillRect(cx+2,by-6,1,1);
    for(const wx of[-14,10])if(bw>30){x.fillStyle=OUT;x.fillRect(cx+wx-1,by-bh+5,7,7);x.fillStyle=t>3?'#ffcc29':'#9edcff';x.fillRect(cx+wx,by-bh+6,5,5)}
    if(t<2){x.fillStyle='#e0b050';x.fillRect(cx-bw/2+2,by-bh-4,bw-4,2)}
    if(t>=3)flagSpr(x,cx-1,by-bh-(t<5?24:32),'#ff3d5a');
    glow(x,W,H,t);
  },
  hut(x,W,H,t){const wc=WALLC[Math.min(t,5)],cx=W/2,by=H-2;x.fillStyle='#0006';x.fillRect(4,by-2,W-8,4);Bx(x,6,by-14,W-12,14,wc[0],wc[1]);roof(x,cx,by-24,W,11,ROOFC[Math.min(t,5)]);Bx(x,cx-3,by-9,6,9,'#3a2418');x.fillStyle='#c0c0c8';x.fillRect(W-10,by-8,5,2);x.fillStyle='#8a5a2a';x.fillRect(W-8,by-8,1,6)},
  gmine(x,W,H,t){
    const cx=W/2,by=H-3,wc=WALLC[t];x.fillStyle='#0006';x.fillRect(2,by-2,W-4,5);
    x.fillStyle=OUT;x.beginPath();x.moveTo(2,by);x.lineTo(14,by-28);x.lineTo(28,by-18);x.lineTo(36,by-30);x.lineTo(W-2,by);x.fill();
    x.fillStyle='#8a6a4a';x.beginPath();x.moveTo(4,by-1);x.lineTo(14,by-26);x.lineTo(28,by-16);x.lineTo(36,by-28);x.lineTo(W-4,by-1);x.fill();
    Bx(x,cx-8,by-16,16,16,'#1a1210');Bx(x,cx-10,by-18,3,18,wc[0],wc[1]);Bx(x,cx+7,by-18,3,18,wc[0],wc[1]);Bx(x,cx-10,by-20,20,3,wc[0],wc[1]);
    const n=1+Math.min(5,t);for(let i=0;i<n;i++){x.fillStyle=OUT;x.fillRect(5+i*7,by-6-(i%2)*2,6,5);x.fillStyle=t>=4?'#fff3c0':'#ffcc29';x.fillRect(6+i*7,by-5-(i%2)*2,4,3)}
    if(t>=3){x.fillStyle='#444';x.fillRect(cx-14,by-2,28,1);x.fillStyle=OUT;x.fillRect(W-14,by-10,9,6);x.fillStyle='#ffcc29';x.fillRect(W-13,by-12,7,3)}
    if(t>=6)flagSpr(x,W-8,by-34,'#ffcc29');glow(x,W,H,t);
  },
  imine(x,W,H,t){
    const cx=W/2,by=H-3,wc=WALLC[t];x.fillStyle='#0006';x.fillRect(2,by-2,W-4,5);
    x.fillStyle=OUT;x.beginPath();x.moveTo(2,by);x.lineTo(10,by-24);x.lineTo(24,by-30);x.lineTo(38,by-22);x.lineTo(W-2,by);x.fill();
    x.fillStyle='#5a5a6a';x.beginPath();x.moveTo(4,by-1);x.lineTo(11,by-22);x.lineTo(24,by-28);x.lineTo(37,by-20);x.lineTo(W-4,by-1);x.fill();
    Bx(x,cx-7,by-15,14,15,'#0e0c12');Bx(x,cx-9,by-17,18,3,wc[0],wc[1]);
    Bx(x,W-14,by-22,9,22,'#4a3a3a');x.fillStyle='#ff8a2a';x.fillRect(W-12,by-8,5,4);x.fillStyle='#aaa8';x.fillRect(W-12,by-30,5,5);if(t>=3)x.fillRect(W-14,by-36,6,5);
    for(let i=0;i<2+Math.min(4,t);i++){x.fillStyle=OUT;x.fillRect(4+i*6,by-5-(i%2)*2,6,5);x.fillStyle=TIERCOL[Math.max(2,Math.min(t,9))];x.fillRect(5+i*6,by-4-(i%2)*2,4,3)}
    glow(x,W,H,t);
  },
  camp(x,W,H,t){
    const wc=WALLC[t],rc=ROOFC[t],by=H-3;x.fillStyle='#0006';x.fillRect(2,by-2,W-4,5);
    for(const[tx,ty,s]of[[W*.28,by,.8],[W*.72,by,.8],[W*.5,by-6,1]]){const w=22*s,h=20*s;x.fillStyle=OUT;x.beginPath();x.moveTo(tx-w/2-1,ty);x.lineTo(tx,ty-h-1);x.lineTo(tx+w/2+1,ty);x.fill();x.fillStyle=rc;x.beginPath();x.moveTo(tx-w/2,ty-1);x.lineTo(tx,ty-h);x.lineTo(tx+w/2,ty-1);x.fill();x.fillStyle=shade(rc,.7);x.fillRect(tx-2,ty-8*s,4,8*s)}
    if(t>=2)flagSpr(x,W/2,by-36,'#ff3d5a');if(t>=5)flagSpr(x,W*.28,by-24,'#ffcc29');x.fillStyle=wc[0];x.fillRect(4,by-1,W-8,2);glow(x,W,H,t);
  },
  barracks(x,W,H,t){
    const wc=WALLC[t],rc=ROOFC[t],by=H-3;x.fillStyle='#0006';x.fillRect(2,by-2,W-4,5);
    Bx(x,4,by-26,W-8,26,wc[0],wc[1]);roof(x,W/2,by-38,W,13,rc);
    Bx(x,W/2-5,by-13,10,13,'#3a2418');x.fillStyle='#c0c0c8';x.fillRect(8,by-18,1,12);x.fillRect(W-10,by-18,1,12);x.fillRect(6,by-17,5,1);x.fillRect(W-12,by-17,5,1);
    if(t>=3)flagSpr(x,W/2,by-48,'#2fa8ff');if(t>=6){flagSpr(x,8,by-40,'#ffcc29');flagSpr(x,W-10,by-40,'#ffcc29')}glow(x,W,H,t);
  },
  yard(x,W,H,t){
    const wc=WALLC[t],by=H-3;x.fillStyle='#0006';x.fillRect(2,by-2,W-4,5);
    x.fillStyle=OUT;x.fillRect(2,by-20,W-4,20);x.fillStyle='#8a6a42';x.fillRect(4,by-18,W-8,16);x.fillStyle='#7a5a32';for(let i=0;i<W;i+=6)x.fillRect(4+i,by-18+(i%12?2:0),3,16);
    for(const px of[8,W-12]){Bx(x,px,by-24,4,10,'#8a5a2a');Bx(x,px-4,by-30,12,8,'#e8d9a8')}
    Bx(x,W/2-3,by-22,6,14,wc[0],wc[1]);x.fillStyle='#ff3d5a';x.fillRect(W/2-2,by-21,4,4);
    for(let i=0;i<Math.min(4,1+t);i++){x.fillStyle='#c0c0c8';x.fillRect(10+i*8,by-6,1,5);x.fillStyle='#ffcc29';x.fillRect(9+i*8,by-6,3,1)}glow(x,W,H,t);
  },
  cannon(x,W,H,t){const wc=WALLC[t],cx=W/2,by=H-2;x.fillStyle='#0006';x.fillRect(2,by-2,W-4,4);Bx(x,4,by-14,W-8,14,wc[0],wc[1]);Bx(x,6,by-18,W-12,5,shade(wc[0],1.2));x.fillStyle=OUT;x.fillRect(cx-5,by-24,10,10);x.fillStyle=t>=4?TIERCOL[t]:'#555a6a';x.fillRect(cx-4,by-23,8,8);if(t>=4)flagSpr(x,W-7,by-28,'#e0334f')},
  archer(x,W,H,t){const wc=WALLC[t],rc=ROOFC[t],cx=W/2,by=H-2;x.fillStyle='#0006';x.fillRect(4,by-2,W-8,4);Bx(x,8,by-26,W-16,26,wc[0],wc[1]);Bx(x,5,by-32,W-10,8,shade(wc[0],1.15));for(let i=0;i<3;i++){x.fillStyle=OUT;x.fillRect(6+i*7,by-35,3,4)}roof(x,cx,by-44,W-6,10,rc);x.fillStyle=OUT;x.fillRect(cx-1,by-20,3,6);x.fillStyle='#e8d9a8';x.fillRect(cx-3,by-30,5,4);x.fillStyle='#f2b98a';x.fillRect(cx-2,by-33,3,3)},
  mortar(x,W,H,t){const wc=WALLC[t],cx=W/2,by=H-3;x.fillStyle='#0006';x.fillRect(2,by-2,W-4,5);Bx(x,4,by-12,W-8,12,wc[0],wc[1]);x.fillStyle=OUT;x.beginPath();x.ellipse(cx,by-16,15,9,0,0,7);x.fill();x.fillStyle='#454a58';x.beginPath();x.ellipse(cx,by-16,13,7,0,0,7);x.fill();x.fillStyle='#14141c';x.beginPath();x.ellipse(cx,by-17,8,4,0,0,7);x.fill();if(t>=3){x.fillStyle=TIERCOL[t];x.fillRect(cx-13,by-12,26,2)}},
  fire(x,W,H,t){const wc=WALLC[t],cx=W/2,by=H-2;x.fillStyle='#0006';x.fillRect(4,by-2,W-8,4);Bx(x,8,by-18,W-16,18,wc[0],wc[1]);Bx(x,6,by-24,W-12,7,'#4a3a3a');x.fillStyle='#ff8a2a';x.fillRect(cx-4,by-34,8,10);x.fillStyle='#ffcc29';x.fillRect(cx-2,by-31,4,6);x.fillStyle='#ff3d5a';x.fillRect(cx-1,by-37,2,4)},
  ice(x,W,H,t){const wc=WALLC[t],cx=W/2,by=H-2;x.fillStyle='#0006';x.fillRect(4,by-2,W-8,4);Bx(x,8,by-16,W-16,16,'#5a78a0','#3a5878');for(const[dx,hh]of[[-5,22],[0,30],[5,20]]){x.fillStyle=OUT;x.fillRect(cx+dx-3,by-16-hh,6,hh);x.fillStyle='#bff3ff';x.fillRect(cx+dx-2,by-15-hh,4,hh-1);x.fillStyle='#fff';x.fillRect(cx+dx-1,by-14-hh,1,hh-4)}},
  tesla(x,W,H,t){const cx=W/2,by=H-2;x.fillStyle='#0006';x.fillRect(4,by-2,W-8,4);Bx(x,8,by-12,W-16,12,'#3a3a4a','#222');Bx(x,cx-3,by-30,6,20,'#7a80a0');x.fillStyle=OUT;x.fillRect(cx-6,by-38,12,10);x.fillStyle='#5ef2ff';x.fillRect(cx-5,by-37,10,8);x.fillStyle='#fff';x.fillRect(cx-2,by-35,4,4)},
  wall(x,W,H,t){const wc=WALLC[t];x.fillStyle=OUT;x.fillRect(0,0,W,H);x.fillStyle=wc[0];x.fillRect(1,1,W-2,H-5);x.fillStyle=shade(wc[0],1.25);x.fillRect(1,1,W-2,3);x.fillStyle=wc[1];x.fillRect(1,H-5,W-2,4);x.fillStyle=OUT;x.fillRect(W/2,4,1,5);x.fillRect(3,9,W-6,1);if(t>=4){x.fillStyle=TIERCOL[t];x.fillRect(2,2,2,2);x.fillRect(W-4,2,2,2)}},
  tree(x,W,H){const by=H-2;x.fillStyle='#0006';x.fillRect(4,by-2,W-8,4);Bx(x,W/2-3,by-12,6,12,'#6b4a32');x.fillStyle=OUT;x.beginPath();x.arc(W/2,by-20,13,0,7);x.fill();x.fillStyle='#2a8a3a';x.beginPath();x.arc(W/2,by-20,11,0,7);x.fill();x.fillStyle='#3ddc5a';x.beginPath();x.arc(W/2-3,by-24,5,0,7);x.fill()},
  rock(x,W,H){const by=H-2;x.fillStyle='#0006';x.fillRect(2,by-2,W-4,4);x.fillStyle=OUT;x.beginPath();x.ellipse(W/2,by-9,13,10,0,0,7);x.fill();x.fillStyle='#8a90a0';x.beginPath();x.ellipse(W/2,by-9,11,8,0,0,7);x.fill();x.fillStyle='#b4bac8';x.fillRect(W/2-6,by-14,6,3)},
  fountain(x,W,H,t){const cx=W/2,by=H-3;x.fillStyle=OUT;x.beginPath();x.ellipse(cx,by-6,14,8,0,0,7);x.fill();x.fillStyle='#9aa3b5';x.beginPath();x.ellipse(cx,by-6,12,6,0,0,7);x.fill();x.fillStyle='#2fa8ff';x.beginPath();x.ellipse(cx,by-7,9,4,0,0,7);x.fill();x.fillStyle='#bff3ff';x.fillRect(cx-1,by-18,2,10);x.fillRect(cx-4,by-15,1,5);x.fillRect(cx+3,by-15,1,5)},
  statue(x,W,H,t){const cx=W/2,by=H-3;Bx(x,cx-9,by-8,18,8,'#9aa3b5','#6e7690');x.fillStyle=OUT;x.fillRect(cx-5,by-26,10,18);x.fillStyle='#e8c050';x.fillRect(cx-4,by-25,8,16);x.fillRect(cx-3,by-32,6,6);x.fillStyle=OUT;x.fillRect(cx+4,by-30,2,14);x.fillStyle='#c9d3e6';x.fillRect(cx+4,by-29,1,12)},
  garden(x,W,H){const by=H-3;x.fillStyle='#2a6a3a';x.fillRect(2,by-10,W-4,10);x.fillStyle=OUT;x.fillRect(2,by-10,W-4,1);for(let i=0;i<W-8;i+=6){x.fillStyle=['#ff7ab0','#ffcc29','#fff','#9b4dff'][(i/6|0)%4];x.fillRect(5+i,by-8+(i%12?2:0),3,3);x.fillStyle='#3ddc5a';x.fillRect(6+i,by-5+(i%12?2:0),1,3)}},
  lamp(x,W,H){const cx=W/2,by=H-1;x.fillStyle=OUT;x.fillRect(cx-1,by-14,3,14);x.fillRect(cx-3,by-18,7,5);x.fillStyle='#ffcc29';x.fillRect(cx-2,by-17,5,3)},
  dummy(x,W,H){const cx=W/2,by=H-1;x.fillStyle=OUT;x.fillRect(cx-1,by-12,3,12);x.fillRect(cx-5,by-8,11,3);x.fillRect(cx-3,by-18,7,7);x.fillStyle='#d8b878';x.fillRect(cx-2,by-17,5,5);x.fillStyle='#c0392b';x.fillRect(cx-1,by-15,3,1)}
};
const _bs={};
function bldSprite(type,lv,tw,th){
  const t=tierOf(lv||1),key=type+'|'+t;
  if(_bs[key])return _bs[key];
  const it=IT[type]||{w:tw,h:th},W=it.w*TS,extra=['wall','dummy','lamp','garden'].includes(type)?0:['tree','rock','fountain'].includes(type)?10:26;
  const H=it.h*TS+extra,c=cnv(W,H),x=c.getContext('2d');
  (PAINT[type]||PAINT.hut)(x,W,H,t);
  return _bs[key]=c;
}
/* الفخاخ 16x16 */
const _ts={};
function trapSprite(type,faded){
  const key=type+(faded?'f':'');if(_ts[key])return _ts[key];
  const c=cnv(16,16),x=c.getContext('2d');
  if(type==='spike'){x.fillStyle=OUT;x.fillRect(1,5,14,10);x.fillStyle='#3a3a44';x.fillRect(2,6,12,8);x.fillStyle='#d7dde5';for(let i=0;i<4;i++){x.fillRect(3+i*3,3,2,5)}x.fillStyle='#fff';for(let i=0;i<4;i++)x.fillRect(3+i*3,3,1,2)}
  else if(type==='bomb'){x.fillStyle=OUT;x.beginPath();x.arc(8,9,6,0,7);x.fill();x.fillStyle='#444';x.beginPath();x.arc(8,9,5,0,7);x.fill();x.fillStyle='#ffcc29';x.fillRect(7,2,2,3);x.fillStyle='#ff3d5a';x.fillRect(7,1,2,1)}
  else if(type==='spring'){x.fillStyle=OUT;x.fillRect(2,11,12,4);x.fillStyle='#ff8a2a';x.fillRect(3,12,10,2);for(let i=0;i<3;i++){x.fillStyle=OUT;x.fillRect(4,3+i*3,8,2);x.fillStyle='#d7dde5';x.fillRect(5,3+i*3,6,1)}}
  else{x.fillStyle=OUT;x.beginPath();x.arc(8,8,7,0,7);x.fill();x.fillStyle='#bff3ff';x.beginPath();x.arc(8,8,6,0,7);x.fill();x.fillStyle='#fff';x.fillRect(7,3,2,10);x.fillRect(3,7,10,2)}
  if(faded){const o=cnv(16,16),ox=o.getContext('2d');ox.globalAlpha=.55;ox.drawImage(c,0,0);return _ts[key]=o}
  return _ts[key]=c;
}
/* سكان القرية */
function villagerSprite(i,frame){
  const looks=[{skin:2,hair:'short',hairC:0,hat:'kufi',top:'thobe',g:'m'},{skin:1,hair:'long',hairC:1,hat:'none',top:'abaya',g:'f'},{skin:3,hair:'bald',hairC:0,hat:'ghutra',top:'thobe',g:'m'},{skin:0,hair:'pony',hairC:3,hat:'none',top:'dress',topC:2,g:'f'},{skin:4,hair:'short',hairC:0,hat:'none',top:'tee',topC:3,g:'m'}];
  return personSprite(looks[i%looks.length],{frame});
}
const SPR={ /* أيقونات صغيرة للمنظور الأول والنقاط */
  coin:(()=>{const c=cnv(8,8),x=c.getContext('2d');x.fillStyle=OUT;x.fillRect(1,0,6,8);x.fillRect(0,1,8,6);x.fillStyle='#ffcc29';x.fillRect(1,1,6,6);x.fillStyle='#fff';x.fillRect(2,2,2,2);x.fillStyle='#ff8a2a';x.fillRect(5,5,1,1);return c})(),
  chest:(()=>{const c=cnv(12,10),x=c.getContext('2d');x.fillStyle=OUT;x.fillRect(0,0,12,10);x.fillStyle='#8a5a2a';x.fillRect(1,1,10,8);x.fillStyle='#ffcc29';x.fillRect(5,3,2,3);x.fillRect(1,4,10,1);return c})(),
  flag:(()=>{const c=cnv(8,9),x=c.getContext('2d');x.fillStyle=OUT;x.fillRect(0,0,1,9);x.fillStyle='#3ddc5a';x.fillRect(1,0,6,4);x.fillStyle='#fff';x.fillRect(2,1,2,2);return c})()
};
