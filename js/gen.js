'use strict';
/* مولّد القرى: أنماط متنوعة (حصن، متاهة، حلزون، جزر، صليب، أعمدة، حديقة فخاخ، مفتوحة) + بناء العالم من القائمة */
const ARCH={
  open:{n:'قرية مفتوحة',minT:1,diff:1,desc:'دفاعات قليلة وغنيمة سهلة',names:['واحة السلام','قرية النخيل','مزارع الورد','سوق الصحراء','وادي الأمان']},
  islands:{n:'جزر محصنة',minT:2,diff:2,desc:'أربع جزر بأسوار تفصل بينها',names:['جزر اللؤلؤ','أرخبيل الصقر','جزر العاصفة']},
  trapgarden:{n:'حديقة الفخاخ',minT:2,diff:3,desc:'دفاعات ضعيفة لكن الأرض مليئة بالمفاجآت',names:['حديقة الأشباح','روضة المكر','بستان المفاجآت']},
  cross:{n:'قرية الصليب',minT:3,diff:3,desc:'أسوار تقسمها لأربعة أرباع وقصر في المنتصف',names:['ملتقى الطرق','قرية الأربع جهات','مفترق الريح']},
  pillars:{n:'قرية الأعمدة',minT:3,diff:2,desc:'أعمدة متناثرة تحجب الرؤية',names:['غابة الأعمدة','أطلال الصخر','قرية الحجارة']},
  fortress:{n:'الحصن المنيع',minT:5,diff:4,desc:'سوران وبوابتان متعاكستان',names:['حصن الرمال','قلعة الأسد','حصن النسر']},
  spiral:{n:'متاهة الحلزون',minT:6,diff:4,desc:'حلقات أسوار ببوابات متبدلة تلف حول القصر',names:['حلزون الظلام','دوامة الرمل','لفة الأفعى']},
  maze:{n:'المتاهة الكبرى',minT:7,diff:5,desc:'ممرات ضيقة وفخاخ مخفية في كل زاوية',names:['متاهة الفراعنة','دهاليز الظلام','متاهة الجن']}
};
const VNAMES=['أبو سلمان','سالم','خالد','نورة','عبدالله','ريم','فهد','منى','ماجد','لمى','تركي','هيفاء'];
function archFor(T,rnd){const ok=Object.keys(ARCH).filter(k=>ARCH[k].minT<=T);return ok[(rnd()*ok.length)|0]}

