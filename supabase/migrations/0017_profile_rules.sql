-- 화면 설계서에 맞춰 프로필 규칙을 바꾼다.
-- 이름은 5자, 나이는 30세까지이고 본인 MBTI는 반드시 고른다.
-- 이미 저장한 프로필은 그대로 두고, 저장할 때와 매칭을 신청할 때 검사한다.
-- 표의 제약으로 막으면 예전 프로필이 있는 사람과 매칭될 때 그룹 전체의 매칭이 실패한다.

-- 취향 이름을 화면과 같게 줄이고, 술과 논알콜을 한 항목으로 합친다.
-- 둘 다 고른 사람은 취향이 4개가 되므로 프로필에서 다시 골라야 한다.
update tastes set name = '구기종목' where name = '구기종목(축구·농구·야구 등)';
update tastes set name = '아시안' where name = '아시안(쌀국수·마라 등)';
update tastes set name = '패스트푸드' where name = '패스트푸드(버거·피자·치킨)';
update tastes set name = '술 / 논알콜' where name = '술(맥주·소주·위스키)';
insert into profile_tastes (user_id, taste_id)
select pt.user_id, t.id
from profile_tastes pt
join tastes old on old.id = pt.taste_id and old.name = '논알콜'
join tastes t on t.name = '술 / 논알콜'
on conflict do nothing;
delete from profile_tastes where taste_id in (select id from tastes where name = '논알콜');
delete from tastes where name = '논알콜';

create or replace function save_profile(p_profile jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid       uuid := auth.uid();
  v_name      text := btrim(p_profile ->> 'name');
  v_age       int  := (p_profile ->> 'age')::int;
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
  if coalesce(char_length(v_name), 0) not between 1 and 5 then raise exception 'BAD_NAME'; end if;
  if coalesce(v_age, 0) not between 15 and 30 then raise exception 'BAD_AGE'; end if;
  if p_profile ->> 'school' is null then raise exception 'NO_SCHOOL'; end if;
  if p_profile ->> 'mbti' is null then raise exception 'NO_MBTI'; end if;

  perform public.lock_matching();
  insert into public.profiles (id, name, age, class_no, school, mbti, gender, gender_preference, preferred_mbti)
  values (v_uid, v_name, v_age,
          (p_profile ->> 'class_no')::int, p_profile ->> 'school', p_profile ->> 'mbti',
          p_profile ->> 'gender', p_profile ->> 'gender_preference', p_profile ->> 'preferred_mbti')
  on conflict (id) do update
    set name = excluded.name, age = excluded.age, class_no = excluded.class_no, school = excluded.school,
        mbti = excluded.mbti, gender = excluded.gender, gender_preference = excluded.gender_preference,
        preferred_mbti = excluded.preferred_mbti;
  delete from public.profile_tastes where user_id = v_uid and taste_id <> all (v_taste_ids);
  insert into public.profile_tastes (user_id, taste_id)
  select v_uid, t from unnest(v_taste_ids) t on conflict do nothing;

  -- 대기 중이면 바뀐 정보로 다시 검사한다.
  if exists (select 1 from public.profiles where id = v_uid and requested_at is not null) then
    perform public.try_match(v_uid);
  end if;
end $$;

create or replace function request_match() returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_room uuid;
begin
  perform public.lock_matching();
  v_room := public.active_room(v_uid);
  if v_room is not null then return v_room; end if;

  update public.profiles set requested_at = coalesce(requested_at, clock_timestamp())
  where id = v_uid and gender is not null;
  if not found then raise exception 'NO_PROFILE'; end if;
  -- 오류가 나면 위의 대기 신청도 함께 취소된다.
  if (select school from public.profiles where id = v_uid) is null then
    raise exception 'NO_SCHOOL';
  end if;
  if (select mbti from public.profiles where id = v_uid) is null then
    raise exception 'NO_MBTI';
  end if;
  if (select count(*) from public.profile_tastes where user_id = v_uid) <> 5 then
    raise exception 'BAD_TASTE_COUNT';
  end if;
  return public.try_match(v_uid);
end $$;
