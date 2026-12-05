'use strict';
/* بيانات اللعبة: المباني، الدفاعات، الفخاخ، الجنود، الأسلحة، الملابس، وصيغ التقدم (حتى المستوى 500) */
const MAXLV=500,TS=16;
const WM={W:36,H:30,M:3,IW:30,IH:24}; // عالم المعركة وحدود القرية الداخلية
const TIER_AT=[1,3,6,10,20,40,80,150,280,450];
const TIER_NAME=['خشبي','برونزي','حديدي','فولاذي','ذهبي','ياقوتي','زمردي','سماوي','ظلامي','أسطوري'];
const TIERCOL=['#8a6a4a','#c07a3a','#9aa3b5','#c9d3e6','#ffcc29','#e0334f','#2fa8ff','#3ddc5a','#7a52d6','#fff3c0'];
function tierOf(l){let t=0;for(let i=0;i<TIER_AT.length;i++)if(l>=TIER_AT[i])t=i;return t}
const pw=l=>1+(Math.max(1,l)-1)*.035;               // مضاعف القوة حسب المستوى
const capOf=th=>Math.min(MAXLV,th+4);                // أقصى مستوى للمباني = مستوى القصر + 4
const modeLv=l=>Math.max(1,Math.min(5,Math.round(1+Math.sqrt(Math.max(0,l-1))*.9))); // للأطوار القديمة
const upCost=(c0,l)=>Math.round(c0*(.7+Math.pow(l,1.8)*.35));
/* مدد بأسلوب Clash of Clans: L0≈12ث، L4≈6د، L9≈25د، L19≈1.8س، L49≈12س، L99≈2.2 يوم، سقف 7 أيام (× معامل المبنى tm) */
const UP_MAX=7*86400;
const upTime=(tm,l)=>Math.min(UP_MAX,Math.max(8,Math.round(12*Math.pow(l+1,2.1)*tm)));
const labTime=(l,hero)=>Math.min(UP_MAX,Math.max(10,Math.round(8*Math.pow(l+1,2)*(hero?1.3:1))));
const rateOf=l=>Math.round((1+Math.pow(l,1.35)*.5)*10)/10;  // إنتاج الدقيقة
const mineCap=l=>Math.max(60,Math.round(rateOf(l)*40));
const rushGems=sec=>Math.max(1,Math.ceil(Math.sqrt(Math.max(0,sec))/4));
const xpFor=L=>Math.round(40*Math.pow(L-1,1.7));
function levelOf(xp){let l=1;while(l<MAXLV&&xp>=xpFor(l+1))l++;return l}
const lootRate=wall=>clamp(.5-Math.min(wall,120)*.0035,.12,.5); // نسبة ما يمكن نهبه
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}

/* ---------- العناصر القابلة للوضع في القرية ----------
 k: النوع، w/h: الحجم بالمربعات، c0: تكلفة الذهب الأساسية، tm: معامل المدة، un: مستوى القصر لفتحه،
 mx/st: أقصى عدد وكل كم مستوى قصر يزيد واحداً */
