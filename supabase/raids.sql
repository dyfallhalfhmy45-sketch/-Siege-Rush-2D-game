-- قنطرة · نشر القرى + التصنيف العالمي الحقيقي + مشاهدة/مهاجمة قرى اللاعبين.
-- شغّله في SQL Editor مرة واحدة (بعد friends.sql). آمن للتكرار.
create table if not exists village_snaps(
  user_id uuid primary key references auth.users on delete cascade,
  name text, cc text, th int, items jsonb, updated_at timestamptz default now()
);
alter table village_snaps add column if not exists score int default 0;
alter table village_snaps add column if not exists pid text;
alter table village_snaps add column if not exists extra jsonb;
alter table village_snaps enable row level security;   -- بلا سياسات: الوصول عبر الدوال فقط

drop function if exists raid_publish(text,text,int,jsonb);
drop function if exists raid_publish(text,text,int,jsonb,int,text,jsonb);
create or replace function raid_publish(p_name text, p_cc text, p_th int, p_items jsonb, p_score int default 0, p_pid text default null, p_extra jsonb default null) returns void
language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null then raise exception 'auth'; end if;
  if jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)>600 then raise exception 'bad items'; end if;
  insert into village_snaps(user_id,name,cc,th,items,score,pid,extra,updated_at)
  values(auth.uid(),left(coalesce(p_name,'لاعب'),16),left(coalesce(p_cc,'SA'),2),greatest(1,least(coalesce(p_th,1),100)),p_items,greatest(0,least(coalesce(p_score,0),10000000)),left(coalesce(p_pid,''),24),case when p_extra is not null and length(p_extra::text)<4000 then p_extra end,now())
  on conflict(user_id) do update set name=excluded.name,cc=excluded.cc,th=excluded.th,items=excluded.items,score=excluded.score,pid=excluded.pid,extra=excluded.extra,updated_at=now();
end $$;

-- لاعب حقيقي قريب من مستواك للغارة
create or replace function raid_find(p_th int) returns jsonb
language sql stable security definer set search_path=public as $$
  select to_jsonb(v) from (
    select name,cc,th,items from village_snaps
    where user_id<>auth.uid() and updated_at>now()-interval '14 days' and th between p_th-2 and p_th+2
    order by random() limit 1) v;
$$;

-- التصنيف العالمي: أعلى 50 لاعباً حقيقياً (بدون كشف معرّف الحساب)
create or replace function board_top() returns jsonb
language sql stable security definer set search_path=public as $$
  select coalesce(jsonb_agg(t),'[]'::jsonb) from (
    select left(md5(user_id::text),12) as k, name, cc, th, score, pid
    from village_snaps where updated_at>now()-interval '30 days'
    order by score desc, updated_at desc limit 50) t;
$$;

-- مشاهدة قرية لاعب من التصنيف
create or replace function village_view(p_k text) returns jsonb
language sql stable security definer set search_path=public as $$
  select to_jsonb(v) from (
    select name,cc,th,score,items,extra from village_snaps where left(md5(user_id::text),12)=p_k limit 1) v;
$$;

revoke all on function raid_publish(text,text,int,jsonb,int,text,jsonb), raid_find(int), board_top(), village_view(text) from public, anon;
grant execute on function raid_publish(text,text,int,jsonb,int,text,jsonb), raid_find(int), board_top(), village_view(text) to authenticated;
