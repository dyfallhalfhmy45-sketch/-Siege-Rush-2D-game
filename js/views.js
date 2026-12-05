'use strict';
/* الواجهات: العب، الجيش والبطل، تخصيص الشخصية، المتجر (أقسام منفصلة)، المزيد (مهام، صناديق، تصنيف، هوية) */
let shopTab = 'gold', moreTab = 'missions', boardLocal = false;

function topBar() {
  if (!S) return;
  $('top').innerHTML = `<span class="chip">${flag(S.cc)} ${esc(S.name)} · م${plvl()}</span><span class="chip">🪙 ${fmt(S.gold)}</span><span class="chip">⛏️ ${fmt(S.iron)}</span><span class="chip">💎 ${S.gems}</span><span class="chip">🏆 ${S.score}</span>
  ${S.exported ? '' : '<button class="chip warn" data-tab="more" data-more="id">⚠️ احفظ هويتك</button>'}<button class="chip" data-act="mute" aria-label="الصوت">${S.mute ? '🔇' : '🔊'}</button>`;
  const unread = S.log.filter(e => !e.revenged).length;
  const ld = $('logDot');
  if (ld) ld.textContent = unread ? `(${unread})` : '';
  if (typeof renderTut === 'function') renderTut();
}

const sprCanvas = (spr, k = 3) => {
  const c = document.createElement('canvas');
  c.width = spr.width * k;
  c.height = spr.height * k;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  x.drawImage(spr, 0, 0, c.width, c.height);
  return c.toDataURL();
};

const imgOf = (spr, k) => `<img src="${sprCanvas(spr, k)}" alt="" style="image-rendering:pixelated">`;
const sec = (t, body, cls = '') => `<div class="panel wide ${cls}"><h2>${t}</h2>${body}</div>`;

/* =============== العب =============== */
function viewPlay() {
  const card = (t, d, btns) => `<div class="panel card"><h2>${t}</h2><p class="sub">${d}</p>${btns}</div>`;
  const diff = act => `<div class="row"><button class="btn green" data-act="${act}" data-d="easy">سهل</button><button class="btn gold" data-act="${act}" data-d="normal">متوسط</button><button class="btn red" data-act="${act}" data-d="hard">صعب</button></div>`;
  const yard = bcount('yard') > 0 && blv('yard') > 0;
  return `<div class="grid">
  ${card('⚔️ غارة على قرية', 'قرى غريبة: متاهات، جزر، حصون وفخاخ مخفية. استكشف ثم اهجم وحدك أو بجيشك أو بقيادة أحد جنودك.', `<button class="btn red big" data-act="raid">ابحث عن قرية</button><small class="sub">الغارة تلغي درعك</small>`)}
  ${card('🎓 ساحة التدريب', 'جرّب كل الجنود والأسلحة والفخاخ بلا خسائر.', yard ? `<button class="btn blue big" data-act="practice">ادخل الساحة</button>` : `<small class="sub">🔒 ابنِ «ساحة التدريب» في قريتك (قصر 2)</small>`)}
  ${card('🧟 ساحة البقاء', 'موجات من الأعداء. استخدم سلاح بطلك الحالي وصمد أطول وقت.', `<button class="btn red big" data-act="survive">ابدأ</button>`)}
  ${card('🎯 تحدي الرماية', '60 ثانية: أصب الأهداف وتجنب المدنيين.', `<button class="btn gold big" data-act="range">ابدأ</button>`)}
  ${card('🕳️ ممر الأفخاخ', 'متاهة أرضها مفخخة. تذكّر أين انفجرت الفخاخ واستخدم الرادار 3 مرات.', `<button class="btn blue big" data-act="corridor">ادخل الممر</button>`)}
  ${card('👹 مواجهة الزعيم', '5 زعماء بأنماط هجوم مختلفة وكل جولة زعيم جديد.', `<button class="btn red big" data-act="boss">قاتل</button>`)}
  ${card('🕵️ المطاردة', 'اجمع العملات واهرب من الحراس. كل جولة خريطة جديدة.', `<button class="btn gold big" data-act="heist">تسلّل</button>`)}
  ${card('🧩 غرفة الألغاز', '5 أبواب بألغاز غريبة: أحاجٍ، ذاكرة، أضواء، موازين.', `<button class="btn blue big" data-act="puzzle">ادخل</button>`)}
  ${card('🏁 سباق الجسور', 'ارسم الجسور واستأجر العمال واقصف الخصم', diff('solo'))}
  ${card('🛡️ حصار البوابة', 'صد خمس موجات من المهاجمين', `<button class="btn red big" data-act="siege">دافع</button>`)}
  ${card('💥 مبارزة المدافع', 'اسحب وأفلت. أرض تتفجر ورياح', diff('duel'))}
  ${card('🚪 اقتحام القلعة', 'منظور أول: اجمع 3 صناديق واهرب', `<button class="btn blue big" data-act="breach">اقتحم</button>`)}
  </div>
  <div class="panel wide card"><h2>👥 أونلاين برقم الغرفة</h2><p class="sub">لا خادم مركزي: تلعب مع صديق برقم الغرفة. لا لاعبين حقيقيين عشوائيين بعد، والمباراة السريعة تقابلك بخصم آلي إن لم تجد أحداً.</p>
    <select id="roomMode"><option value="versus">سباق تنافسي</option><option value="coop">سباق تعاوني</option><option value="duel">مبارزة مدافع</option><option value="raid">صديقي يغير على قريتي</option></select>
    <div class="row"><button class="btn blue" data-act="host">أنشئ غرفة</button><button class="btn red" data-act="quick">مباراة سريعة</button></div>
    <input id="roomCode" type="text" maxlength="5" placeholder="رقم الغرفة" inputmode="numeric" class="ltr" style="text-align:center;max-width:220px">
    <button class="btn gold" data-act="join">انضم للغرفة</button></div>
  <div class="panel wide"><h2>التحكم</h2><p>الحركة: WASD أو الأسهم أو الأزرار. ضربة: مسافة أو J. ضربة خاصة: K. تبديل السلاح: Q. المنظور (الحصار والاقتحام): V. في الغارة: اختر بطاقة جندي ثم المس حافة الخريطة لنشره.</p></div>`;
}