function genVillage(seed,T,arch){
  seed>>>=0;const rnd=mulberry(seed),R=n=>(rnd()*n)|0,IW=WM.IW,IH=WM.IH;
  T=clamp(T|0,1,MAXLV);arch=arch||archFor(T,rnd);
  const occ=new Uint8Array(IW*IH),items=[];
  const free=(x,y,w,h)=>{if(x<0||y<0||x+w>IW||y+h>IH)return false;for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(occ[j*IW+i])return false;return true};
  const lvl=()=>clamp(T+4-R(3),1,MAXLV);
  const put=(t,x,y,lv)=>{
    const d=IT[t];if(!free(x,y,d.w,d.h))return false;
    for(let j=y;j<y+d.h;j++)for(let i=x;i<x+d.w;i++)occ[j*IW+i]=1;
    items.push({t,x,y,lv:lv??(d.k==='wall'?1:lvl())});return true;
  };
  const wall=(x,y)=>put('wall',x,y,1);
  const hline=(x0,x1,y,gaps)=>{for(let x=x0;x<=x1;x++)if(!gaps||!gaps.includes(x))wall(x,y)};
  const vline=(y0,y1,x,gaps)=>{for(let y=y0;y<=y1;y++)if(!gaps||!gaps.includes(y))wall(x,y)};
  const ring=(x0,y0,x1,y1,gaps=[])=>{
    const g=(x,y)=>gaps.some(q=>q[0]===x&&q[1]===y);
    for(let x=x0;x<=x1;x++){if(!g(x,y0))wall(x,y0);if(!g(x,y1))wall(x,y1)}
    for(let y=y0+1;y<y1;y++){if(!g(x0,y))wall(x0,y);if(!g(x1,y))wall(x1,y)}
  };
  const cnt=(t,bonus=0)=>Math.max(0,limOf(t,T)+bonus);
  const scatter=(t,n,x0,y0,x1,y1)=>{let ok=0;const d=IT[t];for(let k=0;k<90&&ok<n;k++){if(put(t,x0+R(Math.max(1,x1-x0-d.w+2)),y0+R(Math.max(1,y1-y0-d.h+2)))){ok++}}return ok};
  const furnish=(regions,spec)=>{for(const t in spec){let left=spec[t];for(let k=0;k<regions.length*3&&left>0;k++){const r=regions[k%regions.length];left-=scatter(t,1,...r)}}};
  const hallAt=(x,y)=>{if(!put('hall',x,y,T))scatter('hall',1,10,8,19,15)};
  const eco=(a=0)=>({gmine:Math.min(cnt('gmine'),2+a),imine:Math.min(cnt('imine'),1+a),camp:Math.min(cnt('camp'),2),barracks:1,hut:Math.min(cnt('hut'),2)});
  const defs=(m=1,bonus=0)=>({cannon:Math.ceil(cnt('cannon',bonus)*m),archer:Math.ceil(cnt('archer',bonus)*m),mortar:Math.ceil(cnt('mortar')*m),fire:Math.ceil(cnt('fire')*m),ice:Math.ceil(cnt('ice')*m),tesla:Math.ceil(cnt('tesla')*m)});
  const traps=(r,spec)=>{for(const t in spec){const n=Math.min(spec[t],cnt(t,3));let ok=0;for(let k=0;k<150&&ok<n;k++){if(put(t,r[0]+R(r[2]-r[0]+1),r[1]+R(r[3]-r[1]+1),Math.max(1,T+2-R(3))))ok++}}};
  const all=[1,1,IW-2,IH-2];
  switch(arch){
    case'open':{
      hallAt(12+R(4),9+R(3));
      furnish([all],{...eco(2),...defs(.6)});
      scatter('tree',4,0,0,IW-1,IH-1);scatter('rock',2,0,0,IW-1,IH-1);traps(all,{spike:2,bomb:1});
      for(let i=0;i<8;i++)wall(R(IW),R(IH));
      break}
    case'fortress':{
      ring(3,3,26,20,[[8,20]]);ring(9,7,20,16,[[20,11]]);hallAt(13,10);
      put('cannon',5,5);put('cannon',23,5);put('cannon',5,17);put('cannon',23,17);
      furnish([[4,8,8,16],[21,8,25,16]],{...eco(1)});
      furnish([[10,8,19,15],[4,4,25,6],[4,17,25,19]],defs(1.2,1));
      furnish([[0,0,2,IH-1],[27,0,IW-1,IH-1],[0,21,IW-1,IH-1]],{hut:cnt('hut'),camp:1});
      traps([4,4,25,19],{bomb:4,spring:2,freeze:1,spike:2});
      break}
    case'maze':{
      const X0=1,Y0=1,W=27,H=21,wl=new Uint8Array(IW*IH);
      for(let y=Y0;y<Y0+H;y++)for(let x=X0;x<X0+W;x++)wl[y*IW+x]=1;
      const st=[[X0+1,Y0+1]];wl[(Y0+1)*IW+X0+1]=0;
      while(st.length){
        const[cx,cy]=st[st.length-1],nb=[[2,0],[-2,0],[0,2],[0,-2]].filter(([dx,dy])=>{const nx=cx+dx,ny=cy+dy;return nx>X0&&ny>Y0&&nx<X0+W-1&&ny<Y0+H-1&&wl[ny*IW+nx]});
        if(!nb.length){st.pop();continue}
        const[dx,dy]=nb[R(nb.length)];wl[(cy+dy/2)*IW+cx+dx/2]=0;wl[(cy+dy)*IW+cx+dx]=0;st.push([cx+dx,cy+dy]);
      }
      const chamber=(t,x,y)=>{const d=IT[t];for(let j=y-1;j<y+d.h+1;j++)for(let i=x-1;i<x+d.w+1;i++)if(i>X0&&j>Y0&&i<X0+W-1&&j<Y0+H-1)wl[j*IW+i]=0;return put(t,x,y)};
      chamber('hall',13,9);
      const spots=[[4,3],[20,3],[4,16],[20,16],[12,3],[12,16],[4,9],[22,9],[8,12],[18,12]];
      const want=[...Object.entries({...eco(1),...defs(1,1)}).flatMap(([t,n])=>Array(n).fill(t))].filter(t=>t!=='hut'&&t!=='camp');
      want.slice(0,spots.length).forEach((t,i)=>{if(!chamber(t,spots[i][0]|1,spots[i][1]|1))chamber(t,spots[i][0],spots[i][1])});
      for(let y=Y0;y<Y0+H;y++)for(let x=X0;x<X0+W;x++)if(wl[y*IW+x]&&!occ[y*IW+x])wall(x,y);
      // الفخاخ في الممرات الفارغة
      traps([X0,Y0,X0+W-1,Y0+H-1],{bomb:6,spring:3,freeze:2,spike:3});
      furnish([[0,22,IW-1,IH-1]],{hut:1});
      break}
    case'spiral':{
      ring(3,3,26,20,[[6,20]]);ring(6,6,23,17,[[23,8]]);ring(9,9,20,14,[[9,12]]);
      hallAt(13,10);
      put('cannon',4,4);put('cannon',24,18);
      furnish([[0,0,IW-1,2],[0,21,IW-1,IH-1],[0,3,2,20],[27,3,IW-1,20]],{...eco(1),...defs(1,1)});
      furnish([[10,10,19,13]],{tesla:cnt('tesla'),mortar:cnt('mortar')});
      traps([4,4,25,19],{bomb:3,spring:2,freeze:1,spike:3});
      break}
    case'islands':{
      const isl=[[2,2],[19,2],[2,15],[19,15]];
      isl.forEach(([x,y],i)=>{ring(x,y,x+8,y+6,[[x+4,i<2?y+6:y]]);});
      ring(10,8,19,15,[[14,15]]);hallAt(13,9);
      isl.forEach(([x,y],i)=>{const t=['gmine','imine','camp','barracks'][i];if(cnt(t)>0||t==='barracks'||t==='camp')put(t,x+1,y+1);put(['cannon','archer','cannon','archer'][i],x+5,y+3)});
      furnish([[10,9,19,14]],{...defs(.7)});furnish([[0,8,IW-1,14],[10,0,19,IH-1]],{hut:cnt('hut'),gmine:1});
      traps(all,{bomb:2,spike:2,spring:1});
      break}
    case'cross':{
      hline(1,28,11,[6,7,22,23,12,13,14,15,16,17]);vline(1,22,14,[5,6,17,18,9,10,11,12,13,14]);
      ring(11,8,18,15,[[14,15],[11,12]]);hallAt(13,10);
      furnish([[1,1,13,10],[15,1,28,10],[1,12,13,22],[15,12,28,22]],{...eco(2),...defs(1,0)});
      traps(all,{bomb:3,spike:3,spring:1});
      break}
    case'pillars':{
      hallAt(13,10);
      for(let i=0;i<16;i++){const x=1+R(IW-3),y=1+R(IH-3);if(free(x,y,2,2)){wall(x,y);wall(x+1,y);wall(x,y+1);wall(x+1,y+1)}}
      furnish([all],{...eco(1),...defs(1)});scatter('tree',3,0,0,IW-1,IH-1);
      traps(all,{bomb:3,spike:3,spring:2});
      break}
    case'trapgarden':{
      hallAt(13,10);
      furnish([all],{...eco(1),...defs(.5)});
      traps(all,{bomb:9,spring:5,freeze:3,spike:8});
      for(let i=0;i<6;i++)wall(R(IW),R(IH));
      break}
  }
  if(!items.some(i=>i.t==='hall'))put('hall',13,10,T);
  // قوة القرية لتقدير الصعوبة
  const defPow=items.filter(i=>IT[i.t].k==='def').length,trapN=items.filter(i=>IT[i.t].k==='trap').length,walls=items.filter(i=>i.t==='wall').length;
  const stars=clamp(Math.round(ARCH[arch].diff*.6+defPow/6+trapN/12+walls/90),1,5);
  const gold=Math.round(250*Math.pow(T,1.45)*(.8+rnd()*.5)),nm=ARCH[arch].names[R(ARCH[arch].names.length)];
  return{name:nm,arch,th:T,items,civs:3+R(7),gold,iron:Math.round(gold*.5),wallLv:clamp(T+3,1,MAXLV),seed,stars,owner:VNAMES[R(VNAMES.length)],cc:COUNTRIES[R(COUNTRIES.length)][0],trophies:10+stars*6+Math.floor(T/3)};
}
/* القرى الخاصة: التدريب العملي ومعركة التعليم الأولى */
function genTutorialVillage(){
  const items=[{t:'hall',x:12,y:9,lv:1},{t:'gmine',x:4,y:4,lv:1},{t:'camp',x:19,y:4,lv:1},{t:'cannon',x:13,y:15,lv:1},{t:'hut',x:5,y:15,lv:1},{t:'tree',x:23,y:15},{t:'rock',x:2,y:10}];
  return{name:'قرية المبتدئين',arch:'open',th:1,items,civs:4,gold:150,iron:60,wallLv:1,seed:7,stars:1,owner:'مدرّب',cc:'SA',trophies:8,tutorial:true};
}
function genPracticeVillage(){
  const items=[];
  for(let i=0;i<6;i++)items.push({t:'dummy',x:6+i*3,y:6,lv:1});
  for(let i=0;i<4;i++)items.push({t:'dummy',x:8+i*4,y:12,lv:1});
  items.push({t:'hall',x:12,y:16,lv:10},{t:'cannon',x:4,y:12,lv:10},{t:'archer',x:24,y:12,lv:10},{t:'wall',x:10,y:10,lv:1},{t:'wall',x:11,y:10,lv:1},{t:'wall',x:12,y:10,lv:1},{t:'wall',x:13,y:10,lv:1},{t:'wall',x:14,y:10,lv:1});
  items.push({t:'spike',x:8,y:9,lv:5},{t:'bomb',x:16,y:8,lv:5},{t:'spring',x:20,y:9,lv:5},{t:'freeze',x:24,y:8,lv:5});
  return{name:'ساحة التدريب',arch:'open',th:10,items,civs:3,gold:0,iron:0,wallLv:10,seed:9,stars:1,owner:'المدرّب',cc:'SA',trophies:0,practice:true};
}

