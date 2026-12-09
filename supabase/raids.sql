-- قنطرة · البحث عن لاعبين حقيقيين (غارة). شغّله في SQL Editor عند تفعيل CONFIG.LIVE_SEARCH=true. آمن للتكرار.
create table if not exists village_snaps(
  user_id uuid primary key references auth.users on delete cascade,
  name text, cc text, th int, items jsonb, updated_at timestamptz default now()
);
alter table village_snaps enable row level security;   -- بلا سياسات: الوصول عبر الدوال فقط

create or replace function raid_publish(p_name text, p_cc text, p_th int, p_items jsonb) returns void
language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null then raise exception 'auth'; end if;
  if jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)>600 then raise exception 'bad items'; end if;
  insert into village_snaps(user_id,name,cc,th,items,updated_at)
  values(auth.uid(),left(coalesce(p_name,'لاعب'),16),left(coalesce(p_cc,'SA'),2),greatest(1,least(coalesce(p_th,1),100)),p_items,now())
  on conflict(user_id) do update set name=excluded.name,cc=excluded.cc,th=excluded.th,items=excluded.items,updated_at=now();
end $$;

create or replace function raid_find(p_th int) returns jsonb
language sql stable security definer set search_path=public as $$
  select to_jsonb(v) from (
    select name,cc,th,items from village_snaps
    where user_id<>auth.uid() and updated_at>now()-interval '14 days' and th between p_th-2 and p_th+2
    order by random() limit 1) v;
$$;
revoke all on function raid_publish(text,text,int,jsonb), raid_find(int) from public, anon;
grant execute on function raid_publish(text,text,int,jsonb), raid_find(int) to authenticated;