/* =============== الجيش والبطل =============== */
function viewArmy() {
  const labHtml = labBanner();
  const bl = Math.max(1, blv('barracks')), used = armyUsed(), cap = capacity(), hc = heroUp(S.heroLv), hcap = S.heroLv >= Math.min(MAXLV, capOf(hallLv()));
  const hero = `<div class="row" style="align-items:center">${imgOf(heroSprites(S.look, S.heroLv)[0], 4)}<div style="text-align:right"><b>${esc(S.name)}</b> — مستوى ${S.heroLv} (${TIER_NAME[tierOf(S.heroLv)]})<br>❤️ ${Math.round(HERO.hp * pw(S.heroLv))} · ضرر ×${pw(S.heroLv).toFixed(2)}<br>السلاح: ${WP[S.wp].ic} ${WP[S.wp].n}</div></div>
  <div class="row"><button class="btn green" data-act="heroup" ${hcap ? 'disabled' : ''}>${hcap ? 'ارفع القصر' : 'طوّر ' + costHtml(hc)}</button><button class="btn blue" data-act="look">👕 المظهر</button></div>
  <div class="row">${S.weapons.map(w => `<button class="btn ${S.wp === w ? 'sel' : ''}" data-act="setwp" data-w="${w}">${WP[w].ic} ${WP[w].n}</button>`).join('')}</div>
  <small class="sub">ضربة أساسية: ${esc(WP[S.wp].p.k === 'melee' ? 'قريبة' : WP[S.wp].p.k === 'shot' ? 'رمي' : 'قذف')} · خاصة: ${WP[S.wp].a ? WP[S.wp].a.n : '—'}</small>`;
  const troops = TROOP_ORDER.map(t => {
    const T = TROOPS[t], lv = S.troopLv[t], open = T.un <= bl, n = S.army[t] || 0, tc = troopCost(t, lv), uc = troopUp(t, lv), capd = lv >= Math.min(troopMax(t), bl);
    return `<div class="panel card tcard ${open ? '' : 'locked'}">${imgOf(troopSprites(t, lv)[0], 3)}<b>${T.n}</b><small>${WP[T.wp].ic} م${lv}/${troopMax(t)} · ❤️${Math.round(T.hp * pw(lv))} · سكن ${T.hous}</small><small>${T.el ? EL_NAME[T.el] + ' · ' : ''}${T.ab || ''}</small>
    ${open ? `<div>العدد: <b>${n}</b></div><div class="row"><button class="btn green" data-act="train" data-t="${t}" data-n="1">+1 ${costHtml(tc)}</button><button class="btn" data-act="train" data-t="${t}" data-n="5">+5</button></div>
    <button class="btn gold" data-act="tup" data-t="${t}" ${capd ? 'disabled' : ''}>${capd ? (lv >= troopMax(t) ? 'أقصى مستوى' : 'ارفع الثكنة') : 'طوّر ' + costHtml(uc)}</button>` : `<small>🔒 ثكنة مستوى ${T.un}</small>`}</div>`;
  }).join('');
  return `<h2>🪖 الجيش</h2>
  ${labHtml}
  ${sec('البطل', hero)}
  <div class="panel wide"><h2>المعسكرات</h2><div class="bar big"><i style="width:${cap ? Math.min(100, used / cap * 100) : 0}%"></i><span class="ltr">${used} / ${cap}</span></div>${cap ? '' : '<p class="sub">ابنِ معسكراً لتتسع للجنود</p>'}<small class="sub">ثكنتك مستوى ${bl}: تحدد أقصى مستوى للجنود وأنواعهم</small></div>
  <div class="grid">${troops}</div>`;
}