/* ---------- تنظيف القوائم القادمة من الحفظ أو من لاعب آخر ---------- */
function sanitizeItems(list,max=900){
  const out=[],occ=new Set();
  if(!Array.isArray(list))return out;
  for(const it of list){
    if(out.length>=max||!it||!IT[it.t])continue;
    const d=IT[it.t],x=Math.floor(num(it.x,0,WM.IW-1,-1)),y=Math.floor(num(it.y,0,WM.IH-1,-1));
    if(x<0||y<0||x+d.w>WM.IW||y+d.h>WM.IH)continue;
    let ok=true;for(let j=y;j<y+d.h&&ok;j++)for(let i=x;i<x+d.w;i++)if(occ.has(j*100+i)){ok=false;break}
    if(!ok)continue;
    for(let j=y;j<y+d.h;j++)for(let i=x;i<x+d.w;i++)occ.add(j*100+i);
    const o={t:it.t,x,y,lv:Math.floor(num(it.lv,0,MAXLV,1))};
    if(typeof it.id==='number')o.id=it.id|0;
    if(it.up&&typeof it.up==='object')o.up={end:num(it.up.end,0,Date.now()+864e5*30,0),total:num(it.up.total,1,864e5,60),to:Math.floor(num(it.up.to,1,MAXLV,1))};
    if(it.col)o.col=num(it.col,0,Date.now(),Date.now());
    out.push(o);
  }
  return out;
}

