'use strict';
/* المدربون وتدريب الجنود بالوقت.
   - طابور تدريب يُحفظ بأوقات انتهاء (يكمل وأنت خارج اللعبة)، والجنود الصغار أسرع.
   - مدرب واحد فعّال: يسرّع التدريب ويقوّي الجنود ويخفّض التكلفة بحسب قوته.
   - الجنود والمدرب يظهرون داخل الثكنة (منظور أول وثالث) ويتفاعلون مع الأثاث، وتقدر تسألهم. */
const QMAX=12;
const _TL=(skin,hair,hairC,hat,top,topC,bottom,face,g)=>({skin,hair,hairC,hat,top,topC,bottom,face:face||'none',g:g||'m',cape:'none',shoes:1});
/* [id, الاسم, اللقب, سعر الذهب, سعر الجواهر, سرعة×, قوة%, خصم%, الطول, المظهر, سنوات الخبرة, مكان العمل, نبذة, القصة, سؤال «ليش»، جوابه] */
const _TR=(id,n,role,gold,gems,sp,pw,dc,sc,L,yrs,work,bio,story,wq,wa)=>({id,n,role,gold,gems,sp,pw,dc,sc,L,yrs,work,bio,story,wq,wa});
const TRAINER_LIST=[
 /* ---- بالذهب ---- */
 _TR('qadeh','القادح','مدرب مبتدئ بحماس زايد',100,0,1.15,0,0,1,_TL(2,'short',1,'none','tee',3,'jeans','goatee'),2,'نادي الحارة للياقة — فرع الطفّاية','يقدح الحماس في الجنود… وأحياناً يقدح الكرسي بالغلط.','بدأ حياته يبيع الشاي عند إشارة المرور. شاف جندياً يتمرن فقال: أنا أدرّب أحسن منه! صدّقوه فصار مدرباً. أول تمرين درّبه كان: كيف تفتح باب الثلاجة بسرعة.','ليش قدحت الكرسي؟','والله الكرسي كان يناظرني نظرة تحدّي! الحين اعتذرت له وأعطيته مكاناً في المجلس.'),
 _TR('shanab','أبو شنب','صاحب أطول شنب في الجيش',300,0,1.25,1,0,1,_TL(1,'short',0,'ghutra','thobe',0,'black','handlebar'),9,'مقهى الصبّة — قسم التحدّي','شنبه أطول من برنامج التدريب نفسه.','نذر ما يقص شنبه لين يفوز منتخب الحارة. المنتخب ما فاز، لكن الشنب كبر وصار مشهور. الجنود يتدربون وهم خايفين يلمسونه.','ليش ما تقص شنبك؟','نذر يا ولدي! وثلاث مرات حاولت أقصه ونسيت الموس عند الحلاق. القدر يبي الشنب يبقى.'),
 _TR('qasir','القصير الجبّار','قصير القامة طويل اللسان',700,0,1.35,2,2,.8,_TL(3,'buzz',0,'helmet','tunic',1,'camo','walrus'),6,'مدرسة الأقزام العظام للقتال','كلمته أطول من البرج.','كل ما قالوا له «قصير» قال: الديناميت يجي بعبوات صغيرة! تعلم أن الضربة ما تحتاج طول، تحتاج توقيت. يتدرب على كراسي المجلس لأنه ما يوصل الدرج.','ليش تتسلق الطاولة وأنت تدرّب؟','عشان أعطي الأوامر من فوق! الجنود يسمعون أحسن وأنا أحس إني على قمة جبل. الطاولة هي منبري.'),
 _TR('tawil','الطويل أبو عصا','يشوف الجنود كلهم من فوق',1500,0,1.5,3,3,1.22,_TL(2,'short',0,'none','jacket',6,'black','none'),12,'أكاديمية برج المياه للأمن','يشوف كل شي يصير بالحارة… حرفياً من فوق.','كان حارس برج مياه 12 سنة، ما نزل منه إلا لما خلص الماء. عرف كل شي يصير بالحارة. صار مدرباً لأن صوته يوصل من بعيد.','ليش تنحني كل ما تدخل الباب؟','ضربت راسي بالإطار تسع مرات. الحين أنحني احتراماً… والخوف يا طويل العمر.'),
 _TR('mabrouk','الكابتن مبروك','حاصل على ٣ ميداليات ولا أحد يدري في أيش',3500,0,1.65,4,4,1,_TL(4,'bald',0,'none','tee',2,'shorts','mustache'),15,'منتخب شاطئ الجبيل للغطس الجاف','صافرته ما تفارقه حتى في النوم.','يقول إنه قاد فريق الغطس الجاف للمركز الثالث من ثلاثة فرق. الجنود يصحون على صافرته قبل المنبه، وبعضهم صار يصحى لحاله خوفاً منها.','ليش تصفّر طول اليوم؟','عادة! أول مرة صفّرت عشان أنقذ سمكة. ما أنقذتها… بس صارت العادة.'),
 _TR('daghash','دغش الهبّاب','يطفي الحرائق ويشعل الحماس',8000,0,1.8,6,5,1.05,_TL(5,'buzz',0,'helmet','jacket',1,'black','bigbeard'),18,'شركة الهباب للإطفاء والبطولات','وجهه أسود من أيام الحريق الأخير.','كان أشهر رجل إطفاء في المدينة، لين اكتشفوا إنه يشعل نص الحرائق عشان يطفيها. تاب وتحوّل للتدريب. الحين يحرق السعرات بس.','ليش وجهك أسود؟','هباب قديم من ١٩٩٩ والله ما يروح. جربت ثلاث أنواع صابون وكلها تزيده لمعة. صار جزءاً من الهوية.'),
 _TR('nasser','ناصر الصاروخ','أسرع من ردّك على الواتس',20000,0,2,8,6,.95,_TL(2,'spiky',2,'none','hoodie',4,'shorts','none'),20,'مضمار سباق الإبل — قسم السرعة','يدرّب وهو يجري… والجنود يلحقونه وهم يلهثون.','درّب ناقة بطيئة عشر سنين لين فازت بالسباق، ثم اكتشف إنه كان يدرّب الناقة الغلط! الحين ما يدرّب إلا اللي يسمع التعليمات.','ليش تجري وأنت تتكلم؟','لأن الكلام يبرد! لو وقفت ينسون اللي قلته. حركة وفكرة يا طويل العمر.'),
 _TR('zahi','زاهي البرق','شعره واقف من زمان',45000,0,2.2,10,8,1,_TL(1,'spiky',4,'none','tunic',5,'camo','walrus'),22,'مصنع المفرقعات — قسم السلامة (مغلق)','عنده 11 قصة ما أحد يصدقها وكلها صحيحة.','كان مسؤول السلامة في مصنع مفرقعات. القسم أُغلق بعد «يوم الاحتفال» وما أحد يتذكر ليش. المهم إنه سالم، وجنوده يتعلمون يتجنبون اللهب.','ليش شعرك واقف؟','مو بسبب الكهرباء! هذي تسريحة. بس لو سألت صاحب المصنع بيقول غير.'),
 _TR('hayel','هايل العقال','عقاله وزنه ٣ كيلو وصبره أثقل',90000,0,2.4,12,10,1.1,_TL(2,'short',0,'ghutra','thobe',0,'black','beard'),25,'وزارة الصبر والتحمّل (سابقاً)','واقف أربع ساعات تحت الشمس وما تحرك.','خدم 25 سنة في وزارة ما تفتح إلا الخميس، وتعلم كيف ينتظر الطابور من غير ما يتأفف. الحين يعلّم الجنود الصبر الاحترافي.','ليش عقالك ضخم؟','كل ما تعبت أنقل عليه وزن! تمرين مستمر. وإن طاح راسي فالعقال يحميه.'),
 _TR('busultan','بو سلطان المخضرم','درّب آباء نص الحارة',180000,0,2.6,14,12,1,_TL(3,'bald',0,'shemagh','thobe',0,'black','bigbeard'),30,'معسكر الرمال الذهبية — الدفعة الأولى','كل قصصه تبدأ بـ«يوم كنا نجري في الصحرا…».','بدأ التدريب قبل ما يخترعون الحذاء الرياضي، وكان يدرّب بالبيدين! عنده ألف قصة، والجنود يتمنون يخلص وحدة.','ليش دايم تقول «يوم كنا»؟','لأن اللي يقول «الحين» يتعب، واللي يقول «يوم كنا» يرتاح ويحكي. مصلحة والله.'),
 _TR('hadid','الشيخ حديد','يثني الحديد بيده ويعتذر له',320000,0,2.8,16,14,1.15,_TL(4,'bald',0,'none','armor',0,'black','walrus'),33,'حدّادة السوق القديم + نادي الأثقال','الجنود يخافون يصافحونه.','كان حداداً يصنع السيوف، وكل سيف يرفعه مرة يجرّبه. بعد عشر سنين صار يرفع السندان بيد واحدة، وبالثانية يشرب الشاي.','ليش تعتذر للحديد؟','احترام! الحديد صبر عليّ ثلاثين سنة وأنا أضربه. أقل شي أقول له: آسف يا صاحبي.'),
 _TR('umqasim','أم قاسم الحازمة','جنودها يخافونها أكثر من العدو',480000,0,3,19,16,1,_TL(1,'bun',0,'none','abaya',0,'black','none','f'),28,'مطبخ الكتيبة الأولى ثم القيادة','يحبونها أكثر من أمهاتهم… ويخافونها أكثر.','بدأت بتجهيز الغداء للكتيبة، ثم صارت هي اللي تقول لهم وقت النوم والأكل والجري. ترقّت من المطبخ للقيادة بدون ما يوقّع أحد.','ليش ما أحد يجادلك؟','لأن بيدي ملعقة! ومن يجادلني ما ياخذ تحلية. الأمر بسيط يا بعد عمري.'),
 _TR('dahham','الجنرال دحّام','حاصل على ١٢ وساماً… كلها من متجر الهدايا',700000,0,3.3,22,18,1.05,_TL(2,'short',0,'goldhelm','armor',2,'black','handlebar'),40,'قيادة الأركان الوهمية — الفرع الأخضر','خدم في ٣٧ معركة والتفاصيل تتغيّر كل مرة.','يقول إنه فتح خمس قلاع، والحقيقة إنه فتح خمس علب تونة. لكن حماسه ما يقاوم، والجنود يصدقونه لأنهم يحبون القصة. أحياناً يأمرهم بالهجوم على الستارة.','ليش هاجمت الستارة؟','كانت تتحرك بشكل مريب! الحين أدري إنها الريح، بس الاحتياط واجب.'),
 _TR('zaman','أبو الزمان الخالد','يقولون درّب جدّ جدّ جدّك',1000000,0,3.6,25,20,1,_TL(1,'bald',4,'ghutra','robe',2,'black','bigbeard'),80,'كل مكان قبل أن يُبنى','عمره غامض وشنبه نفس شنب اللي في كتب التاريخ.','ظهر في ثلاثة كتب تاريخ قديمة بنفس الشنب. يقول إن سر الشباب هو القهوة والصبر والشماتة الخفيفة بالأعداء. ما يتذكر اسمه، لكن يتذكر كل معركة.','كم عمرك؟','والله أنسى! بس أذكر إني حملت أول مدفع عشان ما كان فيه عجلات.'),
 /* ---- بالجواهر (حقيقي) ---- */
 _TR('salaan','سلطان الأنيق','ما يتدرب إلا بثوب مكوي',0,25,1.3,3,3,1,_TL(1,'short',0,'ghutra','thobe',0,'black','goatee'),7,'بيوت الأزياء العسكرية — جدة','يدرّب بأناقة ويحاسب على الغبار.','بدأ مصمم أزياء للجنود، لكن لما شافهم يتدربون بملابس مكرمشة قال: لا… أنا بنفسي أدرّبهم! صار الجيش أنيق وبنفس الوقت أقوى.','ليش تكوي الثوب قبل كل تمرين؟','لأن النصر يحتاج مظهر! والعدو لو شافنا مكرمشين بيظن إننا نمنا بالمعركة.'),
 _TR('shammakh','شمّاخ الصحراء','يشم العدو من ٣ كيلو',0,60,1.6,6,6,1.05,_TL(3,'short',1,'shemagh','thobe',0,'black','bigbeard'),11,'قافلة الريح الذهبية — دليل رماية','يعرف الرمل من ريحته… ويعرف الجيش من خطوته.','عاش 11 سنة بين الكثبان يتتبع آثار القوافل. يقول إن العدو له ريحة، وإن أسوأ ريحة هي ريحة الخوف. جنوده ما يخافون… بس يتحممون زيادة.','كيف تشم العدو؟','بمنخاري! وبصراحة خطأت مرة وطلع اللي شميته عشاء في الجوار. بس الجنود استفادوا من الوجبة.'),
 _TR('nashmi','الكابتن نشمي','أشجع من طاقية الكابتن',0,120,2,9,9,1.15,_TL(2,'short',0,'helmet','armor',2,'black','mustache'),13,'الحرس الجبلي — فصيلة الصقور','ما شاف جندي كسلان إلا وحوّله لنشمي.','سقط من جبل مرتين وطلع ماشي. يقول إن السقوط أحسن مدرب. جنوده يتدربون على الصعود، وهو ينتظرهم تحت بالقهوة.','ليش تنتظرنا تحت دايماً؟','حتى أستقبلكم! الصعود للمبتدئين والقهوة للمدربين… هذي أصول المهنة.'),
 _TR('rayan','الخبير ريّان','يحلل كل شي حتى الشاي',0,250,2.4,12,12,1,_TL(0,'short',0,'none','suit',0,'black','glasses'),15,'معهد الإستراتيجيات الطريفة','عنده خطة لكل شي، وخطة بديلة للخطة.','يحل كل شي بالجداول: توقيت التمرين، حرارة الشاي، حتى زاوية الابتسامة. خطته نجحت 90%… والـ10% كانت يوم الأحد.','ليش تقيس كل شي بالمسطرة؟','القياس يعطي الدقة! وأنا ما أثق في شي ما انقاس. حتى الحب قست مرة… طلع 6 سم.'),
 _TR('shanbar','بروفيسور شنبر','دكتوراه في الشنب التطبيقي',0,450,2.8,16,15,1,_TL(1,'bald',4,'wizard','robe',5,'black','handlebar'),20,'جامعة الشنب التطبيقية — كلية القتال','شنبه حاصل على براءة اختراع.','كتب رسالة دكتوراه بعنوان «تأثير طول الشنب على حماس الجنود». النتيجة: كل سنتي شنب = 3% حماس. ما أحد صدّق، لكن الجنود كلهم صاروا يربّون شنب.','ليش شنبك على شكل رقم ٨؟','لأن اللانهاية رقم ٨ مقلوب! والشنب يمثل طموحي اللامحدود… وما عندي ماسك أحسن.'),
 _TR('haitham','الماستر هيثم','هادئ… لين تغلط',0,700,3.2,20,19,.9,_TL(2,'bald',0,'ninja','jacket',6,'black','none'),22,'دوجو الجبل الأزرق','ما أحد سمع صوته… بس الكل سمع الصوت اللي بعده.','تدرّب 22 سنة على الصمت. يقول إن أقوى ضربة هي اللي ما تتوقعها. جنوده يتعلمون الاختفاء، وبعضهم لسه يدور عليه من أسبوع.','ليش ما تتكلم؟','أتكلم! بس بهدوء… وإنت ما سمعتني لأن الهدوء مدرسة.'),
 _TR('saqr','القائد صقر الجزيرة','يشوف المعركة قبل ما تبدأ',0,1000,3.6,25,23,1.1,_TL(1,'short',0,'goldhelm','armor',4,'black','mustache'),26,'القيادة الجوية للصقور — أبو ظبي سابقاً','نظره حاد لدرجة إنه يعد الجنود بالمعسكر من بعيد.','طار مع الصقور 26 سنة يتعلم القيادة. يقول إن الجيش مثل سرب: لازم كل واحد يعرف دوره والباقي ينفّذ. وإن لقى حدا ما ينفذ، يبعثه للمطبخ.','ليش عندك صقر في كتفك؟','هذا المساعد! يقدم التقارير. وإذا ما عجبه تقريري… يقدم شكوى.'),
 _TR('azzam','الأسطورة عزّام','يقولون إنه قاتل تنيناً… وخسر',0,1400,4,30,27,1.18,_TL(3,'long',2,'viking','armor',0,'camo','bigbeard'),32,'جبهة الشمال البعيد — ثكنة الجليد','أسطورة حية… ونصفها قصص من عنده.','قاتل تنيناً مرة، والتنين خسر… بس بعد ما سرق حذاءه. يقول إنه ما يرضى يتقاعد قبل يرجع الحذاء. جنوده يشترون له أحذية كل سنة كمواساة.','ليش تلبس خوذة بقرون؟','عشان التنين يظن إني تنين! وبعدين الحاجز الرابع حقها يمسك المصباح.'),
 _TR('sultanm','السلطان المدرب','يدرّب كأنه يوزع أوسمة',0,1900,4.5,36,31,1.05,_TL(1,'short',0,'crown','thobe',0,'gold','goatee'),38,'قصر التدريب الملكي — الجناح الشرقي','كل جندي عنده يطلع بوسام على الأقل… حتى لو من الورق.','بدأ كمدرب عادي ثم اشترى تاجاً من السوق «لأنه يعطي هيبة». الحين ما أحد يجرؤ يقول له إنه بلاستيك. جنوده يؤدون له التحية في الصباح.','ليش تلبس التاج وأنت تدرّب؟','الهيبة! وبصراحة التاج يحميني من الشمس. وأحياناً أستخدمه كطاسة.'),
 _TR('abumalayin','أبو الملايين','قيل إن التدريب عنده بالملايين',0,2500,5,42,35,1.12,_TL(2,'short',0,'crown','suit',7,'gold','walrus'),45,'مجموعة الملايين للتدريب العالمي','يدرّبك وفي نفس الوقت يعطيك فاتورة بالفخر.','بدأ بدون شي، والحين عنده 12 فرع. يقول إن السر بسيط: اشتغل أكثر من غيرك واشرب قهوة أكثر منهم. وإذا انهزم، يجدد العقد.','ليش بنظارة شمس داخل الثكنة؟','عشان لمعان ذهب الجنود! والله نظرهم قوي. أنا أحمي نفسي من الفخر.')
];
TRAINER_LIST[TRAINER_LIST.length-1].L.face='shades';
const TRAINER_MAP={};for(const t of TRAINER_LIST)TRAINER_MAP[t.id]=t;
const GEM_SAR=.2;   // تقدير سعر الجوهرة بالريال (حزمة 50 جوهرة = 10 ر.س)

