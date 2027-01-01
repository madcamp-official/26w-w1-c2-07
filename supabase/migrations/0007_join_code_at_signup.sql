-- 참여 코드는 가입할 때만 입력한다. 가입할 때 계정 정보에 저장된 코드를 처음 프로필을 저장할 때
-- 확인하므로, 가입 화면을 거치지 않고 만든 계정은 계속 막힌다.
drop function save_profile(text, jsonb);

create function save_profile(p_profile jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid       uuid := auth.uid();
  v_taste_ids int[];
begin
  if v_uid is null then raise exception 'NOT_SIGNED_IN'; end if;
  if not exists (select 1 from public.profiles where id = v_uid)
     and not exists (select 1 from public.camp_settings c
                     join auth.users u on u.raw_user_meta_data ->> 'join_code' = c.join_code
                     where u.id = v_uid) then
    raise exception 'JOIN_CODE_NOT_VERIFIED';
  end if;

  if jsonb_typeof(p_profile -> 'taste_ids') = 'array' then
    v_taste_ids := array(select distinct t::int from jsonb_array_elements_text(p_profile -> 'taste_ids') t);
  end if;
  if coalesce(cardinality(v_taste_ids), 0) <> 5 then raise exception 'BAD_TASTE_COUNT'; end if;

  perform public.lock_matching();
  insert into public.profiles (id, name, age, class_no, mbti, gender, gender_preference, preferred_mbti)
  values (v_uid, btrim(p_profile ->> 'name'), (p_profile ->> 'age')::int,
          (p_profile ->> 'class_no')::int, p_profile ->> 'mbti',
          p_profile ->> 'gender', p_profile ->> 'gender_preference', p_profile ->> 'preferred_mbti')
  on conflict (id) do update
    set name = excluded.name, age = excluded.age, class_no = excluded.class_no, mbti = excluded.mbti,
        gender = excluded.gender, gender_preference = excluded.gender_preference,
        preferred_mbti = excluded.preferred_mbti;
  delete from public.profile_tastes where user_id = v_uid and taste_id <> all (v_taste_ids);
  insert into public.profile_tastes (user_id, taste_id)
  select v_uid, t from unnest(v_taste_ids) t on conflict do nothing;

  -- 대기 중이면 바뀐 정보로 다시 검사한다.
  if exists (select 1 from public.profiles where id = v_uid and requested_at is not null) then
    perform public.try_match(v_uid);
  end if;
end $$;

revoke execute on function save_profile(jsonb) from public, anon;
grant execute on function save_profile(jsonb) to authenticated;
