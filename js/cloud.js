'use strict';
/* قنطرة · الحفظ السحابي والمحفظة عبر Supabase (REST مباشرة بلا مكتبة).
   معطّل حتى تملأ URL و ANON. مفتاح anon عام بطبيعته؛ الأمان من RLS والدوال في supabase/schema.sql. */
/* روابط منتجات Gumroad: ضع رابط كل حزمة (https://اسمك.gumroad.com/l/xxxx). الفارغ يعني الرجوع لـ create-checkout (Moyasar) */
const GUMROAD_URLS={
  g1:'https://dyfall6.gumroad.com/l/gryyly',       // حقيبة ذهب · 4 ر.س
  g2:'https://dyfall6.gumroad.com/l/rcviqt',       // خزنة ذهب · 15 ر.س
  gem1:'https://dyfall6.gumroad.com/l/opkjaj',     // 50 جوهرة · 10 ر.س
  gem2:'https://dyfall6.gumroad.com/l/rtedbw',     // 300 جوهرة · 50 ر.س
  sh8:'https://dyfall6.gumroad.com/l/rlymj',       // درع 8 ساعات · 8 ر.س
  starter:'https://dyfall6.gumroad.com/l/jxzxt'    // حزمة البداية · 20 ر.س
};
/* رسالة خطأ مفهومة للاعب/للمطوّر بدل «تعذر الاتصال» العامة */
function cloudErr(e){
  const m=String(e&&e.message||e);
  if(/anonymous/i.test(m))return'فعّل Anonymous sign-ins في Supabase';
  if(/rate/i.test(m))return'محاولات كثيرة، انتظر ساعة';
  if(/404|PGRST202|function/i.test(m))return'قاعدة البيانات غير مجهزة: شغّل schema.sql';
  if(/401|403|apikey|JWT/i.test(m))return'مفتاح Supabase غير مقبول';
  if(/Failed to fetch|NetworkError|Load failed/i.test(m))return'لا يوجد اتصال بالإنترنت أو الخادم';
  return'خطأ من الخادم: '+m.slice(0,60);
}
const CLOUD={
  URL:'https://sworzhhwjfoouqvnvxad.supabase.co',
  ANON:'sb_publishable_hV_YJnOxpm9uyPUMqZsXfw_Zg3HSPUQ',  // مفتاح عام (publishable) فقط. لا تضع secret/service_role هنا أبداً
  tok:null,uid:null,W:{gems:0},ready:false,
  on(){return !!(this.URL&&this.ANON)},
  async _f(path,opt={}){
    const r=await fetch(this.URL+path,{...opt,headers:{apikey:this.ANON,'Content-Type':'application/json',...(this.tok?{Authorization:'Bearer '+this.tok}:{}),...(opt.headers||{})}});
    if(!r.ok){let m='';try{m=(await r.json()).message||''}catch(e){}throw new Error(`${path} ${r.status} ${m}`)}
    return r.status===204?null:r.json();
  },
  _keep(j){this.tok=j.access_token;this.uid=j.user.id;try{localStorage.setItem('bsr_cloud_sess',JSON.stringify({tok:j.access_token,uid:j.user.id,refresh:j.refresh_token,exp:j.expires_at||(Date.now()/1000+3000)}))}catch(e){}},
  /* دخول مجهول: كل جهاز يحصل على uid حقيقي تُربط به الصفوف عبر RLS */
  async login(){
    if(!this.on())return false;
    if(this.tok&&this._exp>Date.now()/1000+60)return true;
    let saved=null;try{saved=JSON.parse(localStorage.getItem('bsr_cloud_sess')||'null')}catch(e){}
    if(saved&&saved.exp>Date.now()/1000+60){this.tok=saved.tok;this.uid=saved.uid;this._exp=saved.exp;return true}
    if(saved&&saved.refresh){try{const j=await this._f('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:saved.refresh})});this._keep(j);this._exp=j.expires_at;return true}catch(e){}}
    const j=await this._f('/auth/v1/signup',{method:'POST',body:JSON.stringify({data:{}})});  // يتطلب Anonymous sign-ins
    this._keep(j);this._exp=j.expires_at||(Date.now()/1000+3000);return true;
  },
  async _hash(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')},
  /* حفظ التقدم (الذهب والتقدم المحليان). الجواهر المدفوعة لا تُحفظ هنا: مكانها wallets */
  async saveProgress(){
    if(!this.on()||!S||!/^ID-\d{4}-[A-Z]{3}-[0-9A-F]{12}$/.test(S.id))return;
    await this.login();
    await this._f('/rest/v1/profiles?on_conflict=user_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},
      body:JSON.stringify({user_id:this.uid,id_hash:await this._hash(S.id),public_id:pubId(S.id),name:S.name,score:S.score,data:S,updated_at:new Date().toISOString()})});
  },
  /* استرجاع الهوية على جهاز جديد بكتابة الكود (يُنقل الملف والمحفظة لهذا الجهاز) */
  async restore(id){await this.login();const d=await this._f('/rest/v1/rpc/restore_profile',{method:'POST',body:JSON.stringify({p_id:id})});return d?sanitizeSave(d):null},
  async wallet(){await this.login();const r=await this._f(`/rest/v1/wallets?user_id=eq.${this.uid}&select=gems`);return r[0]||{gems:0}},
  async refreshWallet(){if(!this.on())return;try{this.W=await this.wallet()}catch(e){console.warn('wallet',e.message)}if(typeof tab!=='undefined'&&tab==='shop'&&!$('modal').classList.contains('on'))render()},
  async spendGems(n,item){await this.login();return this._f('/rest/v1/rpc/spend_gems',{method:'POST',body:JSON.stringify({p_amount:n,p_item:item})})},
  /* تسلُّم ذهب/حديد/درع الحزم المدفوعة (مرة واحدة لكل شراء) */
  async claim(){
    if(!this.on()||!S)return false;await this.login();
    const r=await this._f('/rest/v1/rpc/claim_purchases',{method:'POST',body:'{}'});
    if(r&&(r.gold||r.iron||r.shield_h)){applyReward({gold:r.gold,iron:r.iron,shield:r.shield_h});save();topBar();Sfx.play('gem');toast('🎁 وصلتك مشترياتك');return true}
    return false;
  },
  /* وقت الخادم: يُضبط CLOCK_OFF فتصبح NOW() بوقت الخادم، ويُصحَّح lastSeen إن كان مضخّماً بتقديم الساعة */
  async syncClock(){
    if(!this.on())return;const t0=Date.now();
    const j=await this._f('/rest/v1/rpc/server_time',{method:'POST',body:'{}'});const t1=Date.now(),srv=Date.parse(j);
    if(!isFinite(srv))return;CLOCK_OFF=srv-(t0+t1)/2;
    if(S&&S.lastSeen>srv+3e5){S.lastSeen=srv;save()}
  },
  async orderStatus(id){await this.login();const r=await this._f(`/rest/v1/orders?id=eq.${encodeURIComponent(id)}&select=status`);return r[0]?r[0].status:null},
  /* الشراء: رابط Gumroad إن وُجد (يُفتح مباشرة من ضغطة المستخدم كي لا يحجبه Safari)، وإلا create-checkout */
  buy(pack){
    const base=GUMROAD_URLS[pack];
    if(base&&/^https:\/\//.test(base)&&S){
      const u=new URL(base);u.searchParams.set('player_id',S.id);u.searchParams.set('pack',pack);
      const w=window.open(u.toString(),'_blank','noopener');if(!w)location.href=u.toString();
      this.watchReturn();return Promise.resolve();
    }
    return this.checkout(pack);
  },
  /* عند رجوع اللاعب لتبويب اللعبة بعد الدفع: نستلم المشتريات ونحدّث المحفظة (محاولات قصيرة لأن الـ webhook قد يتأخر) */
  watchReturn(){
    if(this._w)return;this._w=true;
    const run=async()=>{for(let i=0;i<6;i++){try{if(await this.claim()){await this.refreshWallet();break}await this.refreshWallet()}catch(e){}await new Promise(r=>setTimeout(r,4000))}};
    const h=()=>{if(!document.hidden)run()};document.addEventListener('visibilitychange',h);setTimeout(()=>{document.removeEventListener('visibilitychange',h);this._w=false},30*60*1000);
  },
  /* السعر لا يرسله العميل: نرسل معرّف الحزمة فقط */
  async checkout(pack){
    await this.login();const j=await this._f('/functions/v1/create-checkout',{method:'POST',body:JSON.stringify({pack})});
    if(j&&/^https:\/\//.test(j.url))location.href=j.url;else throw new Error('no url');
  },
  async init(){
    if(!this.on()||!S||this.ready)return;this.ready=true;
    try{
      await this.login();await this.syncClock();await this.claim();await this.refreshWallet();
      setInterval(()=>this.syncClock().catch(()=>{}),6e5);
      const q=new URLSearchParams(location.search),order=q.get('order');
      if(q.get('paid')&&!order){history.replaceState(null,'',location.pathname);toast('⏳ نتأكد من الدفع…');for(let i=0;i<8;i++){if(await this.claim().catch(()=>false))break;await new Promise(r=>setTimeout(r,3000))}await this.refreshWallet()}
      if(q.get('paid')&&/^[0-9a-f-]{36}$/.test(order||'')){
        history.replaceState(null,'',location.pathname);toast('⏳ نتأكد من الدفع…');
        let st=null;for(let i=0;i<10&&st!=='paid';i++){await new Promise(r=>setTimeout(r,3000));st=await this.orderStatus(order).catch(()=>null)}
        await this.claim();await this.refreshWallet();
        modal(st==='paid'?'<div style="font-size:3rem">✅</div><h2>تم الدفع بنجاح</h2><div style="width:100%">أُضيفت مشترياتك إلى حسابك. شكراً لدعمك!</div>':'<div style="font-size:3rem">⏳</div><h2>لم يصلنا تأكيد الدفع بعد</h2><div style="width:100%">إن كان المبلغ قد خُصم فستُضاف مشترياتك تلقائياً خلال دقائق. افتح اللعبة مجدداً أو تواصل معنا ومعك رقم الطلب:<br><span class="ltr">'+esc(order)+'</span></div>',[['حسناً','',closeModal],['تواصل','blue',()=>showLegal('contact')]]);
      }
      await this.saveProgress();setInterval(()=>{if(S&&!document.hidden)this.saveProgress().catch(()=>{})},60000);
      if(typeof FR!=='undefined')FR.start();
    }catch(e){console.warn('cloud',e.message)}
  }
};
/* صرف جواهر: المجانية (من اللعب) أولاً، ثم المدفوعة عبر الخادم فقط */
function payWithGems(cost,item,grant){
  if(!cost||S.gems>=cost){S.gems-=cost||0;grant();return true}
  if(CLOUD.on()&&CLOUD.W.gems>=cost){
    CLOUD.spendGems(cost,item).then(left=>{CLOUD.W.gems=left;grant();save();topBar();render()}).catch(()=>{toast('تعذر الخصم من المحفظة');Sfx.play('error')});
    return true;
  }
  toast('الجواهر لا تكفي');Sfx.play('error');return false;
}
addEventListener('load',()=>setTimeout(()=>CLOUD.init(),800));
