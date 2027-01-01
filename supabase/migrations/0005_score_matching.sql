-- 취향별 3~6명 매칭을 점수 기반 4명 매칭으로 바꾼다. 기준: docs/matching-score.md
-- 기존 계정, 프로필, 대화는 남긴다. 취향 목록이 바뀌므로 고른 취향은 지우고,
-- 기존 사용자는 성별과 취향을 입력한 뒤 매칭을 신청할 수 있다.
-- 적용한 뒤 seed.sql을 실행해 새 취향 목록을 넣는다.

drop function join_taste(int);
drop function cancel_taste(int);
drop function my_taste_status();

-- 프로필
alter table profiles
  add column gender            text check (gender in ('male', 'female')),
  add column gender_preference text check (gender_preference in ('same', 'any')),
  add column preferred_mbti    text not null default '____' check (preferred_mbti ~ '^[EI_][NS_][TF_][JP_]$'),
  add column requested_at      timestamptz; -- 값이 있으면 매칭 대기 중
-- 이전 프로필은 그대로 두고, 새로 저장할 때부터 반드시 입력하게 한다.
alter table profiles add constraint profiles_gender_required
  check (gender is not null and gender_preference is not null) not valid;
-- 같은 방 사람에게 나이도 공개한다. 성별과 선호는 계속 본인만 본다.
grant select (age) on profiles to authenticated;

-- 취향
delete from profile_tastes;
alter table profile_tastes drop column requested_at;
alter table rooms drop column taste_id;
delete from tastes;
alter table tastes drop constraint tastes_category_check;
alter table tastes add constraint tastes_category_check
  check (category in ('sports', 'culture', 'indoor', 'fandom', 'growth', 'food'));

-- 방. 이전 방식의 방은 해제된 방으로 남겨 대화를 읽을 수 있게 한다.
alter table rooms
  add column score     numeric,     -- 이전 방식의 방은 null
  add column closed_at timestamptz; -- 값이 있으면 해제된 그룹
update rooms set closed_at = now();
alter table room_members add column met_at timestamptz;

-- 해제된 방에는 쓸 수 없다.
drop policy "member write" on messages;
create policy "member write" on messages for insert to authenticated
  with check (user_id = auth.uid() and is_room_member(room_id)
              and exists (select 1 from rooms r where r.id = room_id and r.closed_at is null));

-- 상대가 내 MBTI 선호에 맞는 정도(0~1). 고른 자리만 평균하고, 모르면 0.5로 본다.
create function mbti_fit(p_preferred text, p_mbti text) returns numeric
language sql immutable set search_path = '' as $$
  select coalesce(avg(case when p_mbti is null then 0.5
                           when substr(p_preferred, i, 1) = substr(p_mbti, i, 1) then 1
                           else 0 end), 0.5)
  from generate_series(1, 4) i
  where substr(p_preferred, i, 1) <> '_';
$$;

-- 두 사람의 점수(0~100). 성별 조건에 맞지 않으면 null.
create function match_score(p_a uuid, p_b uuid) returns numeric
language sql stable set search_path = '' as $$
  with picks as (
    select pt.user_id, t.id, t.category
    from public.profile_tastes pt join public.tastes t on t.id = pt.taste_id
    where pt.user_id in (p_a, p_b)
  ), counts as (
    -- 전체 선택 수에서 서로 다른 항목 수를 빼면 겹친 수가 된다.
    select count(*) as picked, count(*) - count(distinct id) as shared,
           count(distinct (user_id, category)) as categories,
           count(distinct (user_id, category)) - count(distinct category) as shared_categories
    from picks
  )
  select case
    when a.gender <> b.gender and 'same' in (a.gender_preference, b.gender_preference) then null
    else 20 * (a.class_no <> b.class_no)::int
       + 65 * coalesce(2.0 * c.shared / nullif(c.picked, 0), 0)
       + 10 * coalesce(2.0 * c.shared_categories / nullif(c.categories, 0), 0)
       + 5 * (public.mbti_fit(a.preferred_mbti, b.mbti) + public.mbti_fit(b.preferred_mbti, a.mbti)) / 2
    end
  from public.profiles a, public.profiles b, counts c
  where a.id = p_a and b.id = p_b;
