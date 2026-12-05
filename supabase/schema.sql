-- قنطرة · مخطط قاعدة البيانات. شغّله مرة واحدة في Supabase → SQL Editor.
-- قبلها: Authentication → Sign In / Providers → فعّل "Allow anonymous sign-ins".
create extension if not exists pgcrypto;

-- وقت الخادم لتثبيت ساعة اللعبة (أوقات البناء والدرع والمكافآت اليومية)
create or replace function server_time() returns timestamptz language sql stable as $$ select now() $$;
grant execute on function server_time() to anon, authenticated;

-- ===== الجداول =====
create table if not exists packs(                       -- المرجع الوحيد للأسعار والمكافآت (لا يملك العميل أي سلطة عليه)
  pack text primary key,
  price_halalas int not null check (price_halalas>0),   -- 100 هللة = 1 ريال
  gems int not null default 0, gold int not null default 0, iron int not null default 0, shield_h int not null default 0
);
insert into packs(pack,price_halalas,gems,gold,iron,shield_h) values
  ('g1',400,0,6000,0,0),('g2',1500,0,30000,0,0),
  ('gem1',1000,50,0,0,0),('gem2',5000,300,0,0,0),
  ('sh8',800,0,0,0,8),('starter',2000,60,12000,4000,0)
on conflict (pack) do update set price_halalas=excluded.price_halalas,gems=excluded.gems,gold=excluded.gold,iron=excluded.iron,shield_h=excluded.shield_h;

create table if not exists profiles(
  user_id uuid primary key references auth.users on delete cascade,
  id_hash text unique,                                   -- SHA-256 للهوية الكاملة (السر لا يُخزَّن)
  public_id text, name text, score int default 0,
  data jsonb not null, updated_at timestamptz default now()
);
create table if not exists wallets(                      -- الجواهر المدفوعة: يكتبها الخادم فقط
  user_id uuid primary key references auth.users on delete cascade,
  gems int not null default 0 check (gems>=0)
);
create table if not exists orders(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  pack text not null references packs,
  price_halalas int not null,                            -- نسخة السعر لحظة الإنشاء (من جدول packs)
  status text not null default 'pending' check (status in ('pending','paid')),
  provider text, provider_ref text unique,
  created_at timestamptz default now(), paid_at timestamptz
);
create table if not exists purchases(                    -- سجل الدفعات المؤكدة + مكافآت تُسلَّم مرة واحدة للعميل
  event_id text primary key,                             -- provider:payment_id => منع التكرار
  order_id uuid unique references orders,
  user_id uuid not null references auth.users on delete cascade,
  pack text not null, amount_halalas int not null, provider text,
  gold int not null default 0, iron int not null default 0, shield_h int not null default 0,
  claimed boolean not null default false, created_at timestamptz default now()
);
create table if not exists restore_attempts(user_id uuid, at timestamptz default now());
create index if not exists restore_attempts_idx on restore_attempts(user_id, at);

-- ===== RLS =====
alter table packs enable row level security;  alter table profiles enable row level security;
alter table wallets enable row level security; alter table orders enable row level security;
alter table purchases enable row level security; alter table restore_attempts enable row level security;
create policy "packs read"  on packs for select using (true);
create policy "own profile read"   on profiles for select using (auth.uid()=user_id);
create policy "own profile insert" on profiles for insert with check (auth.uid()=user_id);
create policy "own profile update" on profiles for update using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "own wallet read" on wallets for select using (auth.uid()=user_id);
create policy "own orders read" on orders  for select using (auth.uid()=user_id);
-- purchases و restore_attempts: بلا سياسات => لا وصول للعميل إطلاقاً

-- ===== الدوال =====
-- صرف الجواهر المدفوعة: ذري، ولا يمكن أن يصبح الرصيد سالباً
create or replace function spend_gems(p_amount int, p_item text) returns int
language plpgsql security definer set search_path=public as $$
declare left_gems int;
begin
  if auth.uid() is null or p_amount<=0 or p_amount>100000 then raise exception 'bad request'; end if;
  update wallets set gems=gems-p_amount where user_id=auth.uid() and gems>=p_amount returning gems into left_gems;
  if left_gems is null then raise exception 'insufficient gems'; end if;
  return left_gems;