/* ---------- بناء عالم المعركة أو القرية من القائمة ---------- */
function buildWorld(items,opt){
  const M=WM.M,world=makeWorld(WM.W,WM.H),blockOf=new Map(),targets=[],wl=opt.wallLv||1;
  for(const it of items){
    const d=IT[it.t];if(!d)continue;
    if(d.k==='trap'){world.traps.push({type:it.t,x:it.x+M+.5,y:it.y+M+.5,lv:it.lv||1,vis:!!d.vis&&!opt.hideAll,r:TRAP[it.t].r,item:it});continue}
    const lv=it.t==='wall'?wl:Math.max(1,it.lv||1);
    const solidHp=['deco','obst'].includes(d.k)||opt.home;
    const hp=solidHp?Infinity:Math.round((d.hp||200)*pw(lv));
    const b=addBlock(world,it.t,it.x+M,it.y+M,d.w,d.h,hp,{lv,friendly:opt.friendly,item:it,hidden:!!d.hid&&!opt.owner});
    if(it.up&&it.lv===0)b.building=true;
    if(d.k==='def'){const s=DEF[it.t];b.def=s;b.dmg=s.dmg*pw(lv);b.rate=s.rate;b.range=s.range;b.cool=Math.random()}
    blockOf.set(it,b);
    if(['core','util','res','army','def','dummy'].includes(d.k))targets.push(b);
  }
  return{world,blockOf,targets};
}