const IT={
  hall:{n:'القصر',w:4,h:4,k:'core',c0:350,tm:2.4,hp:700,un:1,mx:1,st:1,d:'يرفع الحد الأقصى لمستوى كل المباني'},
  hut:{n:'كوخ البنّاء',w:2,h:2,k:'util',c0:0,tm:1,hp:150,un:1,mx:5,st:3,once:1,d:'كل كوخ يضيف بنّاءً يعمل في نفس الوقت'},
  gmine:{n:'منجم الذهب',w:3,h:3,k:'res',res:'gold',c0:60,tm:1,hp:300,un:1,mx:7,st:4,d:'ينتج الذهب'},
  imine:{n:'منجم الحديد',w:3,h:3,k:'res',res:'iron',c0:120,tm:1.2,hp:320,un:2,mx:6,st:5,d:'ينتج الحديد لتدريب الجنود'},
  camp:{n:'المعسكر',w:3,h:3,k:'army',c0:80,tm:1,hp:260,un:1,mx:5,st:4,d:'يتسع لجنود أكثر'},
  barracks:{n:'الثكنة',w:3,h:3,k:'army',c0:100,tm:1.3,hp:280,un:1,mx:1,st:1,d:'مستواها أقصى مستوى للجنود، وتفتح أنواعاً جديدة'},
  yard:{n:'ساحة التدريب',w:4,h:3,k:'army',c0:250,tm:1.2,hp:300,un:2,mx:1,st:1,d:'جرّب جنودك وأسلحتك بلا خسائر'},
  cannon:{n:'برج المدفعية',w:2,h:2,k:'def',c0:100,tm:1.1,hp:260,un:1,mx:6,st:3,d:'يطلق قذائف على المهاجمين'},
  archer:{n:'برج الرماة',w:2,h:2,k:'def',c0:160,tm:1.1,hp:200,un:2,mx:6,st:4,d:'سهام سريعة بمدى بعيد'},
  mortar:{n:'الهاون',w:3,h:3,k:'def',c0:400,tm:1.4,hp:230,un:4,mx:4,st:6,d:'قذائف ثقيلة تصيب منطقة، ولا يصيب القريب منه'},
  fire:{n:'برج اللهب',w:2,h:2,k:'def',c0:800,tm:1.5,hp:250,un:6,mx:4,st:7,d:'لهب قصير المدى يخترق الصفوف'},
  ice:{n:'برج الجليد',w:2,h:2,k:'def',c0:1200,tm:1.5,hp:240,un:8,mx:4,st:8,d:'يبطئ المهاجمين'},
  tesla:{n:'برج البرق',w:2,h:2,k:'def',c0:2000,tm:1.6,hp:300,un:10,mx:4,st:9,hid:1,d:'مخفي حتى يقترب العدو، وضربته قوية'},
  wall:{n:'سور',w:1,h:1,k:'wall',c0:8,hp:120,un:1,d:'يعيق المهاجمين حتى يكسروه'},
  spike:{n:'فخ الأشواك',w:1,h:1,k:'trap',c0:50,un:2,mx:6,st:6,vis:1,hp:1,d:'ظاهر. يؤذي ويبطئ من يمشي عليه'},
  bomb:{n:'قنبلة مخفية',w:1,h:1,k:'trap',c0:120,un:3,mx:6,st:6,hp:1,d:'مخفية. تنفجر عند الدوس'},
  spring:{n:'نابض قاذف',w:1,h:1,k:'trap',c0:220,un:5,mx:5,st:7,hp:1,d:'مخفي. يقذف المهاجم بعيداً'},
  freeze:{n:'فخ التجميد',w:1,h:1,k:'trap',c0:350,un:7,mx:4,st:8,hp:1,d:'مخفي. يجمّد كل من حوله'},
  fountain:{n:'نافورة',w:2,h:2,k:'deco',c0:300,un:1,mx:3,st:5,d:'زينة'},
  statue:{n:'تمثال',w:2,h:2,k:'deco',c0:900,un:3,mx:3,st:6,d:'زينة'},
  garden:{n:'حديقة',w:3,h:2,k:'deco',c0:200,un:1,mx:4,st:4,d:'زينة'},
  lamp:{n:'فانوس',w:1,h:1,k:'deco',c0:60,un:1,mx:8,st:3,d:'زينة'},
  tree:{n:'شجرة',w:2,h:2,k:'obst',c0:40,hp:Infinity,d:'عائق: أزله بالذهب'},
  rock:{n:'صخرة',w:2,h:2,k:'obst',c0:70,hp:Infinity,d:'عائق: أزله بالذهب'},
  dummy:{n:'دمية تدريب',w:1,h:1,k:'dummy',c0:0,hp:400,d:'هدف تدريب'}
};
const HUT_COST=[0,250,1500,6000,20000];
function limOf(type,th){
  const b=IT[type];if(!b||th<(b.un||1))return 0;
  if(type==='wall')return Math.min(300,12+th*3);
  if(!b.mx)return 0;
  return Math.min(b.mx,1+Math.floor((th-b.un)/(b.st||1)));
}
const DEF={
  cannon:{dmg:14,rate:1,range:7,hit:'shot',spd:13},
  archer:{dmg:7,rate:.55,range:8.5,hit:'shot',spd:15},
  mortar:{dmg:24,rate:3.2,range:11,minr:3,hit:'lob',splash:1.7},
  fire:{dmg:5,rate:.2,range:4.6,hit:'flame'},
  ice:{dmg:3,rate:1.2,range:6.5,hit:'frost'},
  tesla:{dmg:30,rate:1.5,range:5,hit:'zap'}
};
const TRAP={spike:{dps:14,slow:.5,r:.75},bomb:{dmg:110,r:2},spring:{dmg:55,knock:7,r:.6},freeze:{r:3,t:4}};