function trainTroop(t, n) {
  const T = TROOPS[t];
  let done = 0;
  for (let i = 0; i < n; i++) {
    if (armyUsed() + T.hous > capacity()) {
      if (!done) toast('المعسكرات ممتلئة');
      break;
    }
    if (!spend(troopCost(t, S.troopLv[t]), done > 0)) break;
    S.army[t] = (S.army[t] || 0) + 1;
    done++;
  }
  if (done) {
    Sfx.play('build');
    track('train', done);
    save();
    if (typeof tutAdvance === 'function') tutAdvance('train');
    showMain('army');
  }
}

/* المختبر: ترقية واحدة في وقت واحد، تُحفظ بوقت الانتهاء وتكمل حتى لو أغلقت الصفحة */
function startLab(k, id) {
  if (S.lab) {
    toast('المختبر مشغول بترقية أخرى');
    Sfx.play('error');
    return false;
  }
  const lv = k === 'h' ? S.heroLv : S.troopLv[id], tot = labTime(lv, k === 'h');
  S.lab = { k, id, end: NOW() + tot * 1000, total: tot * 1000, to: lv + 1 };
  save();
  Sfx.play('build');
  toast('بدأ التطوير: ' + fmtT(tot));
  showMain('army');
  return true;
}

function finishLab() {
  const L = S && S.lab;
  if (!L || NOW() < L.end) return false;
  if (L.k === 'h') S.heroLv = Math.max(S.heroLv, L.to);
  else S.troopLv[L.id] = Math.max(S.troopLv[L.id] || 1, L.to);
  addXp(6 + L.to);
  S.lab = null;
  save();
  Sfx.play('levelup');
  toast('✅ اكتمل التطوير');
  burst('⭐', 10);
  if (tab === 'army') showMain('army');
  return true;
}

function rushLab() {
  const L = S.lab;
  if (!L) return;
  const g = rushGems((L.end - NOW()) / 1000);
  payWithGems(g, 'rushlab', () => {
    if (S.lab) {
      S.lab.end = 0;
      finishLab();
    }
  });
}

const labBanner = () => {
  const L = S.lab;
  if (!L) return '';
  const rem = (L.end - NOW()) / 1000, nm = L.k === 'h' ? 'القائد' : TROOPS[L.id].n;
  return `<div class="panel wide" id="labBox"><b>🔬 يُطوَّر الآن: ${esc(nm)} ← م${L.to}</b><div class="sub" id="labRem">⏳ ${fmtT(rem)}</div><div class="bar"><i id="labBar" style="width:${Math.min(100, 100 - rem * 1000 / L.total * 100)}%"></i></div><button class="btn blue" data-act="rushlab">⚡ تسريع 💎${rushGems(rem)}</button></div>`;
};

function upTroop(t) {
  const lv = S.troopLv[t];
  if (lv >= troopMax(t)) { toast('وصل أقصى مستوى لهذا الجندي'); return; }
  if (lv >= Math.max(1, blv('barracks'))) { toast('ارفع مستوى الثكنة'); return; }
  if (S.lab) { toast('المختبر مشغول بترقية أخرى'); Sfx.play('error'); return; }
  if (!spend(troopUp(t, lv))) return;
  startLab('t', t);
}

function upHero() {
  if (S.heroLv >= Math.min(MAXLV, capOf(hallLv()))) { toast('ارفع مستوى القصر'); return; }
  if (S.lab) { toast('المختبر مشغول بترقية أخرى'); Sfx.play('error'); return; }
  if (!spend(heroUp(S.heroLv))) return;
  startLab('h', 'hero');
}

/* =============== تخصيص الشخصية =============== */
const COL_PICK = {
  skin: ['skin', 'لون البشرة', SKIN_C],
  hairC: ['hairC', 'لون الشعر', HAIR_C],
  topC: ['topC', 'لون الملبس', TOP_C],
  shoes: ['shoes', 'لون الحذاء', SHOE_C]
};