/* ---------- أنواع التدريب والراحة ---------- */
const ACT={
  hit:['🎯','يتدرب على الضرب'],lift:['🏋️','يرفع الأثقال'],push:['💪','يعمل تمارين ضغط'],run:['🏃','يجري حول الغرفة'],
  aim:['🏹','يتدرب على التصويب'],spar:['⚔️','مبارزة تدريبية'],guard:['🛡️','تدريب الدفاع'],stretch:['🤸','يتمدد ويسخّن'],
  map:['🗺️','يدرس الخريطة'],polish:['✨','يلمّع سلاحه'],rest:['😴','يرتاح'],watch:['📺','يتفرج على التلفزيون'],
  zen:['🧘','يتأمل ويهدأ'],salute:['🫡','يتدرب على التحية'],stand:['🫡','واقف في الصف']
};
const ACT_NEAR={hit:['dummy'],lift:['weights'],aim:['rack','dummy'],map:['maptable'],polish:['anvil','rack'],rest:['bunk','cot','carpet'],watch:['tv','bigtv']};
const ACT_POOL={melee:['hit','lift','push','spar','guard'],ranged:['aim','stretch','polish','run'],mage:['zen','map','stretch'],quick:['run','push','spar','stretch'],blast:['guard','run','polish']};
const WP_GRP={sword:'melee',club:'melee',fists:'melee',hammer:'melee',axe:'melee',spear:'melee',katana:'melee',flail:'melee',trident:'melee',scythe:'melee',banner:'melee',
  bow:'ranged',crossbow:'ranged',pistol:'ranged',rocket:'ranged',laser:'ranged',stone:'ranged',breath:'ranged',staff:'mage',wand:'mage',spark:'mage',whip:'quick',daggers:'quick',shuriken:'quick',claw:'quick',bomb:'blast',keg:'blast'};