/* ---------- الأسلحة: p ضربة أساسية، a ضربة خاصة ---------- */
const WP={
  fists:{n:'القبضتان',ic:'👊',hero:1,p:{k:'melee',r:1.0,arc:1.8,dmg:13,w:.5,cd:.2,fx:'punch'},a:{k:'dash',n:'لكمة قافزة',dist:3.2,dmg:48,cd:3,w:1}},
  sword:{n:'السيف',ic:'🗡️',hero:1,p:{k:'melee',r:1.4,arc:2.0,dmg:30,w:1,cd:.4},a:{k:'slam',n:'دوران',r:1.9,dmg:34,w:1,cd:4,fx:'spin'}},
  spear:{n:'الرمح',ic:'🔱',hero:1,p:{k:'melee',r:2.3,arc:.5,dmg:36,w:1,cd:.5,fx:'thrust'},a:{k:'dash',n:'اندفاع',dist:4.5,dmg:60,cd:4,w:1.5}},
  axe:{n:'الفأس',ic:'🪓',hero:1,p:{k:'melee',r:1.5,arc:1.7,dmg:58,w:2,cd:.85},a:{k:'slam',n:'إعصار الفأس',r:2.1,dmg:80,w:2.5,cd:5,fx:'spin'}},
  daggers:{n:'الخنجران',ic:'🔪',hero:1,p:{k:'melee',r:.95,arc:1.5,dmg:11,w:.6,cd:.14},a:{k:'dash',n:'طعنات خاطفة',dist:3.6,dmg:40,cd:2.6,w:.8}},
  hammer:{n:'المطرقة',ic:'🔨',hero:1,p:{k:'melee',r:1.5,arc:2.3,dmg:72,w:3,cd:1.2},a:{k:'slam',n:'زلزال',r:3,dmg:95,w:3.5,cd:6,stun:1.2,fx:'quake'}},
  bow:{n:'القوس',ic:'🏹',hero:1,p:{k:'shot',spd:17,dmg:22,n:1,spread:0,cd:.48,life:.7,col:'#f4e6c0'},a:{k:'shot',n:'وابل',spd:16,dmg:14,cnt:5,spread:.55,cd:4,life:.6,col:'#f4e6c0'},lobRange:9},
  crossbow:{n:'القوس الثقيل',ic:'🎯',hero:1,p:{k:'shot',spd:24,dmg:55,pierce:2,cd:1.1,life:.7,col:'#ffcc29'},a:{k:'shot',n:'ثلاثية',spd:22,dmg:40,cnt:3,spread:.22,cd:5,life:.65,col:'#ffcc29'},lobRange:10},
  staff:{n:'عصا اللهب',ic:'🔥',hero:1,p:{k:'shot',spd:10,dmg:28,splash:1.3,cd:.9,life:.8,col:'#ff8a2a'},a:{k:'slam',n:'موجة جليد',r:2.8,dmg:20,slow:3,w:.5,cd:6,fx:'nova'},lobRange:8},
  bomb:{n:'القنابل',ic:'💣',hero:1,p:{k:'lob',r:1.7,dmg:48,w:4,cd:1.3,rng:7,col:'#222'},a:{k:'lob',n:'قنبلة كبرى',r:2.9,dmg:130,w:5,cd:8,rng:7,col:'#ff3d5a'},lobRange:7},
  pistol:{n:'المسدس',ic:'🔫',hero:1,p:{k:'shot',spd:22,dmg:16,cd:.28,life:.6,col:'#ffd34d'},a:{k:'shot',n:'رشقة',spd:22,dmg:12,cnt:4,spread:.14,cd:3.5,life:.6,col:'#ffd34d'},lobRange:9},
  musket:{n:'البندقية',ic:'🏴‍☠️',hero:1,p:{k:'shot',spd:26,dmg:60,pierce:1,cd:1.3,life:.7,col:'#ffe08a'},a:{k:'shot',n:'طلقة قاتلة',spd:30,dmg:150,pierce:3,cd:7,life:.8,col:'#ff3d5a'},lobRange:10},
  shuriken:{n:'النجوم',ic:'✴️',hero:1,p:{k:'shot',spd:18,dmg:10,cd:.22,life:.6,col:'#cfd8e6'},a:{k:'shot',n:'دائرة النجوم',spd:15,dmg:12,cnt:8,spread:6.2,cd:5,life:.6,col:'#cfd8e6'},lobRange:8},
  katana:{n:'الكاتانا',ic:'⚔️',hero:1,p:{k:'melee',r:1.5,arc:1.3,dmg:44,w:1,cd:.35},a:{k:'dash',n:'قطع خاطف',dist:4.2,dmg:90,cd:3.5,w:1.2}},
  club:{n:'الهراوة',ic:'🏏',hero:1,p:{k:'melee',r:1.3,arc:2,dmg:40,w:1.2,cd:.7},a:{k:'slam',n:'ضربة مدوية',r:2,dmg:50,w:1.5,cd:5,stun:.7,fx:'quake'}},
  flail:{n:'السلسلة',ic:'⛓️',hero:1,p:{k:'melee',r:1.8,arc:2.6,dmg:46,w:1.3,cd:.8},a:{k:'slam',n:'دوامة السلسلة',r:2.6,dmg:70,w:2,cd:5,fx:'spin'}},
  whip:{n:'السوط',ic:'🪢',hero:1,p:{k:'melee',r:2.6,arc:.6,dmg:22,w:.6,cd:.35,fx:'thrust'},a:{k:'dash',n:'لسعة',dist:3.6,dmg:50,cd:3,w:.8}},
  scythe:{n:'المنجل',ic:'🌙',hero:1,p:{k:'melee',r:1.7,arc:2.6,dmg:64,w:1.5,cd:1},a:{k:'slam',n:'حصاد',r:2.7,dmg:85,w:2,cd:6,fx:'spin'}},
  trident:{n:'الشعبة',ic:'🔱',hero:1,p:{k:'melee',r:2.2,arc:.7,dmg:42,w:1,cd:.5,fx:'thrust'},a:{k:'shot',n:'رمية',spd:16,dmg:80,pierce:2,cd:4,life:.7,col:'#7fd6ff'},lobRange:8},
  laser:{n:'الليزر',ic:'🔆',hero:1,p:{k:'shot',spd:40,dmg:20,pierce:4,cd:.5,life:.5,col:'#5ef2ff'},a:{k:'shot',n:'شعاع ثقيل',spd:44,dmg:90,pierce:8,cd:6,life:.6,col:'#ff5ef2'},lobRange:12},
  rocket:{n:'الصاروخ',ic:'🚀',hero:1,p:{k:'lob',r:2.2,dmg:90,w:4,cd:1.8,rng:8,col:'#ff8a2a'},a:{k:'lob',n:'قصف',r:3.4,dmg:210,w:6,cd:9,rng:8,col:'#ff3d5a'},lobRange:8},
  sling:{n:'المقلاع',ic:'🥏',p:{k:'shot',spd:14,dmg:14,cd:.5,life:.6,col:'#bdb3a0'},a:null},
  claw:{n:'المخالب',ic:'🦇',p:{k:'melee',r:.9,arc:1.6,dmg:14,w:.6,cd:.22},a:null},
  breath:{n:'نفَس التنين',ic:'🐲',p:{k:'shot',spd:11,dmg:45,splash:1.6,cd:1.2,life:.8,col:'#ff8a2a'},a:{k:'slam',n:'موجة لهب',r:3,dmg:70,w:2.5,cd:6,fx:'nova'}},
  stone:{n:'قبضة الحجر',ic:'🪨',p:{k:'melee',r:1.7,arc:2.2,dmg:75,w:2.5,cd:1.1},a:{k:'slam',n:'زلزال',r:3,dmg:110,w:3,cd:6,stun:1,fx:'quake'}},
  spark:{n:'الصاعقة',ic:'⚡',hero:1,p:{k:'shot',spd:30,dmg:26,pierce:3,cd:.7,life:.6,col:'#bff3ff'},a:{k:'slam',n:'عاصفة',r:3,dmg:60,w:1,cd:6,fx:'nova',stun:.6},lobRange:9},
  banner:{n:'الراية',ic:'🚩',p:{k:'melee',r:1.1,arc:1.8,dmg:14,w:.6,cd:.5},a:null},
  keg:{n:'برميل',ic:'🛢️',p:{k:'suicide',r:2.0,dmg:190,w:8,cd:1},a:null},
  wand:{n:'عصا الشفاء',ic:'💚',p:{k:'heal',r:4.5,amt:26,cd:.9},a:null}
};
/* ---------- الجنود ---------- */
const _T=(id,n,wp,hp,spd,hous,un,mx,q,pref,look,x={})=>({id,n,wp,hp,spd,hous,un,mx,pref,look,cost:{iron:Math.round(8+q*3.2)},uc:{gold:Math.round(25+q*5),iron:Math.round(12+q*3.4)},...x});
const _L=(skin,hair,hairC,hat,top,topC,bottom,face,g)=>({skin,hair,hairC,hat,top,topC,bottom,face:face||'none',g:g||'m'});
const TROOP_LIST=[
 _T('warrior','المحارب','sword',110,3.1,1,1,120,2,'any',_L(2,'short',1,'helmet','tunic',1,'black'),{ab:'متوازن'}),
 _T('archer','الرامي','bow',60,3.3,1,2,120,3,'any',_L(1,'short',3,'none','hoodie',3,'jeans'),{ab:'يرمي من بعيد'}),
 _T('scout','الكشّاف','whip',50,5.5,1,3,80,1,'any',_L(3,'spiky',5,'none','tee',8,'shorts'),{ab:'سريع جداً'}),
 _T('minion','الصغير','claw',30,4,2,4,200,3,'any',_L(4,'bald',0,'none','tee',3,'shorts'),{grp:4,ab:'يظهر 4 معاً'}),
 _T('brawler','الملاكم','fists',140,3.8,2,4,150,5,'any',_L(3,'mohawk',5,'none','tee',6,'shorts'),{ab:'لكمة قافزة'}),
 _T('shield','حامل الدرع','club',220,2.6,2,5,150,6,'def',_L(2,'buzz',0,'helmet','armor',0,'black'),{armor:.35,ab:'درع يقلل الضرر 35%'}),
 _T('giant','العملاق','hammer',520,2.2,5,6,250,9,'def',_L(4,'bald',0,'none','tunic',9,'black'),{sc:1.55,ab:'يستهدف الدفاعات'}),
 _T('breaker','مفجّر الأسوار','keg',50,3.6,2,8,150,7,'wall',_L(2,'bald',0,'ninja','jacket',6,'black'),{ab:'يفجّر الأسوار'}),
 _T('sapper','الفجّار','keg',90,4.4,2,14,250,9,'wall',_L(0,'buzz',2,'helmet','jacket',9,'camo'),{boomx:1,ab:'سريع ومتفجر'}),
 _T('skeleton','هيكل','claw',35,3.2,1,999,1,1,'any',_L(7,'bald',0,'none','tee',0,'black'),{hid:1}),
 _T('gunner','المسلّح','pistol',85,3.4,2,10,250,8,'any',_L(1,'short',0,'cowboy','jacket',9,'jeans'),{ab:'رشقة رصاص'}),
 _T('pyro','الحارق','staff',70,3,3,9,200,10,'any',_L(2,'spiky',5,'none','robe',1,'black'),{el:'fire',ab:'حرق: يشعل المباني'}),
 _T('frost','الجليدي','staff',75,3,3,12,200,11,'any',_L(0,'long',6,'none','robe',2,'black'),{el:'ice',ab:'تجميد وإبطاء'}),
 _T('poisoner','السمّام','bow',70,3.2,2,14,200,10,'any',_L(3,'short',8,'ninja','hoodie',3,'black'),{el:'poison',ab:'سمّ يتراكم'}),
 _T('bomber','القاذف','bomb',70,3,2,11,200,10,'any',_L(0,'spiky',2,'cowboy','jacket',4,'camo'),{ab:'قنابل منطقية'}),
 _T('jester','المهرج','bomb',80,4.4,2,21,250,12,'any',_L(0,'afro',8,'fez','suit',7,'gold'),{ab:'سريع ويقذف'}),
 _T('bat','الخفاش','claw',40,5,3,13,200,8,'any',null,{crit:'bat',fly:1,grp:3,ab:'يطير فوق الأسوار ×3'}),
 _T('monk','الراهب','fists',170,4,3,16,300,12,'any',_L(2,'bald',0,'none','robe',4,'black'),{regen:6,el:'holy',ab:'يتجدد'}),
 _T('knight','الفارس','spear',180,3.9,3,15,300,12,'any',_L(1,'long',4,'helmet','armor',2,'black'),{ab:'اندفاع الرمح'}),
 _T('wizard','الساحر','staff',75,3,3,20,300,14,'any',_L(0,'long',4,'wizard','robe',5,'black','beard'),{ab:'كرات لهب'}),
 _T('banner','حامل الراية','banner',200,3.3,3,20,300,14,'any',_L(2,'short',1,'helmet','tunic',1,'black'),{aura:'dmg',ab:'يقوّي من حوله 25%'}),
 _T('ninja','النينجا','shuriken',60,4.8,2,18,250,13,'any',_L(2,'bald',0,'ninja','jacket',6,'black'),{stealth:3,ab:'خفاء 3 ثوانٍ'}),
 _T('rogue','اللص','daggers',80,4.6,2,26,250,14,'any',_L(2,'short',0,'ninja','hoodie',6,'black'),{ab:'طعنات خاطفة'}),
 _T('priest','الكاهن','wand',100,3,3,25,300,15,'heal',_L(1,'bald',0,'kufi','thobe',0,'black','beard'),{ab:'يشفي الجنود'}),
 _T('gladiator','المصارع','flail',300,3.3,4,24,350,16,'any',_L(3,'buzz',0,'helmet','armor',0,'shorts'),{ab:'سلسلة دوّارة'}),
 _T('cannoneer','المدفعجي','rocket',120,2.4,4,26,350,18,'any',_L(2,'short',2,'pirate','jacket',1,'black','mustache'),{ab:'صواريخ بعيدة'}),
 _T('samurai','الساموراي','katana',190,3.8,3,22,350,17,'any',_L(2,'bun',0,'none','robe',1,'black'),{ab:'قطع خاطف'}),
 _T('ogre','الغول','club',700,2,6,30,400,20,'def',_L(4,'bald',0,'none','tunic',3,'camo'),{sc:1.7,ab:'ضربة مدوية تصعق'}),
 _T('valkyrie','الفالكيري','trident',260,3.6,4,28,400,19,'any',_L(0,'long',3,'viking','armor',0,'black','none','f'),{ab:'رمح ورمية'}),
 _T('berserker','المتهوّر','axe',240,3.4,4,33,350,19,'any',_L(4,'long',2,'viking','tunic',1,'camo','beard'),{ab:'فأس دوّار'}),
 _T('necro','المستحضر','staff',100,3,4,36,350,20,'any',_L(0,'long',0,'wizard','robe',6,'black'),{el:'dark',summon:1,ab:'يستدعي هياكل'}),
 _T('storm','مستحضر الرعد','spark',90,3.1,3,32,350,19,'any',_L(1,'spiky',6,'none','robe',2,'black'),{el:'shock',ab:'صاعقة تخترق وتشل'}),
 _T('druid','الدرويد','wand',110,3,3,34,300,18,'heal',_L(3,'long',8,'none','robe',3,'black'),{regen:3,ab:'يشفي ويتجدد'}),
 _T('reaper','الحصّاد','scythe',240,3.5,4,38,400,22,'any',_L(0,'bald',0,'ninja','robe',6,'black'),{el:'dark',ab:'منجل دوّار'}),
 _T('assassin','القاتل','daggers',110,5,3,40,400,22,'any',_L(2,'short',0,'ninja','suit',6,'black'),{stealth:4,ab:'خفاء 4 ثوانٍ'}),
 _T('sniper','القنّاص','crossbow',65,2.9,3,42,300,20,'def',_L(1,'short',1,'kufi','thobe',0,'black','shades'),{ab:'يستهدف الدفاعات'}),
 _T('drone','الدرون','laser',90,3.8,3,40,350,22,'any',null,{crit:'drone',fly:1,ab:'يطير ويطلق ليزر'}),
 _T('paladin','الفارس المقدس','spear',400,3.2,5,45,450,25,'any',_L(1,'short',3,'goldhelm','armor',2,'black'),{armor:.3,el:'holy',ab:'درع 30% وتجدد'}),
 _T('queen','الرامية الملكية','laser',150,3.3,4,52,450,26,'any',_L(1,'long',5,'crown','dress',7,'black','none','f'),{stealth:3,ab:'شعاع يخترق وخفاء'}),
 _T('golem','الجولم','stone',1400,1.6,10,48,500,30,'def',null,{crit:'golem',sc:2,boom:1,armor:.2,ab:'ينفجر عند موته'}),
 _T('dragon','التنين','breath',900,3,12,70,500,45,'any',null,{crit:'dragon',fly:1,sc:1.6,el:'fire',ab:'يطير وينفث لهباً'}),
 _T('king','الملك','sword',900,3.3,10,80,500,50,'any',_L(1,'short',3,'crown','armor',4,'black','beard'),{aura:'dmg',armor:.2,el:'holy',ab:'قائد: يقوّي الجميع'}),
 _T('phoenix','العنقاء','breath',300,3.6,8,100,500,60,'any',null,{crit:'phoenix',fly:1,rev:1,el:'fire',ab:'تعود للحياة مرة'}),
 _T('titan','العملاق الأعظم','stone',3000,1.8,16,90,500,70,'def',null,{crit:'golem',sc:2.3,armor:.25,boom:1,ab:'عملاق لا يُوقف'}),
 _T('healer','المعالج','wand',90,3,3,55,250,16,'heal',_L(3,'bun',7,'halo','dress',0,'black','none','f'),{ab:'شفاء قوي'})
];
const TROOPS={};for(const t of TROOP_LIST)TROOPS[t.id]=t;
const TROOP_IDS=Object.keys(TROOPS).filter(k=>!TROOPS[k].hid);
const troopMax=t=>Math.min(MAXLV,TROOPS[t].mx||MAXLV);
const EL_NAME={fire:'🔥 نار',ice:'❄️ جليد',poison:'☠️ سمّ',shock:'⚡ صعق',holy:'✨ مقدّس',dark:'🌑 ظلام'};
const HERO={hp:240,spd:4.2};
const heroUp=l=>({gold:Math.round(60*(.7+Math.pow(l,1.75)*.4)),iron:Math.round(25*(.7+Math.pow(l,1.7)*.35))});
const troopUp=(t,l)=>{const u=TROOPS[t].uc,f=.7+Math.pow(l,1.75)*.4;return{gold:Math.round(u.gold*f),iron:Math.round(u.iron*f)}};
const troopCost=(t,l)=>{const c=TROOPS[t].cost,f=1+l*.02,o={};for(const k in c)o[k]=Math.round(c[k]*f);return o};
const campCap=l=>12+Math.round(l*.9);