function viewLook() {
  const L = S.look, cats = Object.keys(COSM);
  const sw = k => {
    const [key, t, cols] = COL_PICK[k];
    return `<div class="swatches"><small>${t}</small>${cols.map((c, i) => `<button class="sw ${L[key] === i ? 'sel' : ''}" style="background:${c}" data-act="lookc" data-k="${key}" data-i="${i}" aria-label="${t} ${i + 1}"></button>`).join('')}</div>`;
  };
  const catBox = c => `<div class="panel wide"><h2>${COSM_CAT[c]}</h2><div class="row">${COSM[c].map(([id, n, g, gm]) => {
    const own = owns(c, id);
    return `<button class="btn item ${L[c] === id ? 'sel' : ''}" data-act="lookitem" data-c="${c}" data-id="${id}">${n}<small>${own ? (L[c] === id ? '✔' : '') : (g ? '🪙' + fmt(g) : '') + (gm ? ' 💎' + gm : '')}</small></button>`;
  }).join('')}</div>${c === 'hair' ? sw('hairC') : c === 'top' ? sw('topC') : ''}${c === 'bottom' ? sw('shoes') : ''}</div>`;
  return `<h2>👕 مظهر الشخصية</h2><div class="panel card">${imgOf(heroSprites(L, S.heroLv)[0], 6)}
  <div class="row"><button class="btn ${L.g === 'm' ? 'sel' : ''}" data-act="lookg" data-g="m">👦 ولد</button><button class="btn ${L.g === 'f' ? 'sel' : ''}" data-act="lookg" data-g="f">👧 بنت</button></div>${sw('skin')}</div>
  ${cats.map(catBox).join('')}<button class="btn big green" data-tab="army">✔ تم</button>`;
}

function wearItem(c, id) {
  const r = cosmRow(c, id);
  if (!r) return;
  const equip = () => { S.look[c] = id; save(); showMain('look'); };
  if (owns(c, id)) { equip(); return; }
  const cost = { gold: r[2], gems: r[3] || 0 };
  modal(`<h2>شراء ${r[1]}؟</h2><p>${costHtml(cost)}</p>`, [
    ['اشترِ', 'green', () => {
      if (spend(cost)) {
        (S.own[c] = S.own[c] || []).push(id);
        Sfx.play('coin');
        closeModal();
        equip();
      }
    }],
    ['إلغاء', '', closeModal]
  ]);
}

/* =============== المتجر =============== */
const GUMROAD_URLS = {
  g1: 'https://dyfall6.gumroad.com/l/gryyly',     // حقيبة ذهب · 4 ريال
  g2: 'https://dyfall6.gumroad.com/l/rcviqt',     // خزنة ذهب · 15 ريال
  gem1: 'https://dyfall6.gumroad.com/l/opkjaj',   // 50 جوهرة · 10 ريال
  gem2: 'https://dyfall6.gumroad.com/l/rtedbw',   // 300 جوهرة · 50 ريال
  sh8: 'https://dyfall6.gumroad.com/l/rlymj',     // درع 8 ساعات · 8 ريال
  starter: 'https://dyfall6.gumroad.com/l/jxzxt'  // حزمة البداية · 20 ريال
};

function gumroadCheckoutUrl(packKey) {
  const base = GUMROAD_URLS[packKey];
  if (!base) return null;
  const u = new URL(base);
  if (typeof S !== 'undefined' && S && S.id) {
    u.searchParams.set('player_id', String(S.id));
  }
  return u.toString();
}

const PACKS = [
  ['g1', 'حقيبة ذهب', 4, '🪙', { gold: 6000 }],
  ['g2', 'خزنة ذهب', 15, '💰', { gold: 30000 }],
  ['gem1', '50 جوهرة', 10, '💎', { gems: 50 }],
  ['gem2', '300 جوهرة', 50, '💎', { gems: 300 }],
  ['sh8', 'درع 8 ساعات', 8, '🏰', { shield: 8 }],
  ['starter', 'حزمة البداية', 20, '🎁', { gold: 12000, iron: 4000, gems: 60 }]
];

const GEM_DEALS = [
  ['g', 'ذهب 3000', '🪙', 10, { gold: 3000 }],
  ['i', 'حديد 1500', '⛏️', 10, { iron: 1500 }],
  ['s2', 'درع ساعتين', '🛡️', 15, { shield: 2 }],
  ['s24', 'درع يوم كامل', '🏰', 60, { shield: 24 }],
  ['lens', 'عدسة كاشفة', '🔎', 12, { lens: 1 }]
];

