-- قنطرة · الأصدقاء والدعوات. شغّله في SQL Editor بعد schema.sql وgumroad.sql (آمن للتكرار).
-- لا توجد سياسات RLS عمداً: الوصول من العميل عبر الدوال أدناه فقط.

alter table profiles add column if not exists last_seen timestamptz default now();

create table if not exists friend_links(
  a uuid not null references auth.users on delete cascade,   -- من أرسل الطلب
  b uuid not null references auth.users on delete cascade,   -- من وصله الطلب
  status text not null default 'pending' check (status in ('pending','accepted')),
  created_at timestamptz default now(),
  primary key (a,b), check (a<>b)
);
create index if not exists friend_links_b_idx on friend_links(b);

create table if not exists invites(
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null references auth.users on delete cascade,
  to_user uuid not null references auth.users on delete cascade,
  room text not null check (room ~ '^[0-9]{5}$'),
  mode text not null,
  created_at timestamptz default now()
);
create index if not exists invites_to_idx on invites(to_user, created_at);

alter table friend_links enable row level security;
alter table invites enable row level security;

-- نبضة الحضور: «متصل» = آخر نبضة قبل أقل من 3 دقائق
create or replace function heartbeat() returns void
language sql security definer set search_path=public as $$
  update profiles set last_seen=now() where user_id=auth.uid();
$$;

-- إضافة صديق بهويته العامة (ID-1234-KSA). إن كان قد طلب إضافتك مسبقاً يُقبل الطلب فوراً
create or replace function friend_add(p_public_id text) returns text
language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); t uuid; n int;
begin
  if me is null then raise exception 'auth'; end if;
  p_public_id:=upper(trim(p_public_id));
  if p_public_id !~ '^ID-[0-9]{4}-[A-Z]{3}$' then return 'bad_id'; end if;
  if (select count(*) from friend_links where a=me or b=me)>=100 then return 'limit'; end if;
  if (select count(*) from friend_links where a=me and status='pending')>=20 then return 'limit'; end if;
  select count(*) into n from profiles where public_id=p_public_id and user_id<>me;
  if n=0 then
    if exists(select 1 from profiles where user_id=me and public_id=p_public_id) then return 'self'; end if;
    return 'no_player';
  end if;
  if n>1 then return 'ambiguous'; end if;
  select user_id into t from profiles where public_id=p_public_id and user_id<>me;
  update friend_links set status='accepted' where a=t and b=me and status='pending';
  if found then return 'accepted'; end if;
  if exists(select 1 from friend_links where (a=me and b=t) or (a=t and b=me)) then return 'already'; end if;
  insert into friend_links(a,b) values(me,t);
  return 'sent';
end $$;

-- قائمة أصدقائي وطلباتي. rel: friend | in (طلب وارد) | out (طلب أرسلته)
create or replace function friend_list() returns jsonb
language sql stable security definer set search_path=public as $$
  select coalesce(jsonb_agg(x order by x->>'name'),'[]'::jsonb) from (
    select jsonb_build_object(
      'fid',p.user_id,'name',p.name,'pid',p.public_id,'score',coalesce(p.score,0),'cc',p.data->>'cc',
      'online',(p.last_seen>now()-interval '3 minutes'),
      'rel',case when l.status='accepted' then 'friend' when l.a=auth.uid() then 'out' else 'in' end) as x
    from friend_links l
    join profiles p on p.user_id=case when l.a=auth.uid() then l.b else l.a end
    where auth.uid() in (l.a,l.b)
  ) t
$$;

create or replace function friend_respond(p_fid uuid, p_accept boolean) returns void
language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null then raise exception 'auth'; end if;
  if p_accept then
    update friend_links set status='accepted' where a=p_fid and b=auth.uid() and status='pending';
  else
    delete from friend_links where a=p_fid and b=auth.uid() and status='pending';
  end if;
end $$;

create or replace function friend_remove(p_fid uuid) returns void
language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null then raise exception 'auth'; end if;
  delete from friend_links where (a=auth.uid() and b=p_fid) or (a=p_fid and b=auth.uid());
end $$;

-- دعوة صديق للعب: رقم غرفة PeerJS + نوع اللعب. للأصدقاء المقبولين فقط
create or replace function invite_send(p_fid uuid, p_room text, p_mode text) returns text
language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid();
begin
  if me is null then raise exception 'auth'; end if;
  if p_room !~ '^[0-9]{5}$' or p_mode not in ('versus','coop','duel','raid','visit','hosting','tourhost','tourgo') then return 'bad'; end if;
  if not exists(select 1 from friend_links where status='accepted' and ((a=me and b=p_fid) or (a=p_fid and b=me))) then return 'not_friend'; end if;
  if (select count(*) from invites where from_user=me and created_at>now()-interval '1 minute')>=6 then return 'rate'; end if;
  delete from invites where from_user=me and to_user=p_fid;
  insert into invites(from_user,to_user,room,mode) values(me,p_fid,p_room,p_mode);
  return 'ok';
end $$;

-- استلام دعواتي (تُحذف بعد الاستلام). الأقدم من دقيقتين تُهمل
create or replace function invite_poll() returns jsonb
language plpgsql security definer set search_path=public as $$
declare r jsonb;
begin
  if auth.uid() is null then raise exception 'auth'; end if;
  with d as (delete from invites where to_user=auth.uid() returning from_user,room,mode,created_at)
  select coalesce(jsonb_agg(jsonb_build_object('name',p.name,'room',d.room,'mode',d.mode)),'[]'::jsonb) into r
  from d join profiles p on p.user_id=d.from_user where d.created_at>now()-interval '2 minutes';
  return r;
end $$;

-- الاسترجاع على جهاز جديد: نفس schema.sql مع نقل الصداقات والدعوات للمستخدم الجديد
create or replace function restore_profile(p_id text) returns jsonb
language plpgsql security definer set search_path=public, extensions as $$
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
    delete from friend_links where a=me or b=me;
    update friend_links set a=me where a=old;
    update friend_links set b=me where b=old;
    delete from invites where from_user in (me,old) or to_user in (me,old);
  end if;
  return d;
end $$;
revoke all on function restore_profile(text) from public, anon; grant execute on function restore_profile(text) to authenticated;

revoke all on function heartbeat() from public, anon;                         grant execute on function heartbeat() to authenticated;
revoke all on function friend_add(text) from public, anon;                    grant execute on function friend_add(text) to authenticated;
revoke all on function friend_list() from public, anon;                       grant execute on function friend_list() to authenticated;
revoke all on function friend_respond(uuid,boolean) from public, anon;        grant execute on function friend_respond(uuid,boolean) to authenticated;
revoke all on function friend_remove(uuid) from public, anon;                grant execute on function friend_remove(uuid) to authenticated;
revoke all on function invite_send(uuid,text,text) from public, anon;         grant execute on function invite_send(uuid,text,text) to authenticated;
revoke all on function invite_poll() from public, anon;                      grant execute on function invite_poll() to authenticated;

-- قيد أنواع الدعوة (يشمل الزيارة والاستضافة). آمن للتكرار
alter table invites drop constraint if exists invites_mode_check;
alter table invites add constraint invites_mode_check check (mode in ('versus','coop','duel','raid','visit','hosting','tourhost','tourgo'));
