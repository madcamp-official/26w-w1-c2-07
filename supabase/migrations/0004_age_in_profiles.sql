-- 나이를 profile_private에서 profiles로 옮기고 profile_private을 없앤다.
alter table profiles add column age int check (age between 15 and 100);
update profiles p set age = pp.age from profile_private pp where pp.user_id = p.id;
alter table profiles alter column age set not null;
drop table profile_private;

-- 나이는 계속 본인에게만 보인다. 같은 방 사람이 조회할 수 있는 컬럼에서 age를 뺀다.
-- 본인은 get_my_profile로 확인한다.
revoke select on profiles from authenticated;
grant select (id, name, class_no, mbti) on profiles to authenticated;

create or replace function save_profile(p_join_code text, p_profile jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid       uuid := auth.uid();
  v_taste_ids int[];
begin
  if v_uid is null then raise exception 'NOT_SIGNED_IN'; end if;
  if not exists (select 1 from public.profiles where id = v_uid)
     and not exists (select 1 from public.camp_settings where join_code = p_join_code) then
    raise exception 'BAD_JOIN_CODE';
  end if;

  if jsonb_typeof(p_profile -> 'taste_ids') = 'array' then
    v_taste_ids := array(select t::int from jsonb_array_elements_text(p_profile -> 'taste_ids') t);
  end if;
  if coalesce(cardinality(v_taste_ids), 0) = 0 then raise exception 'NO_TASTE'; end if;

  insert into public.profiles (id, name, age, class_no, mbti)
  values (v_uid, btrim(p_profile ->> 'name'), (p_profile ->> 'age')::int,
          (p_profile ->> 'class_no')::int, p_profile ->> 'mbti')
  on conflict (id) do update
    set name = excluded.name, age = excluded.age, class_no = excluded.class_no, mbti = excluded.mbti;
  delete from public.profile_tastes where user_id = v_uid and taste_id <> all (v_taste_ids);
  insert into public.profile_tastes (user_id, taste_id)
  select distinct v_uid, t from unnest(v_taste_ids) t on conflict do nothing;
end $$;

create or replace function get_my_profile() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'name', p.name, 'age', p.age, 'class_no', p.class_no, 'mbti', p.mbti,
    'taste_ids', (select coalesce(jsonb_agg(pt.taste_id order by pt.taste_id), '[]'::jsonb)
                  from public.profile_tastes pt where pt.user_id = p.id))
  from public.profiles p
  where p.id = auth.uid();
$$;