function viewShop() {
  const tabs = [
    ['gold', '💳 شحن'],
    ['gems', '💎 بالجواهر'],
    ['clothes', '👕 ملابس'],
    ['weapons', '🗡️ أسلحة'],
    ['chests', '🎁 صناديق'],
    ['cars', '🏎️ عربات']
  ];
  let body = '';
  if (shopTab === 'gold') {
    body = `${CLOUD.on() ? `<p class="sub">💳 دفع حقيقي عبر بوابة آمنة. السعر والمكافأة يحددهما الخادم. 💎 رصيدك المدفوع: <b>${CLOUD.W.gems}</b></p><p class="sub">الأسعار بالريال السعودي · عناصر رقمية غير قابلة للاسترجاع النقدي بعد التسليم · <a href="#" data-act="legal" data-k="terms">الشروط</a> · <a href="#" data-act="legal" data-k="refund">الاسترجاع</a> · <a href="#" data-act="legal" data-k="contact">تواصل</a></p>` : '<p class="sub">وضع تجريبي: لا يُخصم أي مال حقيقي (الحفظ السحابي غير مفعّل).</p>'}<div class="grid">${PACKS.map(([k, n, p, i]) => `<div class="panel card"><div style="font-size:2.4rem">${i}</div><b>${n}</b><small>${costHtml(PACKS.find(x => x[0] === k)[4]) || '🛡️ ' + PACKS.find(x => x[0] === k)[4].shield + ' س'}</small><button class="btn gold" data-act="buy" data-k="${k}">${p} ريال</button></div>`).join('')}</div>`;
  } else if (shopTab === 'gems') {
    body = `<div class="grid">${GEM_DEALS.map(([k, n, i, g]) => `<div class="panel card"><div style="font-size:2.2rem">${i}</div><b>${n}</b><button class="btn blue" data-act="deal" data-k="${k}">💎 ${g}</button></div>`).join('')}</div>`;
  } else if (shopTab === 'clothes') {
    body = `<p class="sub">ملابس القائد تُشترى بالذهب أو الجواهر من شاشة المظهر.</p><div class="row"><button class="btn big blue" data-act="look">👕 افتح خزانة الملابس</button></div><div class="row">${['hat', 'cape', 'top'].flatMap(c => COSM[c].filter(r => (r[2] || r[3]) && !owns(c, r[0])).slice(0, 4).map(r => `<span class="chip">${r[1]} ${r[2] ? '🪙' + fmt(r[2]) : '💎' + r[3]}</span>`)).join('')}</div>`;
  } else if (shopTab === 'weapons') {
    body = `<div class="grid">${Object.entries(WP_PRICE).map(([w, [g, gm]]) => {
      const own = S.weapons.includes(w);
      return `<div class="panel card"><div style="font-size:2.2rem">${WP[w].ic}</div><b>${WP[w].n}</b><small>${WP[w].a ? 'خاصة: ' + WP[w].a.n : ''}</small>${own ? '<span class="chip">مملوك</span>' : `<button class="btn gold" data-act="buywp" data-w="${w}">${costHtml({ gold: g, gems: gm })}</button>`}</div>`;
    }).join('')}</div>`;
  } else if (shopTab === 'chests') {
    body = `<div class="grid">${Object.entries(CHESTS).map(([k, c]) => `<div class="panel card"><div style="font-size:2.4rem">${c.ic}</div><b>${c.n}</b><button class="btn gold" data-act="buychest" data-k="${k}">${costHtml({ gold: c.gold, gems: c.gem })}</button></div>`).join('')}</div>`;
  } else {
    body = `<div class="grid">${Object.entries(SKINS).map(([k, s]) => `<div class="panel card"><canvas width="75" height="40" style="width:150px;height:80px" data-skin="${k}"></canvas><b>${s.name}</b><button class="btn ${S.skin === k ? 'sel' : 'blue'}" data-act="skin" data-k="${k}">${S.skins.includes(k) ? (S.skin === k ? 'مستخدمة' : 'استخدم') : '💎 ' + s.gem}</button></div>`).join('')}</div>`;
  }
  return `<h2>🛒 المتجر</h2><div class="row tabs">${tabs.map(([k, n]) => `<button class="btn ${shopTab === k ? 'sel' : ''}" data-act="shoptab" data-k="${k}">${n}</button>`).join('')}</div>${body}`;
}

function applyReward(g) {
  S.gold += g.gold || 0;
  S.iron += g.iron || 0;
  S.gems += g.gems || 0;
  S.lens += g.lens || 0;
  if (g.shield) S.shieldUntil = Math.min(NOW() + 7 * 864e5, Math.max(NOW(), S.shieldUntil) + g.shield * 36e5);
}

