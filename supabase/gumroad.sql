-- شغّله في SQL Editor بعد schema.sql. يُستدعى من gumroad-ping فقط (service_role).
create or replace function credit_gumroad(p_event text, p_hash text, p_pack text) returns text
language plpgsql security definer set search_path=public as $$
declare uid uuid; k packs%rowtype;
begin
  select user_id into uid from profiles where id_hash=p_hash;
  if uid is null then return 'no_player'; end if;
  select * into k from packs where pack=p_pack;
  if not found then return 'no_pack'; end if;
  insert into purchases(event_id,user_id,pack,amount_halalas,provider,gold,iron,shield_h)
    values(p_event,uid,p_pack,k.price_halalas,'gumroad',k.gold,k.iron,k.shield_h) on conflict (event_id) do nothing;
  if not found then return 'duplicate_event'; end if;
  if k.gems>0 then
    insert into wallets(user_id,gems) values(uid,k.gems) on conflict (user_id) do update set gems=wallets.gems+excluded.gems;
  end if;
  return 'credited';
end $$;
revoke all on function credit_gumroad(text,text,text) from public, anon, authenticated;
grant execute on function credit_gumroad(text,text,text) to service_role;
