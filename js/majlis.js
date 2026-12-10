'use strict';
/* المجلس أونلاين: ضيافة حقيقية بين لاعبين.
   المضيف: يقطّع ويصبّ لضيفه ولا يأكل قبله. الضيف: يطلب ويأكل ويشرب بعد أن يقدَّم له. المكافأة متساوية للاثنين. */
const MAJ={
  send(m){Net.send(m)},
  role(){return meal&&meal.online?meal.online.role:null},
  start(slot,role){
    closeModal();
    const p=Net.info||{},pal={name:p.name||'صديق',look:cleanLook(p.look),lv:clamp(Math.floor(num(p.lv,1,99,1)),1,99),seed:7,bond:0,id:'net'};
    startMeal(pal,'visit',{role,started:false,remote:0});
    MAJ.rules();MAJ.menu();
  },
  rules(){
    const g=this.role()==='guest';
    mealBanner(g?'أنت الضيف 🙋: اطلب ما تشتهي، وكُل واشرب بعد ما يقدّم لك المضيف.':'أنت المضيف 🏠: قطّع وصبّ لضيفك، ولا تأكل قبله!',5);
    toast(g?'🙋 أنت الضيف — المضيف يخدمك':'🏠 أنت المضيف — اخدم ضيفك أولاً');
  },
  /* أزرار الضيف / زر تبديل الدور */
  menu(){
    const m=meal;if(!m)return;
    if(this.role()==='guest'){
      m.phase='gidle';m.item=null;
      mealBtns([...MENU.map(it=>[`🙏 ${it.ic} ${it.n}`,'blue',()=>{MAJ.send({t:'m_req',item:it.id});mealBanner('طلبت '+it.n+' من المضيف',1.6)}]),...(m.online.started?[]:[['🔄 بدّل الدور','',()=>MAJ.swapAsk()]]),['✔ انتهاء الزيارة','red',mealEnd]]);
    }else{
      mealMenu();
      if(!m.online.started){const b=document.createElement('button');b.className='btn';b.textContent='🔄 بدّل الدور';b.onclick=()=>MAJ.swapAsk();$('mActions').appendChild(b)}
    }
  },
  swapAsk(){mealBanner('أُرسل طلب تبديل الدور…',1.6);this.send({t:'m_swap'})},
  /* المضيف: يقدّم الصنف للضيف */
  serve(){
    const m=meal;m.online.started=true;m.phase='gWait';
    mealBtns([['⏳ ينتظر الضيف…','',()=>{}]]);
    this.send({t:'m_serve',item:m.item.id,good:m.good!==false});
  },
  /* رسائل الطرف الآخر */
  recv(msg){
    const m=meal;if(!m||!m.online)return;const g=this.role()==='guest',item=MENU.find(i=>i.id===msg.item);
    switch(msg.t){
      case'm_swap':
        if(m.online.started)return;
        modal('<h2>🔄 طلب تبديل الدور</h2><p>صديقك يريد أن يتبادل معك الدور بين الضيف والمضيف.</p>',[['موافق','green',()=>{closeModal();MAJ.send({t:'m_swapok'});MAJ.flip()}],['لا','',closeModal]]);break;
      case'm_swapok':if(!m.online.started)this.flip();break;
      case'm_req':if(!g&&item){mealBanner(`🙏 ضيفك يطلب ${item.ic} ${item.n}`,3);Sfx.play('coin')}break;
      case'm_serve':
        if(!g||!item)return;m.online.started=true;m.item=item;m.good=msg.good!==false;
        m.g={fill:1,eaten:0,marks:0,cuts:[],guides:0,spill:0};m.m={fill:1,eaten:0};m.phase='plate';
        mealBanner(`قدّم لك المضيف ${item.n} — تفضّل!`,2.2);Sfx.play('coin');
        mealBtns([[item.kind==='pour'?'🥤 اشرب':'🍴 كُل','green',()=>{MAJ.send({t:'m_eat'});m.phase='gEat';m.t=0;m.g.marks=0;mealBanner(item.kind==='pour'?'تشرب…':'تأكل…',2);mealBtns([['😋 …','',()=>{}]])}]]);break;
      case'm_ate':break;
      case'm_eat':
        if(g)return;m.online.go=1;guestEatStart();m.online.go=0;break;
      case'm_hdone':
        if(!g)return;m.m.eaten=1;mealGold(1,'+1 🪙 بالعافية على المضيف');Sfx.play('coin');mealBanner('أكل المضيف بعدك 😋 — اطلب شيئاً آخر',2.4);m.phase='gidle';this.menu();break;
      case'm_end':m.online.remote=1;mealEnd();toast('أنهى صديقك الضيافة');break;
    }
  },
  flip(){
    const m=meal;m.online.role=m.online.role==='guest'?'host':'guest';m.item=null;this.rules();this.menu();
  }
};