function buy(k) {
  const pack = PACKS.find(p => p[0] === k);
  if (!pack) return;
  const grUrl = gumroadCheckoutUrl(k);

  if (CLOUD.on()) {
    modal(
      `<div style="font-size:3rem">${pack[3]}</div><h2>${pack[1]} — ${pack[2]} ر.س</h2><div style="width:100%;line-height:1.7">عنصر رقمي داخل اللعبة يُسلَّم فور تأكيد الدفع، <b>وغير قابل للاسترجاع النقدي</b> بعد التسليم (التفاصيل في سياسة الاسترجاع). الدفع عبر بوابة مرخّصة، ولا نخزّن بيانات بطاقتك.</div>
      <label style="width:100%;display:flex;gap:8px;align-items:center;justify-content:flex-start"><input type="checkbox" id="payOk"> أوافق على <a href="legal.html#terms" target="_blank" rel="noopener">الشروط</a> و<a href="legal.html#refund" target="_blank" rel="noopener">سياسة الاسترجاع</a></label>`,
      [
        ['💳 ادفع الآن', 'green', () => {
          if (!$('payOk').checked) {
            toast('وافق على الشروط وسياسة الاسترجاع أولاً');
            Sfx.play('error');
            return;
          }
          closeModal();
          if (grUrl) {
            window.open(grUrl, '_blank', 'noopener,noreferrer');
          } else {
            toast('جاري إنشاء الطلب…');
            CLOUD.checkout(k).catch(() => toast('تعذر بدء الدفع. حاول لاحقاً'));
          }
        }],
        ['إلغاء', '', closeModal]
      ]
    );
    return;
  }

  modal(
    `<div style="font-size:3rem">${pack[3]}</div><h2>${pack[1]} مقابل ${pack[2]} ريال</h2><p>شراء تجريبي (محاكاة): لن يُطلب منك أي بيانات دفع ولن يُخصم أي مال.</p>`,
    [
      ['تأكيد', 'green', () => {
        applyReward(pack[4]);
        save();
        closeModal();
        Sfx.play('gem');
        burst(pack[3]);
        showMain('shop');
      }],
      ['إلغاء', '', closeModal]
    ]
  );
}

function dealBuy(k) {
  const d = GEM_DEALS.find(x => x[0] === k);
  payWithGems(d[3], 'deal:' + k, () => {
    applyReward(d[4]);
    save();
    Sfx.play('gem');
    showMain('shop');
    toast('تم الشراء: ' + d[1]);
  });
}

function buyWeapon(w) {
  const [g, gm] = WP_PRICE[w];
  if (S.weapons.includes(w)) return;
  if (S.gold < g) { toast('الذهب لا يكفي'); Sfx.play('error'); return; }
  const grant = () => {
    S.weapons.push(w);
    S.wp = w;
    save();
    Sfx.play('coin');
    burst(WP[w].ic, 8);
    showMain('shop');
  };
  if (!gm) { S.gold -= g; grant(); return; }
  if (S.gems >= gm || !CLOUD.on() || CLOUD.W.gems < gm) {
    if (!spend({ gold: g, gems: gm })) return;
    grant();
  } else {
    CLOUD.spendGems(gm, 'wp:' + w).then(left => {
      CLOUD.W.gems = left;
      S.gold -= g;
      grant();
    }).catch(() => toast('تعذر الخصم من المحفظة'));
  }
}

function buyChest(k) {
  const c = CHESTS[k];
  if (S.gold < c.gold) { toast('الذهب لا يكفي'); Sfx.play('error'); return; }
  const grant = () => {
    S.gold -= c.gold;
    S.chests.push(k);
    S.chests = S.chests.slice(-30);
    save();
    Sfx.play('chest');
    showMain('shop');
    toast('أضيف إلى صناديقك (المزيد)');
  };
  if (!c.gem) { grant(); return; }
  payWithGems(c.gem, 'chest:' + k, grant);
}

function chooseSkin(k) {
  if (!S.skins.includes(k)) {
    payWithGems(SKINS[k].gem, 'skin:' + k, () => {
      S.skins.push(k);
      S.skin = k;
      Sfx.play('gem');
      burst('✨');
      save();
      render();
    });
    return;
  }
  S.skin = k;
  save();
  render();
}

/* =============== المزيد =============== */
function openChest(i) {
  const k = S.chests[i];
  if (!k) return;
  const c = CHESTS[k];
  S.chests.splice(i, 1);
  const L = plvl(), r = c.r, out = [];
  const gold = Math.round((100 + L * 40) * r * r * (.8 + Math.random() * .6));
  const iron = Math.round((40 + L * 15) * r * (.8 + Math.random() * .6));
  S.gold += gold;
  S.iron += iron;
  out.push(`🪙 ${fmt(gold)}`, `⛏️ ${fmt(iron)}`);
  if (Math.random() < .2 * r) {
    const g = Math.ceil(r * (1 + Math.random() * 3));
    S.gems += g;
    out.push(`💎 ${g}`);
  }
  if (Math.random() < .18 * r) {
    const pool = [];
    for (const cat in COSM) {
      for (const row of COSM[cat]) {
        if ((row[2] || row[3]) && row[2] <= 2500 * r && !owns(cat, row[0])) pool.push([cat, row]);
      }
    }
    if (pool.length) {
      const [cat, row] = pool[(Math.random() * pool.length) | 0];
      (S.own[cat] = S.own[cat] || []).push(row[0]);
      out.push(`👕 ${row[1]} (${COSM_CAT[cat]})`);
    }
  }
  if (r >= 3 && Math.random() < .3) {
    const w = Object.keys(WP_PRICE).filter(x => !S.weapons.includes(x));
    if (w.length) {
      const x = w[(Math.random() * w.length) | 0];
      S.weapons.push(x);
      out.push(`${WP[x].ic} ${WP[x].n}`);
    }
  }
  addXp(10 * r);
  save();
  Sfx.play('chest');
  burst(c.ic, 16);
  modal(`<div style="font-size:3rem">${c.ic}</div><h2>${c.n}</h2><div class="loot">${out.map(o => `<div class="chip">${o}</div>`).join('')}</div>`, [['رائع', 'green', () => { closeModal(); showMain('more'); }]]);
}