/* ---------- الملابس والتخصيص: [المعرف، الاسم، سعر الذهب، سعر الجواهر] ---------- */
const SKIN_C=['#f2c8a0','#e8b088','#d49a6a','#b87a4a','#8a5a3a','#6b4429','#4a2f1c','#f7dccb'];
const HAIR_C=['#2a1a10','#5a3a1a','#8a5a2a','#d9a04a','#e8e0d0','#c0392b','#2f6fd0','#7a3ab0','#3ddc5a','#ff7ab0'];
const TOP_C=['#e8e8f0','#c0392b','#2f6fd0','#2a9a4a','#f0b020','#7a3ab0','#2a2a34','#ff7ab0','#2aa8a0','#8a5a2a'];
const SHOE_C=['#3a2418','#222','#c0392b','#2f6fd0','#e8e8f0','#f0b020'];
const COSM={
  hair:[['bald','أصلع',0],['buzz','حليق',0],['short','قصير',0],['spiky','شائك',150],['long','طويل',0],['pony','ذيل حصان',0],['bob','قصة بوب',0],['braid','ضفيرة',0],['bun','كعكة',0],['afro','أفرو',400],['mohawk','موهوك',500]],
  hat:[['none','بدون',0],['bow','فيونكة',0],['kufi','طاقية',100],['ghutra','غترة وعقال',300],['shemagh','شماغ',300],['helmet','خوذة',600],['fez','طربوش',700],['cowboy','كاوبوي',800],['wizard','قبعة ساحر',1200],['pirate','قرصان',1500],['viking','فايكنج',2000],['ninja','قناع نينجا',2500],['crown','تاج',8000],['halo','هالة',0,5],['goldhelm','خوذة ذهبية',0,12]],
  top:[['tee','قميص',0],['thobe','ثوب',200],['jacket','سترة',400],['hoodie','هودي',500],['tunic','سترة قتال',700],['armor','درع',1500],['suit','بدلة',2000],['robe','رداء',1800],['abaya','عباءة',250],['dress','فستان',0],['blouse','بلوزة',0],['gown','فستان سهرة',900]],
  bottom:[['jeans','جينز',0],['black','أسود',0],['skirt','تنورة',0],['shorts','شورت',100],['camo','تمويه',400],['gold','ذهبي',0,3]],
  cape:[['none','بدون',0],['red','كابا أحمر',600],['blue','كابا أزرق',600],['black','كابا أسود',900],['angel','أجنحة ملاك',0,8],['dragon','أجنحة تنين',0,15]],
  face:[['none','بدون',0],['glasses','نظارة',200],['shades','نظارة شمسية',500],['mustache','شارب',150],['beard','لحية',300]]
};
const COSM_CAT={hair:'الشعر',hat:'القبعة',top:'الملبس',bottom:'السروال',cape:'الظهر',face:'الوجه'};
const WP_PRICE={fists:[300,0],spear:[1500,0],bow:[1200,0],daggers:[2000,0],club:[1800,0],whip:[2200,0],axe:[3000,200],katana:[5000,300],trident:[5500,300],hammer:[4500,400],flail:[6000,400],crossbow:[7000,600],bomb:[6000,800],staff:[9000,500],shuriken:[8000,500],musket:[9000,700],scythe:[12000,900],spark:[14000,900],laser:[20000,1500],rocket:[26000,2000]};
const CHESTS={
  wood:{n:'صندوق خشبي',ic:'📦',gem:0,gold:600,r:1},
  silver:{n:'صندوق فضي',ic:'🧰',gem:0,gold:3000,r:2},
  gold:{n:'صندوق ذهبي',ic:'🎁',gem:12,gold:0,r:3},
  magic:{n:'صندوق سحري',ic:'🔮',gem:40,gold:0,r:4}
};