end $$;
revoke all on function spend_gems(int,text) from public, anon; grant execute on function spend_gems(int,text) to authenticated;

-- تُستدعى من الـ webhook فقط (service_role). تتحقق من الطلب والسعر ثم تضيف الرصيد مرة واحدة.
create or replace function credit_purchase(p_event text, p_order uuid, p_amount int, p_provider text) returns text
language plpgsql security definer set search_path=public as $$
declare o orders%rowtype; k packs%rowtype;
begin
  select * into o from orders where id=p_order for update;
  if not found then return 'no_order'; end if;
  if o.status='paid' then return 'already_paid'; end if;
  select * into k from packs where pack=o.pack;
  if not found or k.price_halalas<>o.price_halalas or p_amount<>k.price_halalas then return 'price_mismatch'; end if;
  insert into purchases(event_id,order_id,user_id,pack,amount_halalas,provider,gold,iron,shield_h)
    values(p_event,o.id,o.user_id,o.pack,p_amount,p_provider,k.gold,k.iron,k.shield_h)
    on conflict (event_id) do nothing;
  if not found then return 'duplicate_event'; end if;
  if k.gems>0 then
    insert into wallets(user_id,gems) values(o.user_id,k.gems)
    on conflict (user_id) do update set gems=wallets.gems+excluded.gems;
  end if;
  update orders set status='paid', paid_at=now(), provider=p_provider where id=o.id;
  return 'credited';
end $$;
revoke all on function credit_purchase(text,uuid,int,text) from public, anon, authenticated;
grant execute on function credit_purchase(text,uuid,int,text) to service_role;

-- يستلم العميل ذهبه/حديده/درعه المشتراة مرة واحدة (تُعلَّم claimed ذرياً)
create or replace function claim_purchases() returns json
language plpgsql security definer set search_path=public as $$
declare r json;
begin
  if auth.uid() is null then raise exception 'auth'; end if;
  with u as (update purchases set claimed=true where user_id=auth.uid() and not claimed returning gold,iron,shield_h)
  select json_build_object('gold',coalesce(sum(gold),0),'iron',coalesce(sum(iron),0),'shield_h',coalesce(sum(shield_h),0)) into r from u;
  return r;
end $$;
revoke all on function claim_purchases() from public, anon; grant execute on function claim_purchases() to authenticated;

-- استرجاع الهوية على جهاز جديد: يُنقل الملف والمحفظة والطلبات إلى المستخدم المجهول الحالي. محدود بـ 10 محاولات/ساعة
create or replace function restore_profile(p_id text) returns jsonb
language plpgsql security definer set search_path=public as $$
declare h text; old uuid; d jsonb; me uuid:=auth.uid();
begin
  if me is null then raise exception 'auth'; end if;
  if p_id !~ '^ID-[0-9]{4}-[A-Z]{3}-[0-9A-F]{12}$' then return null; end if;
  if (select count(*) from restore_attempts where user_id=me and at>now()-interval '1 hour')>=10 then raise exception 'rate limited'; end if;
  insert into restore_attempts(user_id) values(me);
  h:=encode(digest(p_id,'sha256'),'hex');
  select user_id,data into old,d from profiles where id_hash=h;
  if old is null then return null; end if;
  if old<>me then
    delete from profiles where user_id=me;
    update profiles set user_id=me where id_hash=h;
    insert into wallets(user_id,gems) select me,gems from wallets where user_id=old on conflict (user_id) do update set gems=wallets.gems+excluded.gems;
    delete from wallets where user_id=old;
    update orders set user_id=me where user_id=old;
    update purchases set user_id=me where user_id=old;
  end if;
  return d;
end $$;
revoke all on function restore_profile(text) from public, anon; grant execute on function restore_profile(text) to authenticated;
