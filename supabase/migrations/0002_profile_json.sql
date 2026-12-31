-- 학번을 받지 않고, 프로필을 JSON으로 저장하고 불러온다.
-- JSON 모양: {"name": "이름", "age": 20, "class_no": 1, "mbti": "ENFP" 또는 null, "taste_ids": [1, 9]}

drop function save_profile(text, text, text, int, int, text, int[]);
alter table profile_private drop column student_no;

-- 프로필 저장. 참여 코드는 최초 저장 때만 확인한다.
create function save_profile(p_join_code text, p_profile jsonb) returns void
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

  insert into public.profiles (id, name, class_no, mbti)
  values (v_uid, btrim(p_profile ->> 'name'), (p_profile ->> 'class_no')::int, p_profile ->> 'mbti')
  on conflict (id) do update
    set name = excluded.name, class_no = excluded.class_no, mbti = excluded.mbti;
  insert into public.profile_private (user_id, age)
  values (v_uid, (p_profile ->> 'age')::int)
  on conflict (user_id) do update set age = excluded.age;
  delete from public.profile_tastes where user_id = v_uid and taste_id <> all (v_taste_ids);
  insert into public.profile_tastes (user_id, taste_id)
  select distinct v_uid, t from unnest(v_taste_ids) t on conflict do nothing;
end $$;

-- 내 프로필을 JSON으로 돌려준다. 아직 없으면 null.
create function get_my_profile() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'name', p.name, 'age', pp.age, 'class_no', p.class_no, 'mbti', p.mbti,
    'taste_ids', (select coalesce(jsonb_agg(pt.taste_id order by pt.taste_id), '[]'::jsonb)
                  from public.profile_tastes pt where pt.user_id = p.id))
  from public.profiles p
  join public.profile_private pp on pp.user_id = p.id
  where p.id = auth.uid();
$$;

revoke execute on function save_profile(text, jsonb), get_my_profile() from public, anon;
grant execute on function save_profile(text, jsonb), get_my_profile() to authenticated;
