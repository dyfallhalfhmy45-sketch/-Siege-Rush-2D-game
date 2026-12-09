/* ====== أجهزة التمارين: يستخدمها الجنود في الثكنة وتقوّيهم في الحرب ======
   كل جهاز يعطي فئة من الجنود ميزة واحدة. الجهاز يُحسب مرة واحدة (نسخ مكررة لا تزيد الأثر)
   وللميزة سقف عام، فلا يحتاج اللاعب أن يكون غنياً: الأجهزة الرخيصة تعطي أثراً حقيقياً. */
const EQ_GRP={melee:'المقاتلون القريبون',ranged:'الرماة',mage:'السحرة',quick:'السريعون',blast:'المفجّرون',all:'كل الجنود'};
const EQ_STAT={hp:'صحة',dm:'ضرر',spd:'سرعة',rng:'مدى',arm:'دروع'};
const EQ_CAP=.35;
/* id:[اسم,أيقونة,عرض,ارتفاع,ذهب,جواهر,فئة,ميزة,%,نشاط] */
const EQ_DEF={
  punchbag:['كيس ملاكمة','🥊',1,2,100,0,'melee','dm',2,'bag'],
  jumprope:['حبل قفز','🪢',1,1,250,0,'quick','spd',2,'rope'],
  dummy:null,weights:null,rack:null,anvil:null,maptable:null,
  targetbd:['لوحة رماية','🎯',2,1,600,0,'ranged','rng',3,'shoot'],
  pullbar:['عقلة','🤸',2,2,1200,0,'quick','hp',4,'pull'],
  treadmill:['جهاز جري','🏃',2,1,2500,0,'quick','spd',4,'run'],
  shieldwall:['جدار دروع','🛡️',3,1,4000,0,'melee','arm',5,'guard'],
  archery:['ميدان رماية','🏹',3,1,8000,0,'ranged','dm',5,'shoot'],
  mageorb:['كرة تأمل','🔮',1,1,15000,0,'mage','dm',5,'orb'],
  bombpit:['حفرة تفجير','💥',2,1,25000,0,'blast','dm',6,'guard'],
  obstacle:['ساحة عوائق','🚧',3,2,40000,0,'all','spd',3,'run'],
  armory:['مصنع دروع','🦺',2,1,70000,0,'all','arm',5,'polish'],
  warhall:['قاعة القادة','🏛️',3,2,100000,0,'all','hp',6,'map'],
  protein:['خزانة بروتين','🥤',1,2,0,10,'all','hp',3,'stretch'],
  speedtrack:['مضمار البرق','⚡',3,1,0,40,'quick','spd',6,'run'],
  crystal:['بلورة سحرية','💎',1,1,0,120,'mage','dm',8,'orb'],
  smarttarget:['هدف ذكي متحرك','🤖',2,1,0,250,'ranged','rng',6,'shoot'],
  irondummy:['دمية حديدية','🦾',1,2,0,500,'melee','dm',8,'bag'],
  blastlab:['مختبر متفجرات','🧪',2,1,0,900,'blast','dm',9,'guard'],
  holo:['ساحة هولوغرام','🌐',3,2,0,2000,'all','dm',6,'spar'],
  titangym:['صالة التيتان','🏆',3,2,0,4500,'all','hp',8,'lift'],
  dragonforge:['سندان التنين','🐉',2,1,0,9999,'all','dm',10,'polish']
};
/* أدوات موجودة سابقاً صارت تعطي أثراً */
const EQ_OLD={dummy:['melee','dm',3,'hit'],weights:['melee','hp',4,'lift'],rack:['all','dm',2,'polish'],anvil:['all','arm',2,'polish'],maptable:['mage','dm',3,'map']};
const EQ={};
for(const k in EQ_DEF){
  const d=EQ_DEF[k];
  if(d){FURN[k]=[d[0],d[1],d[2],d[3],d[4],d[5],1,'army'];EQ[k]={g:d[6],s:d[7],v:d[8],a:d[9]}}
  else{const o=EQ_OLD[k];EQ[k]={g:o[0],s:o[1],v:o[2],a:o[3]}}
}
FURN.bed[7]='house,army';
Object.assign(ACT,{sleep:['😴','ينام'],sit:['🛋️','جالس يرتاح'],bag:['🥊','يضرب الكيس'],rope:['🪢','يقفز بالحبل'],pull:['🤸','يعمل عقلة'],orb:['🔮','يتأمل بالكرة'],shoot:['🏹','يتدرب على التصويب']});
const EQP={
  txt(k){const e=EQ[k];return e?`${EQ_GRP[e.g]}: +${e.v}% ${EQ_STAT[e.s]} في الحرب`:''},
  owned(){
    const o={};
    for(const b of S.items)if(b.t==='barracks'&&b.lv>=1)for(const f of ((S.interiors&&S.interiors[b.id])||[]))if(EQ[f.f])o[f.f]=1;
    return o;
  },
  /* مضاعفات الجندي: {hp,dm,spd,rng,arm} كنسب */
  bonus(t){
    const g=(typeof WP_GRP!=='undefined'&&WP_GRP[TROOPS[t].wp])||'melee',r={hp:0,dm:0,spd:0,rng:0,arm:0},o=this.owned();
    for(const k in o){const e=EQ[k];if(e.g==='all'||e.g===g)r[e.s]+=e.v/100}
    for(const s in r)r[s]=Math.min(EQ_CAP,r[s]);
    return r;
  },
  grpOf(t){return(WP_GRP[TROOPS[t].wp])||'melee'},
  summary(){
    const o=this.owned(),n=Object.keys(o).length;
    if(!n)return'لا توجد أجهزة بعد. اشترِ جهازاً وسيستخدمه جنودك ويقوون في الحرب.';
    return`أجهزتك (${n}) تقوّي جنودك في الحرب. الحد الأعلى لكل ميزة +${EQ_CAP*100}%.`;
  },
  /* رسم الأجهزة */
  draw(x,f,px,py,t,live,W,H){
    const R=(a,b,w,h,c)=>{x.fillStyle=c;x.fillRect(px+a,py+b,w,h)},k=f.f;
    switch(k){
      case'punchbag':R(7,0,2,4,'#555');R(4,4,8,H-6,'#c0392b');R(4,H/2,8,3,'#ffcc29');break;
      case'jumprope':R(2,6,3,8,'#8a5a2a');R(11,6,3,8,'#8a5a2a');R(4,4,8,2,'#3ddc5a');break;
      case'targetbd':R(2,0,W-4,H-4,'#8a5a2a');R(W/2-6,2,12,12,'#fff');R(W/2-4,4,8,8,'#c0392b');R(W/2-2,6,4,4,'#fff');R(W/2-1,7,2,2,'#c0392b');break;
      case'pullbar':R(1,2,3,H-2,'#777');R(W-4,2,3,H-2,'#777');R(1,2,W-2,3,'#aab');break;
      case'treadmill':R(1,6,W-2,H-7,'#2a2a34');R(3,8,W-6,H-12,'#555');R(W-5,0,3,8,'#888');R(3+((live*6)%(W-8)),9,2,2,'#999');break;
      case'shieldwall':for(let i=0;i<3;i++){R(i*16+2,2,12,12,'#6a7a90');R(i*16+4,4,8,8,'#aab6c8');R(i*16+7,5,2,6,'#ffcc29')}break;
      case'archery':R(0,H-5,W,5,'#7a5a2a');for(let i=0;i<3;i++){R(i*16+3,1,10,10,'#fff');R(i*16+5,3,6,6,'#2f6fd0');R(i*16+7,5,2,2,'#c0392b')}break;
      case'mageorb':R(4,10,8,5,'#444');R(3,2,10,10,'#7a4ad0');R(5,4,4,3,'#d9b8ff');break;
      case'bombpit':R(0,3,W,H-3,'#4a3a2a');R(3,6,W-6,H-9,'#111');R(8,7,4,4,'#ff8a2a');R(W-14,9,4,4,'#c0392b');break;
      case'obstacle':R(0,H-4,W,4,'#7a5a2a');R(6,8,4,H-12,'#c9a030');R(W/2-3,4,6,H-8,'#c0392b');R(W-14,10,4,H-14,'#c9a030');R(0,10,W,2,'#fff');break;
      case'armory':R(0,3,W,H-3,'#6a4a2a');R(3,5,10,9,'#aab6c8');R(W-13,5,10,9,'#8a96a8');R(6,7,4,2,'#333');break;
      case'warhall':R(0,0,W,H,'#5a3a2a');R(4,4,W-8,H-10,'#e8d7b0');R(10,8,5,5,'#c0392b');R(W-18,10,5,5,'#2fa8ff');R(W/2-3,H-8,6,6,'#ffcc29');break;
      case'protein':R(2,0,12,H,'#2a6a4a');R(4,3,8,5,'#d9f5e6');R(4,H-12,8,5,'#d9f5e6');R(6,5,4,1,'#2a6a4a');break;
      case'speedtrack':R(0,4,W,H-6,'#1a1a26');R(0,H/2,W,2,'#ffcc29');for(let i=0;i<4;i++)R(((live*40+i*14)%W),H/2-3,4,2,'#7cf0ff');break;
      case'crystal':R(4,12,8,3,'#444');R(5,3,6,9,'#7cf0ff');R(7,1,2,3,'#c9ffff');R(6,5,2,4,'#fff');break;
      case'smarttarget':R(2,2,W-4,H-4,'#222');R(W/2-5,3,10,10,'#7cf0ff');R(W/2-2,6,4,4,'#c0392b');R(2+((live*12)%(W-8)),H-5,4,2,'#3ddc5a');break;
      case'irondummy':R(7,2,2,H-3,'#555');R(3,5,10,4,'#9aa3b5');R(5,0,6,6,'#cfd6e2');R(3,H-3,10,3,'#333');break;
      case'blastlab':R(0,4,W,H-4,'#3a3a4a');R(3,1,4,8,'#3ddc5a');R(10,3,4,6,'#ff5a8a');R(W-8,2,5,7,'#7cf0ff');break;
      case'holo':R(0,H-4,W,4,'#223');R(4,H-6,W-8,3,'#7cf0ff');R(W/2-6,H/2-8+Math.sin(live*3)*2,12,12,'#7cf0ff88');R(W/2-3,H/2-5+Math.sin(live*3)*2,6,6,'#fff');break;
      case'titangym':R(0,4,W,H-4,'#2a2a34');R(4,8,W-8,6,'#555');R(2,6,6,10,'#ffcc29');R(W-8,6,6,10,'#ffcc29');R(W/2-8,H-12,16,4,'#aab');R(W/2-14,H-14,4,8,'#333');R(W/2+10,H-14,4,8,'#333');break;
      case'dragonforge':R(0,4,W,H-6,'#333');R(4,2,W-8,6,'#777');R(8,8,W-16,6,'#c0392b');R(W/2-3,H-12+Math.sin(live*8)*1.5,6,6,'#ff8a2a');R(W/2-1,H-10,2,4,'#ffcc29');break;
      default:return false;
    }
    return true;
  }
};