function claimMission(i) {
  const m = missions()[i];
  if (S.mis.claimed[i] || (S.mis.prog[m.k] || 0) < m.n) return;
  S.mis.claimed[i] = 1;
  applyReward(m.r);
  addXp(20);
  save();
  Sfx.play('coin');
  burst('🎁', 8);
  showMain('more');
}

function claimDaily() {
  const today = todayNum();
  if (Math.floor(S.daily / 864e5) >= today) return;
  S.streak = Math.floor(S.daily / 864e5) === today - 1 ? Math.min(30, S.streak + 1) : 1;
  S.daily = NOW();
  const g = { gold: 300 + S.streak * 150 + plvl() * 30, gems: S.streak % 7 === 0 ? 3 : 0, iron: 100 + S.streak * 40 };
  applyReward(g);
  if (S.streak % 5 === 0) { S.chests.push('silver'); }
  save();
  Sfx.play('chest');
  burst('🎁', 12);
  showMain('more');
  toast('هدية اليوم: ' + costHtml(g).replace(/<[^>]*>/g, ''));
}

function viewMore() {
  const tabs = [['missions', '📋 مهام'], ['chests', '🎁 صناديق'], ['board', '🏆 تصنيف'], ['id', '🪪 هويتي']];
  let body = '';
  if (moreTab === 'missions') {
    const can = Math.floor(S.daily / 864e5) < todayNum();
    body = `<div class="panel wide card"><h2>🎁 هدية اليوم</h2><p class="sub">تتابع: ${S.streak} يوم</p><button class="btn gold big" data-act="daily" ${can ? '' : 'disabled'}>${can ? 'استلم' : 'استلمتها اليوم'}</button></div>` +
      missions().map((m, i) => {
        const p = Math.min(m.n, S.mis.prog[m.k] || 0), done = p >= m.n;
        return `<div class="panel wide mis"><b>${m.t}</b><div class="bar"><i style="width:${p / m.n * 100}%"></i><span>${fmt(p)}/${fmt(m.n)}</span></div><span>${costHtml(m.r)}</span><button class="btn ${done && !S.mis.claimed[i] ? 'gold' : ''}" data-act="claimm" data-i="${i}" ${done && !S.mis.claimed[i] ? '' : 'disabled'}>${S.mis.claimed[i] ? '✔' : 'استلم'}</button></div>`;
      }).join('');
  } else if (moreTab === 'chests') {
    body = S.chests.length ? `<div class="grid">${S.chests.map((k, i) => `<div class="panel card"><div style="font-size:2.4rem">${CHESTS[k].ic}</div><b>${CHESTS[k].n}</b><button class="btn gold" data-act="openchest" data-i="${i}">افتح</button></div>`).join('')}</div>` : '<p class="sub">لا صناديق. اربح الغارات والنجوم الثلاث أو اشترِ من المتجر.</p>';
  } else if (moreTab === 'board') {
    let rows = [...BOTS.map(([name, cc, score], i) => ({ name, cc, score, id: `ID-${1100 + i * 731}-${country(cc)[1]}`, bot: true })), ...S.friends, { name: S.name, cc: S.cc, id: pubId(S.id), score: S.score, me: true }];
    if (boardLocal) rows = rows.filter(r => r.cc === S.cc);
    rows.sort((a, b) => b.score - a.score);
    body = `<div class="row"><button class="btn ${boardLocal ? '' : 'sel'}" data-act="global">العالمي</button><button class="btn ${boardLocal ? 'sel' : ''}" data-act="local">المحلي ${flag(S.cc)}</button></div>
    <div class="panel wide"><table><tr><th>#</th><th>اللاعب</th><th>الدولة</th><th>الهوية</th><th>الكؤوس</th></tr>${rows.map((r, i) => `<tr class="${r.me ? 'me' : ''}"><td>${i + 1}</td><td>${r.bot ? '🤖 ' : ''}${esc(r.name)}</td><td>${flag(r.cc)}</td><td class="ltr">${esc(r.id)}</td><td>${r.score}</td></tr>`).join('')}</table></div>
    <p class="sub">🤖 منافسون آليون. لا يوجد خادم مركزي، لذا تظهر هنا أنت ومن لعبت معهم أونلاين فقط من اللاعبين الحقيقيين.</p>`;
  } else {
    body = `${idCardHtml()}<div class="panel wide card"><p>${S.exported ? '✅ صدّرت ملف هويتك. حدّثه من حين لآخر.' : '⚠️ <b>لم تصدّر هويتك بعد!</b> كل تقدمك محفوظ في هذا المتصفح فقط. إن مسحته أو غيّرت الجهاز ضاع كل شيء.'}</p>
  <div class="row"><button class="btn green big" data-act="export">تصدير بطاقة الهوية (ملف حفظ)</button><button class="btn blue" data-act="import">استيراد هوية</button><button class="btn" data-act="savecode">📋 نسخ كود الحفظ</button><button class="btn" data-act="legal" data-k="terms">📜 الشروط والاسترجاع</button><button class="btn" data-act="legal" data-k="contact">✉️ تواصل</button><button class="btn" data-act="log">📜 سجل الهجمات</button><button class="btn red" data-act="reset">هوية جديدة</button></div>
  <small class="sub">المعارك: ${S.races} · الانتصارات: ${S.wins}</small></div><footer>تطوير: ضيف الله الفهمي</footer>`;
  }
  return `<div class="row tabs">${tabs.map(([k, n]) => `<button class="btn ${moreTab === k ? 'sel' : ''}" data-act="moretab" data-k="${k}">${n}${k === 'chests' && S.chests.length ? ' (' + S.chests.length + ')' : ''}</button>`).join('')}</div>${body}`;
}