const MOODS=['😠','😟','😐','🙂','😄'],MOOD_N=['غاضب','متضايق','عادي','مرتاح','في قمة السعادة'];
const NEED_CATS=[
  {k:'sleep',w:3,txt:'أسرّة ننام عليها (سرير عامل أو مزدوج)'},
  {k:'train',w:2,txt:'عدّة تدريب (دمية أو أثقال أو رف أسلحة)',has:['dummy','weights','rack','anvil','punchbag','jumprope','targetbd','pullbar','treadmill','shieldwall','archery','mageorb','bombpit','obstacle','armory','warhall','protein','speedtrack','crystal','smarttarget','irondummy','blastlab','holo','titangym','dragonforge']},
  {k:'relax',w:2,txt:'مكان نجلس فيه (تلفزيون أو سجادة أو كراسي)',has:['tv','bigtv','carpet','chair','table','sofa','majlis']},
  {k:'morale',w:1,txt:'شي يرفع المعنويات (راية أو لوحة أو طاولة الخريطة)',has:['flag','trophy','painting','maptable']},
  {k:'cozy',w:1,txt:'لمسة بيت (نبتة أو فانوس أو دلّة قهوة للضيوف)',has:['plant','lamp','lantern','coffee']}
];
/* رغبات الجنود: تتغير كل فترة. إذا اشتريتَ ما يريدون يمشون إليه ويستخدمونه ويفرحون */
const WISH={
  sleep:{ids:['bed','cot','bunk'],a:'sleep',i:'🛏️',t:'نبي سرير ننام عليه'},
  watch:{ids:['tv','bigtv'],a:'watch',i:'📺',t:'نبي تلفزيون نتفرج عليه'},
  sit:{ids:['sofa','majlis','carpet','chair'],a:'sit',i:'🛋️',t:'نبي مكان مريح نجلس فيه'},
  train:{ids:null,a:null,i:'🏋️',t:'نبي جهاز تمارين نتدرب عليه'},
  map:{ids:['maptable'],a:'map',i:'🗺️',t:'نبي طاولة خريطة ندرس عليها'},
  morale:{ids:['flag','trophy','painting'],a:'salute',i:'🚩',t:'نبي راية أو لوحة ترفع معنوياتنا'},
  cozy:{ids:['plant','lamp','lantern','coffee','fireplace'],a:'zen',i:'🪴',t:'نبي لمسة بيت: نبتة أو فانوس'}
};
const WISH_KEYS=Object.keys(WISH);
const SNAMES=['سعد','ماجد','بدر','فيصل','نايف','رائد','حمدان','مشعل','عيسى','هزاع','مبارك','شايع','ضيف','طلال','سلمان','عوّاد','قصي','وليد','ناصر','جابر'];
const CIVLINES=['شكله طويل العمر عنده حرب!','يا ساتر… الجيش طلع!','الله ينصر طويل العمر!','وش صاير؟ أبوي يقول نهرب!','ما شاء الله عساكر!'];
const FUN=['يا مدرب كفاية!','وين راحت الدلّة؟','أحس إني نسيت شي ✋','تعبنا والله 😅','سيدي الجندي ما ينام!','شكلي سمنت 😂','من اللي أكل التمر؟','أبي إجازة… ولو يوم!'];
const JOKES=['مرة جندي قال للمدرب: ليش دايم نبدأ بالجري؟ قال: لأن الهروب أول درس بالحرب! 😂','سألوا الجندي: وش تسوي لو شفت العدو؟ قال: أقول له يا هلا… وبعدين أتذكر إنه عدو.','المدرب علّمنا نقف بثبات. وقفنا ٣ ساعات والحين ما نعرف نمشي!','أصعب تمرين عندنا: نصحى الفجر بدون ما نحسّ بالمدرب.','قال المدرب: بالحرب لا تخاف! قلنا: وش الحل؟ قال: أنا أخاف عنكم.'];
const WHY_EXC=['يا طويل العمر، والله كان قراراً استراتيجياً… بس نسيت الاستراتيجية.','وش أقول؟ أمر المدرب وأنا نفذت، والتفاصيل عند الله.','عشان الرجولة! … ولا بالصراحة عشان الأكل ما وصل.','كان في سبب، بس والله طاح مني في الطريق.'];

/* ---------- حالة الحفظ ---------- */
function cleanTr(o){
  o=o&&typeof o==='object'?o:{};
  const own=[...new Set((Array.isArray(o.own)?o.own:[]).filter(id=>TRAINER_MAP[id]))];
  const ask={};if(o.ask&&typeof o.ask==='object')for(const id of own)if(Array.isArray(o.ask[id]))ask[id]=o.ask[id].filter(k=>['story','work','yrs','why','secret'].includes(k)).slice(0,5);
  return{own,act:own.includes(o.act)?o.act:null,ask,host:num(o.host,0,1e15,0),war:{raids:Math.floor(num(o.war&&o.war.raids,0,1e7,0)),wins:Math.floor(num(o.war&&o.war.wins,0,1e7,0)),stars:Math.floor(num(o.war&&o.war.stars,0,1e8,0)),loot:Math.floor(num(o.war&&o.war.loot,0,1e12,0)),last:o.war&&o.war.last&&typeof o.war.last.name==='string'?{name:o.war.last.name.slice(0,20),stars:Math.floor(num(o.war.last.stars,0,3,0)),pct:Math.floor(num(o.war.last.pct,0,100,0)),loot:Math.floor(num(o.war.last.loot,0,1e12,0))}:null},done:(Array.isArray(o.done)?o.done:[]).filter(id=>own.includes(id))};
}
function cleanTrq(a){
  if(!Array.isArray(a))return[];
  return a.filter(u=>u&&TROOPS[u.t]&&!TROOPS[u.t].hid).slice(0,QMAX).map(u=>({t:u.t,dur:num(u.dur,1000,864e5,5000),end:num(u.end,0,1e15,0)}));
}