$$;

create function active_room(p_user_id uuid) returns uuid
language sql stable set search_path = '' as $$
  select r.id from public.rooms r join public.room_members m on m.room_id = r.id
  where m.user_id = p_user_id and r.closed_at is null;
$$;

-- 그룹원 2명 이상이 고른 취향. 그룹원이 아니면 빈 목록.
create function common_tastes(p_room_id uuid) returns table (id int, category text, name text)
language sql stable security definer set search_path = '' as $$
  select t.id, t.category, t.name
  from public.room_members m
  join public.profile_tastes pt on pt.user_id = m.user_id
  join public.tastes t on t.id = pt.taste_id
  where m.room_id = p_room_id and public.is_room_member(p_room_id)
  group by t.id
  having count(*) >= 2
  order by count(*) desc, t.id;
$$;

-- p_user_id를 포함한 가장 좋은 4명이 55점 이상이면 방을 만든다.
-- 부르는 쪽에서 먼저 잠금을 잡아야 한다.
create function try_match(p_user_id uuid) returns uuid
language plpgsql set search_path = '' as $$
declare
  v_members uuid[];
  v_score   numeric;
  v_room    uuid;
begin
  with pool as materialized (
    -- 먼저 신청한 순서로 번호를 붙인다. 본인은 0번이다.
    select p.id, case when p.id = p_user_id then 0
                      else row_number() over (order by p.requested_at, p.id) end as n,
           (select m.room_id from public.room_members m where m.user_id = p.id
            order by m.joined_at desc limit 1) as last_room
    from public.profiles p where p.requested_at is not null
  ), edges as materialized (
    select a.n as x, b.n as y, public.match_score(a.id, b.id) as s
    from pool a join pool b on a.n < b.n
  ), teams as (
    select ma.y as a, mb.y as b, mc.y as c,
           ma.s + mb.s + mc.s as me, ma.s + ab.s + ac.s as sa,
           mb.s + ab.s + bc.s as sb, mc.s + ac.s + bc.s as sc
    from edges ma
    join edges mb on mb.x = 0 and mb.y > ma.y
    join edges mc on mc.x = 0 and mc.y > mb.y
    join edges ab on ab.x = ma.y and ab.y = mb.y
    join edges ac on ac.x = ma.y and ac.y = mc.y
    join edges bc on bc.x = mb.y and bc.y = mc.y
    where ma.x = 0
  ), scored as (
    -- 0.7 × 여섯 간선의 평균 + 0.3 × 개인별 평균의 최솟값. 간선이 하나라도 null이면 제외된다.
    select a, b, c,
           round(0.7 * (me + sa + sb + sc) / 12 + 0.3 * least(me, sa, sb, sc) / 3, 6) as q
    from teams where me + sa + sb + sc is not null
  )
  select array[p0.id, pa.id, pb.id, pc.id], q into v_members, v_score
  from scored
  join pool p0 on p0.n = 0
  join pool pa on pa.n = a
  join pool pb on pb.n = b
  join pool pc on pc.n = c
  where q >= 55
    -- 네 명의 직전 그룹이 모두 같으면 제외한다.
    and not coalesce(p0.last_room = pa.last_room and p0.last_room = pb.last_room
                     and p0.last_room = pc.last_room, false)
  order by q desc, a, b, c
  limit 1;
  if v_members is null then return null; end if;

  insert into public.rooms (score) values (v_score) returning id into v_room;
  insert into public.room_members (room_id, user_id) select v_room, unnest(v_members);
  update public.profiles set requested_at = null where id = any (v_members);
  insert into public.messages (room_id, user_id, body)
  select v_room, null, '공통 취향: ' || string_agg(t.name, ', ') || '! 서로 인사하고 약속을 잡아보세요.'
  from public.common_tastes(v_room) t;
  return v_room;