function showLog() {
  const ago = t => {
    const m = Math.floor((NOW() - t) / 6e4);
    return m < 60 ? `قبل ${m} د` : m < 1440 ? `قبل ${Math.floor(m / 60)} س` : `قبل ${Math.floor(m / 1440)} يوم`;
  };
  modal(`<h2>سجل الهجمات على قريتك</h2><p class="sub">${shieldText()} · 🤖 تعني هجوماً آلياً</p>${S.log.length ? S.log.map((e, i) => `<div class="log"><span>${e.bot ? '🤖' : '👤'} ${esc(e.name)} ${flag(e.cc)}<br><small>${ago(e.at)} · ${'⭐'.repeat(e.stars) || 'صُدّ'} · نهب ${fmt(e.loot)}</small></span>${e.revenged ? '<small>✔ انتقمت</small>' : `<button class="btn red" data-act="revenge" data-i="${i}">انتقام</button>`}</div>`).join('') : '<p>لا هجمات بعد.</p>'}`, [['إغلاق', '', closeModal]]);
}

function revenge(i) {
  const e = S.log[i];
  if (!e) return;
  closeModal();
  const T = clamp(e.th || hallLv(), 1, MAXLV), rnd = mulberry(e.seed || 1), t = genVillage(e.seed || 1, T, archFor(T, rnd));
  t.name = e.name;
  t.cc = e.cc;
  scout = { target: t, lens: false, revenge: i };
  showScout();
}

/* نافذة مختصرة للشروط والاسترجاع والتواصل (النص الكامل في legal.html) */
function showLegal(k) {
  const C = CONFIG.CONTACT, url = esc(C.legalUrl),
    T = {
      terms: ['📜 الشروط والأحكام', 'اللعبة ترفيهية، والمشتريات عناصر رقمية داخلها (جواهر، ذهب، دروع…) لا قيمة نقدية لها ولا تُحوَّل أو تُباع خارج اللعبة. نحتفظ بحق إيقاف الحسابات المخالفة أو المتلاعبة بالنظام.'],
      refund: ['↩️ سياسة الاسترجاع', 'المشتريات الرقمية المُسلَّمة غير قابلة للاسترجاع النقدي. نعوّض أو نردّ المبلغ عند: خصم المبلغ دون وصول المشترية، أو خصم مكرر، أو عطل تقني يمنع الاستخدام، بشرط التواصل خلال 14 يوماً مع رقم الطلب.'],
      privacy: ['🔒 الخصوصية', 'نحفظ تقدمك واسم اللاعب ورمز الهوية فقط. لا نخزّن بيانات البطاقات (تتم المعالجة لدى بوابة الدفع). لا نبيع بياناتك.'],
      contact: ['✉️ تواصل معنا', `المالك: ${esc(C.owner)}<br>${C.email ? `البريد: <span class="ltr">${esc(C.email)}</span><br>` : ''}${C.whatsapp ? `واتساب: <span class="ltr">${esc(C.whatsapp)}</span><br>` : ''}${(!C.email && !C.whatsapp) ? '(لم تُضف وسيلة تواصل بعد)' : ''}`]
    }[k] || [];
  modal(`<h2>${T[0]}</h2><div style="width:100%;line-height:1.8">${T[1]}</div><div class="sub"><a href="${url}#${k}" target="_blank" rel="noopener">النص الكامل</a></div>`, [['إغلاق', '', closeModal]]);
}