/* ---------- المنطق ---------- */
const TR={
  tab:'gold',chat:null,ord:'line',out:null,
  record(name,stars,pct,loot,win){const w=this.st().war;w.raids++;if(win)w.wins++;w.stars+=stars;w.loot+=loot;w.last={name:String(name).slice(0,20),stars,pct:Math.round(pct*100),loot};save()},
  report(){
    const w=this.st().war,l=w.last;
    if(!w.raids)return'ما خضنا حرباً بعد يا طويل العمر… الجيش متحمّس وينتظر أمرك!';
    return`خضنا ${w.raids} غارة، انتصرنا في ${w.wins}، وجمعنا ${w.stars} نجمة و${fmt(w.loot)} ذهب. آخر غارة على «${l?l.name:'—'}»: ${l?'⭐'.repeat(l.stars)+'☆'.repeat(3-l.stars)+' — دمّرنا '+l.pct+'% وغنمنا '+fmt(l.loot):''}.`;
  },
  /* مواقع الصف: صفّان خلف المدرب */
  slot(r,i,total){
    const per=6,row=Math.floor(i/per),inRow=Math.min(per,total-row*per),col=i%per;
    return[r.W/2+(col-(inRow-1)/2)*1.3,3.2+row*1]
  },
  st(){if(!S.tr)S.tr=cleanTr(null);if(!S.trq)S.trq=[];return S.tr},
  cur(){const s=this.st();return s.act?TRAINER_MAP[s.act]:null},
  spd(){const c=this.cur();return c?c.sp:1},
  pow(){const c=S&&S.tr&&S.tr.act?TRAINER_MAP[S.tr.act]:null;return c?1+c.pw/100:1},
  cost(t,lv){const c=this.cur(),b=troopCost(t,lv),o={};for(const k in b)o[k]=Math.max(1,Math.round(b[k]*(1-(c?c.dc/100:0))));return o},
  /* مدة تدريب جندي واحد: الصغار أسرع، والمدرب والراحة يقلّلان الوقت */
  unitSec(t){
    const T=TROOPS[t],lv=S.troopLv[t]||1,base=(3+Math.pow(T.hp,.55)*.4)*(1+T.un/30)*(1+lv*.02);
    return Math.max(3,Math.round(base/(this.spd()*(.92+this.comfort().lvl*.04))));
  },
  /* راحة الجنود: من أثاث كل الثكنات */
  comfort(){
    const have={},lists=S.items.filter(i=>i.t==='barracks'&&i.lv>=1).map(i=>(S.interiors&&S.interiors[i.id])||[]);
    for(const l of lists)for(const f of l)have[f.f]=(have[f.f]||0)+1;
    const units=Math.max(1,Math.min(40,TROOP_IDS.reduce((a,t)=>a+(S.army[t]||0),0)+(S.trq||[]).length));
    const beds=(have.bunk||0)*2+(have.cot||0)+(have.bed||0)*2,miss=[];let sc=0,tot=0;
    for(const c of NEED_CATS){
      tot+=c.w;
      const ok=c.k==='sleep'?beds>=Math.ceil(units/2):c.has.some(x=>have[x]);
      if(ok)sc+=c.w;else miss.push(c);
    }
    const pct=sc/tot;
    return{pct,lvl:pct<.2?0:pct<.45?1:pct<.7?2:pct<.9?3:4,miss};
  },
  moodOf(n){return clamp(this.comfort().lvl-(n.seed%4===0?1:0)+(n.joy>0?2:0)-(n.wst==='need'?1:0),0,4)},
  /* ---- الطابور ---- */
  enqueue(t,n){
    this.st();const q=S.trq,T=TROOPS[t];let done=0;
    for(let i=0;i<n;i++){
      if(armyUsed()+T.hous>capacity()){if(!done){toast('المعسكرات ممتلئة');Sfx.play('error')}break}
      if(S.tut.done&&q.length>=QMAX){if(!done){toast('طابور التدريب ممتلئ ('+QMAX+')');Sfx.play('error')}break}
      if(!spend(this.cost(t,S.troopLv[t]),done>0))break;
      if(!S.tut.done){S.army[t]=(S.army[t]||0)+1;done++;continue}      // أثناء التعليم: فوري
      const dur=this.unitSec(t)*1000;q.push({t,dur,end:(q.length?q[q.length-1].end:NOW())+dur});done++;
    }
    if(done){Sfx.play('build');if(S.tut.done)toast(`⏳ بدأ التدريب: ${done>1?done+' × ':''}${T.n} (${fmtT(this.unitSec(t))} للواحد)`);if(typeof tutAdvance==='function')tutAdvance('train');save();if(room&&room.kind==='army')this.spawn();showMain('army')}
  },
  tick(){
    if(!S||!S.trq)return;
    const q=S.trq;let n=0,last=null;
    while(q.length&&NOW()>=q[0].end){const u=q.shift();S.army[u.t]=(S.army[u.t]||0)+1;n++;last=u.t}
    if(n){
      track('train',n);save();Sfx.play('levelup');toast(`✅ تخرّج ${n>1?n+' جنود':'جندي'}: ${TROOPS[last].n}`);
      if(room&&room.kind==='army')this.spawn();
      if(tab==='army'&&!$('modal').classList.contains('on')){const v=$('view'),st=v.scrollTop;v.innerHTML=viewArmy();v.scrollTop=st}
    }
    if(q.length&&$('trBar')){const u=q[0],rem=(u.end-NOW())/1000;$('trBar').style.width=Math.min(100,100-rem*1000/u.dur*100)+'%';$('trRem').textContent='⏳ '+fmtT(rem)}
    const c=$('rQueue');if(c&&room&&room.kind==='army')c.textContent=q.length?`🏋️ ${q.length} قيد التدريب`:'';
  },
  cancel(i){
    const q=S.trq,u=q[i];if(!u)return;
    const c=this.cost(u.t,S.troopLv[u.t]);for(const k in c)S[k]=(S[k]||0)+Math.floor(c[k]*.8);
    q.splice(i,1);let prev=i>0?q[i-1].end:NOW();for(let j=i;j<q.length;j++){prev=Math.max(prev,NOW())+q[j].dur;q[j].end=prev}
    save();toast('أُلغي التدريب واسترجعت 80%');Sfx.play('click');if(room&&room.kind==='army')this.spawn();showMain('army');
  },
  rush(){
    const q=S.trq;if(!q.length)return;const g=rushGems((q[q.length-1].end-NOW())/1000);
    modal(`<h2>⚡ إنهاء التدريب الآن؟</h2><p>يتخرّج كل الجنود فوراً مقابل 💎 ${g}</p>`,[['أنهِ الآن','green',()=>{closeModal();payWithGems(g,'rushtrain',()=>{for(const u of S.trq)u.end=0;TR.tick();save();topBar()})}],['لاحقاً','',closeModal]]);
  },
  /* تسريح جندي لا تريده: يرجع لك 30% من الحديد */
  dismiss(t){
    if(!(S.army[t]>0))return;const T=TROOPS[t],back=Math.floor((this.cost(t,S.troopLv[t]).iron||0)*.3);
    modal(`<h2>🗑 تسريح ${esc(T.n)}؟</h2><p class="sub">يغادر جندي واحد الجيش ويرجع لك ⛏️ ${back}. لا يمكن التراجع.</p>`,
      [['سرّحه','red',()=>{closeModal();if(S.army[t]>0){S.army[t]--;S.iron+=back;save();Sfx.play('brk');toast(`سُرّح ${T.n}. الله يوفقه`);if(room&&room.kind==='army')this.spawn();showMain('army')}}],['إلغاء','',closeModal]]);
  },
  /* ---- المدربون ---- */
  own(id){return this.st().own.includes(id)},
  buy(id){
    const T=TRAINER_MAP[id];if(!T||this.own(id))return;
    const done=()=>{const s=this.st();if(!s.own.includes(id))s.own.push(id);if(!s.act)s.act=id;save();Sfx.play('levelup');toast(`🎉 انضم ${T.n} إلى ثكنتك!`);burst('⭐',12);topBar();render()};
    if(T.gems){
      const sar=Math.round(T.gems*GEM_SAR);
      modal(`<h2>💎 شراء ${esc(T.n)}</h2><p>السعر: 💎 ${T.gems} (≈ ${sar} ر.س)</p><p class="sub">تُصرف الجواهر المجانية أولاً، ثم المشتراة. لا خصم قبل تأكيدك.</p>`,
        [['تأكيد الشراء','green',()=>{closeModal();payWithGems(T.gems,'trainer:'+id,done)}],['إلغاء','',closeModal]]);
    }else{
      modal(`<h2>🪙 تعيين ${esc(T.n)}</h2><p>السعر: 🪙 ${fmt(T.gold)}</p>`,[['اشترِ','green',()=>{closeModal();if(spend({gold:T.gold}))done()}],['إلغاء','',closeModal]]);
    }
  },
  setAct(id){const s=this.st();if(!s.own.includes(id))return;s.act=id;save();toast(`✔ ${TRAINER_MAP[id].n} هو مدرب الثكنة الآن`);if(room&&room.kind==='army')this.spawn();render()},
  effects(T){return`⏩ ×${T.sp} · 💪 +${T.pw}% · 🏷 −${T.dc}%`},
  portrait(T,k=4){return`<span style="display:inline-block;transform:scale(${T.sc});transform-origin:bottom">${imgOf(personSprite(T.L,{frame:0,metal:TIERCOL[2]}),k)}</span>`},
  card(T){
    const own=this.own(T.id),act=this.st().act===T.id,price=T.gems?`💎 ${fmt(T.gems)} <small>(≈ ${Math.round(T.gems*GEM_SAR)} ر.س)</small>`:`🪙 ${fmt(T.gold)}`;
    return`<div class="panel card trcard ${act?'sel':''}"><div class="trpic">${this.portrait(T,3)}</div><b>${esc(T.n)}</b><small>${esc(T.role)}</small>
    <small>🎖 خبرة ${T.yrs} سنة · 📍 ${esc(T.work)}</small><small class="trfx">${this.effects(T)}</small><small>${esc(T.bio)}</small>
    ${own?`<div class="row"><button class="btn ${act?'sel':'green'}" data-act="trset" data-id="${T.id}" ${act?'disabled':''}>${act?'✔ مدرب الثكنة':'عيّنه'}</button><button class="btn blue" data-act="trask" data-id="${T.id}">💬 اسأله</button></div>`
      :`<button class="btn ${T.gems?'gold':'green'}" data-act="trbuy" data-id="${T.id}">${price}</button><small class="sub">🔒 اشتره لتسمع قصته</small>`}</div>`;
  },
  qHtml(){
    const q=S.trq||[];if(!q.length)return'';
    const first=q[0],rem=(first.end-NOW())/1000;
    return`<div class="panel wide" id="trBox"><h2>🏋️ يتدربون الآن (${q.length}/${QMAX})</h2>
    <p><b>${esc(TROOPS[first.t].n)}</b> <span id="trRem">⏳ ${fmtT(rem)}</span></p><div class="bar"><i id="trBar" style="width:${Math.min(100,100-rem*1000/first.dur*100)}%"></i></div>
    <div class="row">${q.map((u,i)=>`<button class="btn" data-act="trcancel" data-i="${i}" aria-label="إلغاء تدريب ${esc(TROOPS[u.t].n)}" title="اضغط للإلغاء">${TROOPS[u.t].n}${i===0?' ⏳':''} ✕</button>`).join('')}</div>
    <div class="row"><button class="btn blue" data-act="trrush">⚡ أنهِ الكل 💎${rushGems((q[q.length-1].end-NOW())/1000)}</button></div></div>`;
  },
  armyPanel(){
    const c=this.cur(),cf=this.comfort();
    return`<div class="panel wide"><h2>👨‍🏫 مدرب الثكنة</h2>${c?`<div class="row" style="align-items:center">${this.portrait(c,3)}<div style="text-align:right"><b>${esc(c.n)}</b><br><small>${this.effects(c)}</small></div></div>`:'<p class="sub">ما عندك مدرب بعد. المدرب يسرّع التدريب ويقوّي جنودك ويخفّض التكلفة.</p>'}
    <p class="sub">راحة الجنود: ${MOODS[cf.lvl]} ${MOOD_N[cf.lvl]} — كل ما زادت الراحة زادت سرعة التدريب.</p>
    <div class="row"><button class="btn gold" data-act="trmore">👨‍🏫 قائمة المدربين</button><button class="btn blue" data-act="trbarr">🏠 ادخل الثكنة</button></div></div>`;
  },
  html(){
    const gold=TRAINER_LIST.filter(t=>!t.gems),gems=TRAINER_LIST.filter(t=>t.gems),list=this.tab==='gems'?gems:gold,c=this.cur();
    return`<div class="panel wide"><h2>👨‍🏫 المدربون</h2><p class="sub">مدرب واحد فعّال في الثكنة: ⏩ يسرّع التدريب · 💪 يقوّي الجنود · 🏷 يخفّض تكلفة التدريب. بعد الشراء تقدر تسأله عن قصته وتعليل مواقفه.</p>
    ${c?`<p>مدربك الحالي: <b>${esc(c.n)}</b> — ${this.effects(c)}</p>`:''}
    <div class="row"><button class="btn ${this.tab==='gold'?'sel':''}" data-act="trtab" data-k="gold">🪙 بذهب اللعبة</button><button class="btn ${this.tab==='gems'?'sel':''}" data-act="trtab" data-k="gems">💎 بالجواهر (حقيقي)</button></div>
    ${this.tab==='gems'?'<p class="sub">مدربو الجواهر أقوى بكثير. الجواهر تُشترى من المتجر بالريال، وتصرف الجواهر المجانية أولاً.</p>':''}</div>
    <div class="grid">${list.map(t=>this.card(t)).join('')}</div>`;
  },
  /* ---- الجنود داخل الثكنة ---- */
  spawn(){
    const r=room;if(!r||r.kind!=='army'||!r.world)return;
    if(r.npcs)for(const n of r.npcs){const i=r.world.ents.indexOf(n.e);if(i>=0)r.world.ents.splice(i,1)}
    r.npcs=[];this.st();
    const units=[];
    const types=TROOP_ORDER.filter(t=>S.army[t]>0),left={};for(const t of types)left[t]=S.army[t];
    for(let k=0;k<8;){let any=false;for(const t of types){if(left[t]>0&&k<8){units.push({t,i:S.army[t]-left[t]});left[t]--;k++;any=true}}if(!any)break}
    S.trq.slice(0,3).forEach((u,i)=>units.push({t:u.t,i:100+i,q:i}));
    const add=(o)=>{
      const sp=o.spr,e=makeEnt('npc',o.x,o.y,{team:0,spr:sp,sc:o.sc,r:.25,hp:1,max:1});
      const n={...o,e,tx:null,ty:null,act:'push',actT:0,say:null,sayT:0,moving:false};r.world.ents.push(e);r.npcs.push(n);return n;
    };
    const c=this.cur();
    if(c){add({kind:'trainer',id:c.id,name:c.n,seed:7,x:r.W/2+1.5,y:3.2,sc:c.sc,spr:[personSprite(c.L,{frame:0,metal:TIERCOL[2]}),personSprite(c.L,{frame:1,metal:TIERCOL[2]})]})}
    for(const u of units){
      const p=this.freeSpot(r),seed=(u.t.length*131+u.i*17+u.t.charCodeAt(0)*7)>>>0,T=TROOPS[u.t];
      add({kind:'troop',t:u.t,q:u.q,name:SNAMES[seed%SNAMES.length],seed,x:p[0],y:p[1],sc:T.sc?Math.min(1.3,T.sc*.8):1,spr:troopSprites(u.t,S.troopLv[u.t]||1)});
    }
    r.greeted=false;this.ord='line';this.userOrd=false;this.out=null;
    const tr=r.npcs.filter(n=>n.kind==='troop');
    tr.forEach((n,i)=>{const p=this.slot(r,i,tr.length);n.x=p[0];n.y=p[1];n.e.x=n.x;n.e.y=n.y;n.act='stand'});
    const t=r.npcs.find(n=>n.kind==='trainer');if(t){t.x=r.W/2;t.y=3.2+Math.ceil(Math.max(1,tr.length)/6)*1+.5;t.e.x=t.x;t.e.y=t.y;t.act='stand'}
  },
  orderTarget(n,r,i,total){
    const h=r.hero;
    if(this.ord==='line')return n.kind==='trainer'?[r.W/2,3.2+Math.ceil(Math.max(1,total)/6)*1+.5]:this.slot(r,i,total);
    if(this.ord==='follow'){const k=n.kind==='trainer'?-1:i,row=Math.floor(k/4),col=k<0?0:k%4-1.5,bx=-Math.cos(h.ang),by=-Math.sin(h.ang),d=1.1+row*.8;
      return[h.x+bx*d-by*col*.9,h.y+by*d+bx*col*.9]}
    return null;
  },
  freeSpot(r){
    for(let k=0;k<60;k++){
      const x=1.6+Math.random()*(r.W-3.2),y=3+Math.random()*(r.H-4.6);
      if(y>r.H-2.2&&Math.abs(x-r.W/2)<2)continue;
      if(!isSolid(r.world,x,y,.3))return[x,y];
    }
    return[r.W/2,r.H-3];
  },
  /* موقع الواقف والمستلقي لكل أثاث */
  spotOf(f,k,cnt){
    const d=FURN[f.f],ox=cnt>1?(k-(cnt-1)/2)*.7:0,cx=f.x+d[2]/2+ox,cy=f.y+d[3]/2;
    const c=[[cx,f.y+d[3]+.55],[f.x+d[2]+.55,cy],[f.x-.55,cy],[cx,f.y-.3],[f.x+d[2]+.55,f.y+d[3]+.55],[f.x-.55,f.y+d[3]+.55]];
    let tx=null,ty=0;for(const q of c){if(!isSolid(room.world,q[0],q[1],.25)){tx=q[0];ty=q[1];break}}
    return tx===null?null:{tx,ty,cx,cy};
  },
  wishItems(n,r){
    const w=WISH[n.wish];if(!w)return[];
    if(n.wish==='train'){const g=EQP.grpOf(n.t);return r.list.filter(f=>EQ[f.f]&&(EQ[f.f].g==='all'||EQ[f.f].g===g))}
    return r.list.filter(f=>w.ids.includes(f.f));
  },
  newWish(n){
    let k;do{k=WISH_KEYS[(Math.random()*WISH_KEYS.length)|0]}while(k===n.wish&&WISH_KEYS.length>1);
    n.wish=k;n.wst='go';n.wishT=50+Math.random()*50;
    if(!this.wishItems(n,room).length){n.wst='need';n.say='💭 '+WISH[k].t;n.sayT=4}
  },
  /* أمر الراحة: أسرّة ثم كنب وسجاد وكراسي */
  restPlan(){
    const r=room;if(!r||r.kind!=='army')return;
    const cap={bed:2,bunk:2,cot:1,sofa:2,majlis:3,carpet:3,chair:1},order=['bed','bunk','cot','sofa','majlis','carpet','chair'],out=[];
    for(const id of order)for(const f of r.list.filter(f=>f.f===id)){
      const c=cap[id];for(let k=0;k<c;k++){const sp=this.spotOf(f,k,c);if(sp){sp.act=['bed','bunk','cot'].includes(id)?'sleep':'sit';out.push(sp)}}
    }
    r.restSlots=out;
  },
  pickRest(n){
    const r=room,trs=r.npcs.filter(x=>x.kind==='troop'),i=trs.indexOf(n);
    if(!r.restSlots)this.restPlan();
    const sp=i>=0?r.restSlots[i]:null;
    if(sp){n.tx=sp.tx;n.ty=sp.ty;n.act=sp.act;n.cx=sp.cx;n.cy=sp.cy}
    else{const p=this.freeSpot(r);n.tx=p[0];n.ty=p[1];n.act='sit';n.cx=undefined}
    n.actT=1e9;n.go=true;
  },
  pickAct(n){
    const r=room,T=TROOPS[n.t];
    if(n.kind==='trainer'){n.act='salute';n.actT=5+Math.random()*5;const p=this.freeSpot(r);n.tx=p[0];n.ty=Math.min(p[1],r.H-3.5);return}
    if(this.ord==='rest')return this.pickRest(n);
    n.cx=undefined;
    /* انتهى استخدام ما يريد → فرح */
    if(n.wuse){n.wuse=false;n.wst='done';n.joy=75;n.wishT=Math.min(n.wishT||30,30+Math.random()*25);n.say='الحمد لله 😄';n.sayT=3;Sfx.tone(660,.08,'triangle',.05)}
    if(!n.wish||n.wishT<=0)this.newWish(n);
    if(n.wst==='go'||n.wst==='need'){
      const fs=this.wishItems(n,r);
      if(fs.length){
        const f=fs[(Math.random()*fs.length)|0],w=WISH[n.wish],a=w.a||EQ[f.f].a,sp=this.spotOf(f,0,1);
        if(sp){n.tx=sp.tx;n.ty=sp.ty;n.act=a==='sleep'?'sleep':a;n.cx=sp.cx;n.cy=sp.cy;n.actT=10+Math.random()*4;n.go=true;n.wuse=true;n.wst='go';return}
      }else n.wst='need';
    }
    const pool=(ACT_POOL[WP_GRP[T.wp]||'melee']).slice();
    if(n.q===undefined||n.q===null){pool.push('salute','map');if(Math.random()<.35)pool.push('rest','watch')}
    let id=pool[(Math.random()*pool.length)|0];
    if(ACT_NEAR[id]){
      const fs=r.list.filter(f=>ACT_NEAR[id].includes(f.f));
      if(!fs.length)id='push';
      else{const f=fs[(Math.random()*fs.length)|0],sp=this.spotOf(f,0,1);if(sp){n.tx=sp.tx;n.ty=sp.ty}else n.tx=null}
    }
    if(!ACT_NEAR[id]||n.tx===null||n.tx===undefined){const p=this.freeSpot(r);n.tx=p[0];n.ty=p[1]}
    n.act=id;n.actT=6+Math.random()*8;n.go=true;
  },
  /* تغيّر الأثاث: يعيد الجنود التفكير فيما يريدون */
  onFurn(){
    const r=room;if(!r||r.kind!=='army'||!r.npcs)return;
    r.restSlots=null;if(this.ord==='rest')this.restPlan();
    if(this.ord==='line'&&!this.userOrd)this.ord='free';
    for(const n of r.npcs){n.actT=0;n.go=false;n.tx=null;n.wuse=false;n.lay=null}
    r.funT=.5;
  },
  update(dt){
    const r=room;if(!r||!r.npcs)return;
    r.funT=(r.funT||6)-dt;
    if(this.ord==='line'&&!this.userOrd&&r.t>7){this.ord='free';for(const n of r.npcs)n.actT=0}
    if(r.funT<=0&&r.npcs.length){r.funT=7+Math.random()*8;const t=r.npcs.filter(n=>n.kind==='troop'),nd=t.filter(n=>n.wst==='need');if(t.length){const n=nd.length&&Math.random()<.7?nd[(Math.random()*nd.length)|0]:t[(Math.random()*t.length)|0];n.say=n.wst==='need'&&WISH[n.wish]?'💭 '+WISH[n.wish].t:FUN[(Math.random()*FUN.length)|0];n.sayT=3.6}}
    const h=r.hero;
    const trs=r.npcs.filter(n=>n.kind==='troop');
    for(const n of r.npcs){
      if(n.sayT>0){n.sayT-=dt;if(n.sayT<=0)n.say=null}
      n.moving=false;
      if(n.kind==='troop'){n.wishT=(n.wishT||0)-dt;if(n.joy>0)n.joy-=dt}
      if(this.ord==='free'||this.ord==='rest'){
        n.actT-=dt;if(n.actT<=0)this.pickAct(n);
      }else{
        n.act='stand';const tg=this.orderTarget(n,r,trs.indexOf(n),trs.length);
        if(tg){n.tx=tg[0];n.ty=tg[1]}else{n.tx=null;n.go=true}
      }
      if(n.tx!==null&&n.tx!==undefined){
        const dx=n.tx-n.x,dy=n.ty-n.y,d=Math.hypot(dx,dy);
        if(d<.15){if(this.ord==='rest'&&!n.rs){n.rs=true;n.say='الحمد لله';n.sayT=3;if(!r.restSaid){r.restSaid=1;Sfx.tone(520,.1,'triangle',.05)}}}
        else{
          const sp=(this.ord==='follow'?Math.min(4,1.4+d*.9):n.act==='run'?2.4:1.5)*dt,sx=dx/d*sp,sy=dy/d*sp;
          if(!isSolid(r.world,n.x+sx,n.y,.2))n.x+=sx;else n.stuck=(n.stuck||0)+dt;
          if(!isSolid(r.world,n.x,n.y+sy,.2))n.y+=sy;else n.stuck=(n.stuck||0)+dt;
          n.moving=true;if(n.stuck>1.5){n.stuck=0;n.actT=0}
        }
      }
      n.e.x=n.x;n.e.y=n.y;n.e.bob+=dt*(n.moving?9:2);
      if(n.kind==='trainer'&&!r.greeted&&r.t>1.2&&this.ord==='line'){
        r.greeted=true;n.say='أمرك يا طويل العمر! الجيش جاهز 🫡';n.sayT=5;
        toast('👨‍🏫 '+n.name+': أمرك يا طويل العمر! الجيش جاهز. '+this.report());Sfx.tone(520,.12,'triangle',.08);
        for(const t of trs){t.say='🫡';t.sayT=3}
      }
    }
  },
  drawNpc(x,n,t){
    const e=n.e,img=e.spr[Math.floor(t*(n.moving?6:2))%2];if(!img)return;
    let ox=0,oy=0;
    if(!n.moving)switch(n.act){
      case'hit':case'spar':ox=Math.sin(t*9+n.seed)*1.6;break;
      case'lift':oy=-Math.abs(Math.sin(t*3+n.seed))*2.5;break;
      case'push':oy=Math.sin(t*5+n.seed)>0?1.5:0;break;
      case'stretch':ox=Math.sin(t*2+n.seed)*1.2;break;
      case'zen':oy=-1.5+Math.sin(t*1.5+n.seed);break;
      case'rest':case'sit':oy=2;break;
      case'bag':ox=Math.sin(t*10+n.seed)*1.4;break;
      case'rope':oy=-Math.abs(Math.sin(t*6+n.seed))*3;break;
      case'pull':oy=-Math.abs(Math.sin(t*2.5+n.seed))*3.5;break;
      case'orb':oy=-1-Math.sin(t*2+n.seed)*1.5;break;
      case'shoot':ox=Math.sin(t*3+n.seed)>.8?-1:0;break;
      case'guard':ox=Math.sin(t*6+n.seed)>0?1:-1;break;
    }
    const w=img.width*n.sc,h=img.height*n.sc,px=n.x*TS,py=n.y*TS;
    const arrived=!n.moving&&n.tx!=null&&Math.hypot(n.tx-n.x,n.ty-n.y)<.2;
    if(arrived&&n.act==='sleep'&&n.cx!==undefined){
      const lx=n.cx*TS,ly=n.cy*TS;x.save();x.translate(lx,ly);x.rotate(-Math.PI/2);x.drawImage(img,-w/2,-h/2+2,w,h);x.restore();
      x.textAlign='center';x.font='bold 7px sans-serif';x.fillStyle='#fff';x.fillText('z'.repeat(1+Math.floor(t*1.5)%3),lx+6,ly-8-Math.sin(t*2)*1.5);
      if(n.say){x.font='bold 6px Tahoma';const tw=x.measureText(n.say).width+6;x.fillStyle='#fff';x.fillRect(lx-tw/2,ly-20,tw,9);x.fillStyle='#000';x.fillText(n.say,lx,ly-13)}
      return;
    }
    x.fillStyle='#0003';x.fillRect(px-5*n.sc,py-1,10*n.sc,3);
    x.drawImage(img,px-w/2+ox,py-h+3+oy,w,h);
    x.textAlign='center';x.fillStyle='#000';
    if(n.kind==='troop'){
      x.font='8px sans-serif';x.fillText(MOODS[this.moodOf(n)]+(n.wst==='need'&&WISH[n.wish]?WISH[n.wish].i:''),px,py-h-1);
      if(!n.moving&&ACT[n.act]){x.font='7px sans-serif';x.fillText(ACT[n.act][0],px+w/2+3,py-h*.55)}
      if(n.q!==undefined&&n.q!==null&&S.trq[n.q]){const u=S.trq[n.q],f=n.q===0?clamp(1-(u.end-NOW())/u.dur,0,1):0;x.fillStyle='#000a';x.fillRect(px-7,py+3,14,3);x.fillStyle='#3ddc5a';x.fillRect(px-7,py+3,14*f,3)}
    }else{x.font='8px sans-serif';x.fillText('👨‍🏫',px,py-h-1)}
    if(n.say){
      x.font='bold 6px Tahoma';const tw=x.measureText(n.say).width+6;
      x.fillStyle='#fff';x.fillRect(px-tw/2,py-h-14,tw,9);x.fillStyle='#000';x.fillText(n.say,px,py-h-7);
    }
  },
  npcAt(tx,ty){
    const r=room;if(!r||!r.npcs)return null;let best=null,bd=1e9;
    for(const n of r.npcs){
      const dx=Math.abs(tx-n.x),dy=ty-n.y;
      if(dx<.75*n.sc&&dy>-1.7*n.sc&&dy<.6){const d=dx+Math.abs(dy);if(d<bd){bd=d;best=n}}
    }
    return best;
  },
  tapNpc(t){const n=this.npcAt(t.x,t.y);if(!n)return false;this.chatWith(n);return true},
  fpNpc(){
    const r=room;if(!r||!r.npcs)return false;const h=r.hero;let best=null,bd=1e9;
    for(const n of r.npcs){
      const dx=n.x-h.x,dy=n.y-h.y,d=Math.hypot(dx,dy);if(d>4||d<.2)continue;
      let a=Math.atan2(dy,dx)-h.ang;a=Math.atan2(Math.sin(a),Math.cos(a));
      if(Math.abs(a)<.4&&d<bd){bd=d;best=n}
    }
    if(!best)return false;this.chatWith(best);return true;
  },
  ordersModal(){
    modal('<h2>📣 الأوامر</h2><p class="sub">اختر أمراً للجيش. يطيعونك في الثكنة وخارجها.</p>',
      [['🧍 اصطفّوا','blue',()=>{closeModal();TR.order('line')}],['⚒ تدريب عادي','green',()=>{closeModal();TR.order('free')}],['🏃 اتبعوني','gold',()=>{closeModal();TR.order('follow')}],['✋ قفوا مكانكم','',()=>{closeModal();TR.order('hold')}],['😴 استراحوا','blue',()=>{closeModal();TR.order('rest')}],['✅ جاهزين؟','blue',()=>{closeModal();TR.order('ready')}],['إغلاق','',closeModal]]);
  },
  order(k){
    const r=room;
    if(k==='ready'){
      const msg='جاهزين يا طويل العمر! 🫡';
      if(r&&r.npcs)for(const n of r.npcs){n.say=msg;n.sayT=3}
      if(this.out&&village)for(const e of village.world.ents)if(e.kind==='npc'){floatText(village.world,e.x,e.y-1,'جاهزين!','#fff')}
      toast('⚔️ '+msg);Sfx.play('click');return;
    }
    this.ord=k;Sfx.play('click');if(k==='rest')this.restPlan();
    const m={line:'اصطفّوا!',free:'تدريب عادي',follow:'اتبعوني!',hold:'قفوا مكانكم!',rest:'استراحوا!'}[k];this.userOrd=true;
    if(r&&r.npcs){for(const n of r.npcs){n.say=k==='rest'?'الحمد لله':'أبشر يا طويل العمر!';n.sayT=2.5;n.tx=null;n.go=false;n.actT=0;n.rs=false;n.lay=null}if(k==='line')r.greeted=true}
    if(this.out){this.out.mode=k==='hold'||k==='rest'?'hold':'follow';if(village)for(const e of village.world.ents)if(e.kind==='npc')floatText(village.world,e.x,e.y-1,k==='rest'?'الحمد لله':'أبشر!','#7cf0ff')}
    toast('📣 '+m+' — أبشر يا طويل العمر!');
  },
  /* الخروج مع الجيش إلى القرية */
  onLeave(){
    const r=room;this.out=null;
    if(r&&r.npcs&&r.kind==='army'&&this.ord==='follow'){
      const u=r.npcs.map(n=>({spr:n.spr,sc:n.sc,trainer:n.kind==='trainer'}));if(u.length)this.out={units:u,mode:'follow',home:false,said:{}};
    }
  },
  vSpawn(){
    const v=village;if(!v)return;const b=$('vOrd');
    if(b)b.style.display=this.out?'':'none';
    if(!this.out)return;
    this.out.units.forEach((u,i)=>{const e=makeEnt('npc',v.hero.x+(i%4-1.5)*.9,v.hero.y+1+Math.floor(i/4)*.8,{team:0,spr:u.spr,sc:u.sc,r:.25,hp:1,max:1,vf:1});v.world.ents.push(e)});
    toast('📣 الجيش معك. اضغط «الأوامر» للتحكم فيه');
  },
  vUpdate(dt){
    const v=village,o=this.out;if(!v||!o)return;const w=v.world,h=v.hero;
    const fs=w.ents.filter(e=>e.vf);
    fs.forEach((e,i)=>{
      e.bob+=dt*3;
      if(o.mode!=='follow')return;
      const row=Math.floor(i/4),col=i%4-1.5,bx=-Math.cos(h.ang),by=-Math.sin(h.ang),d=1.2+row*.8,tx=h.x+bx*d-by*col*.9,ty=h.y+by*d+bx*col*.9,dx=tx-e.x,dy=ty-e.y,dd=Math.hypot(dx,dy);
      if(dd>.2){const sp=Math.min(4.5,1.4+dd*.9)*dt;if(!isSolid(w,e.x+dx/dd*sp,e.y,.2))e.x+=dx/dd*sp;if(!isSolid(w,e.x,e.y+dy/dd*sp,.2))e.y+=dy/dd*sp}
    });
    for(const c of w.ents){
      if(c.kind!=='civ')continue;const dx=h.x-c.x,dy=h.y-c.y,d=Math.hypot(dx,dy);
      if(d<7&&!o.said[c.bob|0]&&!o.home){o.said[c.bob|0]=1;floatText(w,c.x,c.y-1,CIVLINES[(Math.random()*CIVLINES.length)|0],'#fff')}
      if(!o.home&&d<9&&d>2.5){const sp=1.1*dt;if(!isSolid(w,c.x+dx/d*sp,c.y,.2))c.x+=dx/d*sp;if(!isSolid(w,c.x,c.y+dy/d*sp,.2))c.y+=dy/d*sp}
    }
  },
  vOrders(){
    modal('<h2>📣 أوامر الجيش والأهالي</h2>',[['🏃 اتبعوني','gold',()=>{closeModal();TR.order('follow')}],['✋ قفوا هنا','blue',()=>{closeModal();TR.order('hold')}],['😴 استراحوا','blue',()=>{closeModal();TR.order('rest')}],['✅ جاهزين؟','green',()=>{closeModal();TR.order('ready')}],
      ['🏠 يا أهل القرية ارجعوا بيوتكم','',()=>{closeModal();const o=TR.out;if(!o)return;o.home=true;if(village)for(const c of village.world.ents)if(c.kind==='civ')floatText(village.world,c.x,c.y-1,'أبشر يا طويل العمر!','#7cf0ff');toast('🏠 أهل القرية: أبشر يا طويل العمر!')}],
      ['⛺ ارجعوا الثكنة','red',()=>{closeModal();if(village)village.world.ents=village.world.ents.filter(e=>!e.vf);TR.out=null;const b=$('vOrd');if(b)b.style.display='none';toast('الجيش رجع الثكنة')}],['إغلاق','',closeModal]]);
  },
  listModal(){
    const r=room;if(!r||!r.npcs)return;
    const rows=r.npcs.map((n,i)=>`<button class="btn" data-act="trnpc" data-i="${i}">${n.kind==='trainer'?'👨‍🏫':MOODS[this.moodOf(n)]} ${esc(n.name)}${n.kind==='troop'?' — '+esc(TROOPS[n.t].n):' (المدرب)'}</button>`).join('');
    modal(`<h2>👥 جنود الثكنة</h2><p class="sub">اضغط واحداً لتتحدث معه، أو المس الجندي في الغرفة.</p><div class="row">${rows||'<span class="sub">لا جنود بعد. درّب جنوداً من تبويب الجيش.</span>'}</div>`,[['👨‍🏫 قائمة المدربين','gold',()=>{closeModal();leaveRoom();moreTab='trainers';showMain('more')}],['إغلاق','',closeModal]]);
  },
  /* ---- المحادثة ---- */
  chatWith(n){
    const c=n.kind==='trainer'?{kind:'trainer',T:TRAINER_MAP[n.id],n}:{kind:'troop',n};
    this.openChat(c);
  },
  chatTrainer(id){const T=TRAINER_MAP[id];if(T&&this.own(id))this.openChat({kind:'trainer',T,n:null})},
  openChat(c){
    this.chat=c;
    const isT=c.kind==='trainer',nm=isT?c.T.n:c.n.name,lvl=isT?null:this.moodOf(c.n);
    const qs=isT?[['story','📖 قصة حياتك'],['work','📍 وين اشتغلت؟'],['yrs','🎖 كم خبرتك؟'],['why','❓ '+c.T.wq],['secret','💪 وش سر قوتك؟'],['report','📊 آخر إحصائية'],['ready','✅ الجيش جاهز؟'],['equip','💪 أجهزة التمارين'],['orders','📣 أوامر'],['troops','👥 كيف الجنود؟'],['host','☕ ضيافة']]
      :[['comfort','🙂 مرتاحين؟'],['need','🛋️ وش ناقصكم؟'],['wish','💭 وش تتمنى؟'],['equip','💪 فايدة الأجهزة؟'],['train','🏋️ وش تتدربون عليه؟'],['ready','✅ جاهزين؟'],['orders','📣 أوامر'],['host','☕ ضيافة'],['joke','😂 نكتة'],['trainer','👨‍🏫 وش رأيكم بالمدرب؟']];
    modal(`<h2>💬 ${isT?'👨‍🏫 ':''}${esc(nm)}</h2>
      <p class="sub">${isT?esc(c.T.role):`${MOODS[lvl]} ${MOOD_N[lvl]} · ${esc(TROOPS[c.n.t].n)}${c.n.act&&ACT[c.n.act]?' · '+ACT[c.n.act][1]:''}`}</p>
      <div id="chLog" class="chlog" role="log" aria-live="polite"></div>
      <div class="row">${qs.map(([k,t])=>`<button class="btn" data-act="chq" data-k="${k}">${esc(t)}</button>`).join('')}</div>
      <div class="row"><button class="btn" data-act="chclose">إغلاق</button></div>`);
    this.say('bot',isT?`${c.T.n}: حيّاك الله يا طويل العمر! اسألني عن أي شي.`:`${nm}: ${['تحت أمرك يا طويل العمر!','يا هلا بالقائد! 🫡','أبشر… وش تبي؟'][c.n.seed%3]}`);
  },
  say(who,txt){
    const l=$('chLog');if(!l||!txt)return;const p=document.createElement('p');p.className=who==='you'?'chyou':'chbot';p.textContent=txt;l.appendChild(p);l.scrollTop=l.scrollHeight;
  },
  ask(k,label){
    this.say('you','أنت: '+label);setTimeout(()=>this.say('bot',this.reply(k,label)),300);
  },
  norm(t){return String(t).replace(/[ً-ٟـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي').toLowerCase()},
  intent(raw){
    const t=this.norm(raw),isT=this.chat&&this.chat.kind==='trainer';
    if(/قهو|شاي|ضياف|اكل|شرب|عشا|غدا|فطور|اكرم|تمر/.test(t))return'host';
    if(/نكته|ضحك|فاضحك/.test(t))return'joke';
    if(/احصائ|سجل|حروب|نتائج|تقرير|اخر غاره/.test(t))return'report';
    if(/جاهز/.test(t))return'ready';
    if(/امر|اوامر|اصطف|اتبع/.test(t))return'orders';
    if(isT){
      if(/قصه|حياتك|سيره|حكايه/.test(t))return'story';
      if(/وين.*(اشتغل|شغل)|شغلك|اشتغلت|مكان/.test(t))return'work';
      if(/خبره|سنه|سنين|عمرك|كم/.test(t))return'yrs';
      if(/ليش|ليه|لماذا|ليش/.test(t))return'why';
      if(/سر|قوتك|ميزه|تسوي/.test(t))return'secret';
      if(/جنود|جيش|راحه|مرتاح|ناقص/.test(t))return'troops';
      return'any';
    }
    if(/مرتاح|راحه|شلونكم|كيفكم|كيفك|اخباركم|وضعكم/.test(t))return'comfort';
    if(/ناقص|نقص|تبون|تحتاج|تبي|طلب|محتاج/.test(t))return'need';
    if(/تدريب|تتدرب|تسوي|وش تسوون/.test(t))return'train';
    if(/مدرب|معلم/.test(t))return'trainer';
    if(/اسم|منو|مين/.test(t))return'name';
    if(/ليش|ليه|لماذا/.test(t))return'why';
    return'any';
  },
  reply(k,raw){
    const c=this.chat;if(!c)return'';
    return c.kind==='trainer'?this.replyTrainer(c.T,k):this.replyTroop(c.n,k);
  },
  replyTroop(n,k){
    const cf=this.comfort(),lvl=this.moodOf(n),T=TROOPS[n.t],pick=a=>a[(n.seed+((Math.random()*a.length)|0))%a.length];
    const wish=cf.miss.length?cf.miss[n.seed%cf.miss.length]:null;
    switch(k){
      case'comfort':return`${n.name}: `+pick([
        ['يا طويل العمر الوضع صعب! ننام على الأرض والصرصور صار قائد الفصيلة 😩','والله ما نبي نشتكي… بس نشتكي! الثكنة تحتاج لمسة ❗'],
        ['الحمد لله ماشي الحال، بس نحس إن الجو ناقصه شي.','نتحمّل يا طويل العمر، بس الله يعوّضنا بأثاث!'],
        ['عادي يا طويل العمر، لا حار ولا بارد، مثل قهوة الصباح بدون هيل.','تمام التمام، بس ما بعد وصلنا مستوى الفخامة.'],
        ['مرتاحين الحمد لله! الله يطوّل عمرك ويكثّر خيرك 🙂','والله الثكنة صارت بيت ثاني، بس لا تخلّي المدرب يسمع!'],
        ['في نعيم يا طويل العمر! ما نبدّل هالثكنة بقصر 😄','مرتاحين لدرجة إن المدرب نفسه صار ينام معنا!']][lvl]);
      case'need':
        if(n.wst==='need'&&WISH[n.wish])return`${n.name}: ${WISH[n.wish].t} ${WISH[n.wish].i} يا طويل العمر.`;
        if(!cf.miss.length)return`${n.name}: يا طويل العمر ما ناقصنا شي، الله يكثر خيرك! بس لو تضيف مزيد من الأثاث ما نقول لا 😉`;
        return`${n.name}: يا طويل العمر نقصنا ${cf.miss.slice(0,3).map(m=>m.txt).join('، و')}. ${wish?'وأنا شخصياً أحلم بـ'+wish.txt.split('(')[0]+'.':''}`;
      case'train':return`${n.name}: ${ACT[n.act]?'الحين '+ACT[n.act][1]+' '+ACT[n.act][0]+'،':''} وعندنا ${Object.keys(ACT).length} أنواع تدريب: ضرب، رفع أثقال، تصويب، مبارزة، دفاع، جري، تأمل وغيرها. ${n.q!==undefined&&n.q!==null?'وأنا ما زلت متدرب جديد، بعد شوي أتخرّج!':'وأنا '+T.n+' ومتخصص: '+(T.ab||'بكل شي')+'.'}`;
      case'host':return`${n.name}: لا والله يا طويل العمر! ما نذوق شي وأنت عندنا — أنت الضيف وإحنا نخدمك. تفضّل القهوة، وأنا أقطّع لك البرتقال 🍊☕ (وإذا زرتنا مرة ثانية، الدلة جاهزة!)`;
      case'joke':return`${n.name}: ${pick(JOKES)}`;
      case'ready':return`${n.name}: جاهزين يا طويل العمر! 🫡 قول وبس.`;
      case'report':return`${n.name}: ${this.report()}`;
      case'wish':{const w=WISH[n.wish];if(!w)return`${n.name}: ما أتمنى شي يا طويل العمر، الله يكثر خيرك!`;
        return n.wst==='need'?`${n.name}: ${w.t} ${w.i} يا طويل العمر… وأول ما تشتريه بتشوفني أستخدمه!`:`${n.name}: ${w.t} ${w.i}، وبحمد الله موجود ${n.joy>0?'وفرحان فيه 😄':'وبروح له الحين'}.`}
      case'equip':return`${n.name}: ${EQP.summary()} ${EQP.grpOf(n.t)==='all'?'':'وأنا من «'+EQ_GRP[EQP.grpOf(n.t)]+'»، فأستفيد من أجهزتهم أكثر.'}`;
      case'orders':this.ordersModal();return'';
      case'trainer':{const t=this.cur();return t?`${n.name}: المدرب ${t.n}؟ ${['رجّال فنّان! بس صوته يوصل لبيتنا.','نحبه يا طويل العمر… بس لا تقول له.','عنده خبرة '+t.yrs+' سنة، وكلها قصص!'][n.seed%3]}`:`${n.name}: ما عندنا مدرب يا طويل العمر! نتدرب على كيفنا… والنتيجة؟ ما نعرف.`}
      case'name':return`${n.name}: اسمي ${n.name} وأنا ${T.n} في جيشك، تحت أمرك يا طويل العمر! 🫡`;
      case'why':return`${n.name}: ${pick(WHY_EXC)}`;
      default:return`${n.name}: ${pick(['سمعاً وطاعة يا طويل العمر! بس وش قلت؟','أبشر بعزّك! … ممكن تعيد؟','الله يطوّل عمرك! جرّب تسألني: مرتاحين؟ أو وش ناقصنا؟','أنا جندي يا طويل العمر، مو شاعر… بس نحاول 😅'])}`;
    }
  },
  replyTrainer(T,k){
    const s=this.st(),mark=key=>{const a=s.ask[T.id]=s.ask[T.id]||[];if(!a.includes(key)&&['story','work','yrs','why','secret'].includes(key)){a.push(key);if(a.length>=5&&!s.done.includes(T.id)){s.done.push(T.id);S.gold+=250+Math.min(3000,Math.round((T.gold||T.gems*20)*.003));addXp(10);toast(`🏅 عرفت كل شي عن ${T.n}! مكافأة ذهب وخبرة`);topBar()}save()}};
    switch(k){
      case'story':mark('story');return`${T.n}: ${T.story}`;
      case'work':mark('work');return`${T.n}: اشتغلت في «${T.work}». ${['وكانت أيام!','والمكان لسه يتذكرني (وأتمنى لا).','ما تتخيل كم قصة عندي من هناك.'][T.yrs%3]}`;
      case'yrs':mark('yrs');return`${T.n}: عندي ${T.yrs} سنة خبرة في التدريب، ${T.yrs>30?'يعني صرت أنا والتدريب نفس العمر تقريباً!':T.yrs>10?'وكلها قصص ونجاحات (وبعض الأخطاء الجميلة).':'وكل يوم أتعلم أكثر.'}`;
      case'why':mark('why');return`${T.n}: ${T.wa}`;
      case'secret':mark('secret');return`${T.n}: سري؟ ${this.effects(T)}. يعني الجنود يتدربون أسرع ×${T.sp}، ويقوون ${T.pw}%، وتوفّر ${T.dc}% من الحديد. والباقي… موهبة يا طويل العمر 😎`;
      case'troops':{const cf=this.comfort();return`${T.n}: الجنود ${MOODS[cf.lvl]} ${MOOD_N[cf.lvl]}. ${cf.miss.length?'ينقصهم: '+cf.miss.slice(0,2).map(m=>m.txt).join('، و')+'.':'ما ناقصهم شي، الله يكثر خيرك.'} اسألهم بنفسك، هم أصدق مني!`}
      case'host':{
        const now=Date.now();
        if(now-s.host>6e5){s.host=now;addXp(3);save();Sfx.tone(440,.2,'triangle',.08,330);return`${T.n}: تفضّل يا طويل العمر! هذي القهوة الأصيلة، وأنا أقطّع لك البرتقال بيدي… ولا تحاول تعطيني! أنت الضيف، وأنا ما أذوق شي قبلك. ☕🍊 (+3 خبرة)`}
        return`${T.n}: حيّاك الله! لسه ما بردت القهوة اللي جبتها لك قبل شوي… كمّل، وأنا واقف أخدمك.`;
      }
      case'joke':return`${T.n}: ${JOKES[T.yrs%JOKES.length]}`;
      case'ready':return`${T.n}: أمرك يا طويل العمر، الجيش جاهز! 🫡`;
      case'report':return`${T.n}: ${this.report()}`;
      case'equip':return`${T.n}: ${EQP.summary()} كل جهاز يقوّي فئة من الجنود في الحرب، والجنود يتدربون عليها قدامك.`;
      case'orders':this.ordersModal();return'';
      default:return`${T.n}: ${['أبشر يا طويل العمر! جرّب تسألني عن قصتي أو ليش سويت كذا.','والله يا طويل العمر عندي قصص تكفي ثلاث ليالي. وش تبي أبدأ؟','سؤال حلو! بس الجواب عندي بدايته… وين وصلنا؟'][T.yrs%3]}`;
    }
  }
};
const TRACT={
  trtab:d=>{TR.tab=d.k==='gems'?'gems':'gold';render()},
  trbuy:d=>TR.buy(d.id),trset:d=>TR.setAct(d.id),trask:d=>TR.chatTrainer(d.id),
  trcancel:d=>TR.cancel(+d.i),trrush:()=>TR.rush(),trdismiss:d=>TR.dismiss(d.t),
  trmore:()=>{moreTab='trainers';showMain('more')},
  trbarr:()=>{const b=S.items.find(i=>i.t==='barracks'&&i.lv>=1);if(!b){toast('ابنِ ثكنة أولاً');return}tab='city';showMain('city');setTimeout(()=>enterRoom(b.id),50)},
  trnpc:d=>{const r=room;if(r&&r.npcs&&r.npcs[+d.i]){closeModal();TR.chatWith(r.npcs[+d.i])}},
  rtroops:()=>TR.listModal(),rorders:()=>TR.ordersModal(),vorders:()=>TR.vOrders(),
  chq:d=>{const b=document.querySelector(`#modalBox [data-k="${d.k}"]`);TR.ask(d.k,b?b.textContent.replace(/^[^\s]+\s/,''):d.k)},
  chclose:closeModal
};
setInterval(()=>{try{TR.tick()}catch(e){}},1000);
