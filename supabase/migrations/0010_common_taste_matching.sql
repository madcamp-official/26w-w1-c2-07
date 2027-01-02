-- 55점 기준의 점수 매칭을 공통 취향 우선 매칭으로 바꾸고, 프로필에 학교를 추가한다.
-- 기준: docs/matching-score.md

-- 학교. 이전에 저장한 프로필은 null로 남고, 새로 저장하거나 신청할 때부터 반드시 있어야 한다.
alter table profiles add column school text check (school in (
  'KAIST', 'DGIST', '숙명여대', '이화여대', '한양대', '고려대', '연세대', '전남대',
  'UNIST', 'GIST', '포항공대', '전북대', '성균관대', '부산대', '서울대'));
-- 같은 방 사람에게 학교도 공개한다.
grant select (school) on profiles to authenticated;

-- p_user_id를 포함하고 4명 모두의 공통 취향이 1개 이상인 조합 중 가장 좋은 4명으로 방을 만든다.
-- 부르는 쪽에서 먼저 잠금을 잡아야 한다.
create or replace function try_match(p_user_id uuid) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_members uuid[];
  v_room    uuid;
begin
  with bits as (
    -- 취향마다 비트 하나를 준다. 겹치는 취향은 & 연산으로 구한다. (취향 63개까지)
    select id, 1::bigint << (row_number() over (order by id) - 1)::int as bit from public.tastes
  ), pool as materialized (
    -- 먼저 신청한 순서로 번호를 붙인다. 본인은 0번이다.
    select p.id, p.class_no, p.school, p.mbti, p.preferred_mbti, p.gender, p.gender_preference,
           case when p.id = p_user_id then 0
                else row_number() over (order by p.requested_at, p.id) end as n,
           (select bit_or(b.bit) from public.profile_tastes pt join bits b on b.id = pt.taste_id
            where pt.user_id = p.id) as tastes,
           (select m.room_id from public.room_members m where m.user_id = p.id
            order by m.joined_at desc limit 1) as last_room
    from public.profiles p where p.requested_at is not null
  ), edges as materialized (
    -- 성별 조건에 맞고 취향이 하나라도 겹치는 두 사람만 잇는다.
    select a.n as x, b.n as y, a.tastes & b.tastes as shared,
           bit_count((a.tastes & b.tastes)::bit(64)) as taste,
           (a.class_no <> b.class_no)::int as class,
           coalesce(a.school <> b.school, false)::int as school, -- 학교를 모르면 가산하지 않는다
           public.mbti_fit(a.preferred_mbti, b.mbti) + public.mbti_fit(b.preferred_mbti, a.mbti) as mbti
    from pool a join pool b on a.n < b.n
    where a.tastes & b.tastes <> 0
      and (a.gender = b.gender or (a.gender_preference = 'any' and b.gender_preference = 'any'))
  ), teams as (
    select ma.y as a, mb.y as b, mc.y as c,
           bit_count((ma.shared & bc.shared)::bit(64)) as common,
           ma.taste + mb.taste + mc.taste + ab.taste + ac.taste + bc.taste as taste,
           ma.class + mb.class + mc.class + ab.class + ac.class + bc.class as class,
           ma.school + mb.school + mc.school + ab.school + ac.school + bc.school as school,
           round(ma.mbti + mb.mbti + mc.mbti + ab.mbti + ac.mbti + bc.mbti, 6) as mbti
    from edges ma
    join edges mb on mb.x = 0 and mb.y > ma.y
    join edges mc on mc.x = 0 and mc.y > mb.y
    join edges ab on ab.x = ma.y and ab.y = mb.y
    join edges ac on ac.x = ma.y and ac.y = mc.y
    join edges bc on bc.x = mb.y and bc.y = mc.y
    where ma.x = 0 and ma.shared & bc.shared <> 0
  )
  select array[p0.id, pa.id, pb.id, pc.id] into v_members
  from teams t
  join pool p0 on p0.n = 0
  join pool pa on pa.n = t.a
  join pool pb on pb.n = t.b
  join pool pc on pc.n = t.c
  -- 네 명의 직전 그룹이 모두 같으면 제외한다.
  where not coalesce(p0.last_room = pa.last_room and p0.last_room = pb.last_room
                     and p0.last_room = pc.last_room, false)
  -- 4명 공통 취향 → 두 사람씩 겹치는 취향 → 다른 분반 → 다른 학교 → MBTI 선호 → 먼저 신청한 사람
  order by t.common desc, t.taste desc, t.class desc, t.school desc, t.mbti desc, t.a, t.b, t.c
  limit 1;
  if v_members is null then return null; end if;

  insert into public.rooms default values returning id into v_room;
  insert into public.room_members (room_id, user_id) select v_room, unnest(v_members);
  update public.profiles set requested_at = null where id = any (v_members);
  insert into public.messages (room_id, user_id, body)
  select v_room, null, '공통 취향: ' || string_agg(t.name, ', ') || '! 서로 인사하고 약속을 잡아보세요.'
  from public.common_tastes(v_room) t;
  return v_room;
end $$;

-- 점수는 더 이상 쓰지 않는다. rooms.score는 이전 방의 기록으로 남긴다.
drop function match_score(uuid, uuid);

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
  if (select count(*) from public.profile_tastes where user_id = v_uid) <> 5 then
    raise exception 'BAD_TASTE_COUNT';
  end if;
  return public.try_match(v_uid);
end $$;

create or replace function save_profile(p_profile jsonb) returns void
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
  if p_profile ->> 'school' is null then raise exception 'NO_SCHOOL'; end if;

  perform public.lock_matching();
  insert into public.profiles (id, name, age, class_no, school, mbti, gender, gender_preference, preferred_mbti)
  values (v_uid, btrim(p_profile ->> 'name'), (p_profile ->> 'age')::int,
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

create or replace function get_my_profile() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'name', p.name, 'age', p.age, 'class_no', p.class_no, 'school', p.school, 'mbti', p.mbti,
    'gender', p.gender, 'gender_preference', p.gender_preference, 'preferred_mbti', p.preferred_mbti,
    'taste_ids', (select coalesce(jsonb_agg(pt.taste_id order by pt.taste_id), '[]'::jsonb)
                  from public.profile_tastes pt where pt.user_id = p.id))
  from public.profiles p
  where p.id = auth.uid();
$$;