end $$;

-- 매칭과 대기자 정보 변경을 한 줄로 세워, 한 사람이 두 그룹에 들어가지 않게 한다.
create function lock_matching() returns void
language sql set search_path = '' as $$ select pg_advisory_xact_lock(5001); $$;

-- 매칭 신청. 그룹이 있으면 방 id, 대기 상태면 null.
create function request_match() returns uuid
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
  return public.try_match(v_uid);
end $$;

create function cancel_match() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lock_matching();
  update public.profiles set requested_at = null where id = auth.uid() and requested_at is not null;
end $$;

-- {"state": "idle" | "waiting" | "matched", "waiting_count": 3, "room_id": 진행 중인 방, "last_room_id": 해제된 최근 방}
create function my_match_status() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'state', case when public.active_room(p.id) is not null then 'matched'
                  when p.requested_at is not null then 'waiting' else 'idle' end,
    'waiting_count', (select count(*) from public.profiles w where w.requested_at is not null),
    'room_id', public.active_room(p.id),
    'last_room_id', (select r.id from public.rooms r join public.room_members m on m.room_id = r.id
                     where m.user_id = p.id and r.closed_at is not null
                     order by m.joined_at desc limit 1))
  from public.profiles p where p.id = auth.uid();
$$;

-- 모임 확인. 2명째 확인에 그룹을 해제한다. 해제된 상태면 참.
create function confirm_meeting(p_room_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_closed boolean;
  v_met    int;
begin
  if not public.is_room_member(p_room_id) then raise exception 'NOT_ROOM_MEMBER'; end if;
  select closed_at is not null into v_closed from public.rooms where id = p_room_id for update;
  if v_closed then return true; end if;

  update public.room_members set met_at = now()
  where room_id = p_room_id and user_id = auth.uid() and met_at is null;
  if not found then return false; end if; -- 이미 확인한 사람

  select count(*) into v_met from public.room_members where room_id = p_room_id and met_at is not null;
  if v_met >= 2 then
    update public.rooms set closed_at = now() where id = p_room_id;
    insert into public.messages (room_id, user_id, body)
    values (p_room_id, null, '모임이 완료됐어요! 홈에서 새로운 매칭을 신청할 수 있어요.');
    return true;
  end if;
  insert into public.messages (room_id, user_id, body)
  select p_room_id, null, name || '님이 모임을 확인했어요. 한 명이 더 확인하면 완료돼요.'
  from public.profiles where id = auth.uid();
  return false;
end $$;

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
    v_taste_ids := array(select distinct t::int from jsonb_array_elements_text(p_profile -> 'taste_ids') t);
  end if;
  if coalesce(cardinality(v_taste_ids), 0) not between 3 and 5 then raise exception 'BAD_TASTE_COUNT'; end if;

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

create or replace function get_my_profile() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'name', p.name, 'age', p.age, 'class_no', p.class_no, 'mbti', p.mbti,
    'gender', p.gender, 'gender_preference', p.gender_preference, 'preferred_mbti', p.preferred_mbti,
    'taste_ids', (select coalesce(jsonb_agg(pt.taste_id order by pt.taste_id), '[]'::jsonb)
                  from public.profile_tastes pt where pt.user_id = p.id))
  from public.profiles p
  where p.id = auth.uid();
$$;

-- 내부 함수는 화면에서 부를 수 없게 막는다.
revoke execute on function mbti_fit(text, text), match_score(uuid, uuid), active_room(uuid),
  try_match(uuid), lock_matching() from public, anon, authenticated;
revoke execute on function request_match(), cancel_match(), my_match_status(),
  confirm_meeting(uuid), common_tastes(uuid) from public, anon;
grant execute on function request_match(), cancel_match(), my_match_status(),
  confirm_meeting(uuid), common_tastes(uuid) to authenticated;
