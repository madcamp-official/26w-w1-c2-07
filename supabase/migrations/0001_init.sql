-- 테이블
create table camp_settings (
  id        int primary key default 1 check (id = 1),
  join_code text not null
);

create table profiles (
  id       uuid primary key references auth.users(id) on delete cascade,
  name     text not null check (char_length(name) between 1 and 20),
  class_no int  not null check (class_no between 1 and 10),
  mbti     text check (mbti ~ '^[EI][NS][TF][JP]$')
);

-- 본인만 볼 수 있는 정보
create table profile_private (
  user_id    uuid primary key references profiles(id) on delete cascade,
  student_no text not null,
  age        int  not null check (age between 15 and 100)
);

create table tastes (
  id       int generated always as identity primary key,
  category text not null check (category in ('hobby', 'food')),
  name     text not null unique
);

-- requested_at 이 있으면 매칭 대기 중
create table profile_tastes (
  user_id      uuid references profiles(id) on delete cascade,
  taste_id     int  references tastes(id),
  requested_at timestamptz,
  primary key (user_id, taste_id)
);

create table rooms (
  id         uuid primary key default gen_random_uuid(),
  taste_id   int not null references tastes(id),
  created_at timestamptz not null default now()
);

create table room_members (
  room_id   uuid references rooms(id) on delete cascade,
  user_id   uuid references profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

-- user_id 가 null 이면 시스템 메시지
create table messages (
  id         bigint generated always as identity primary key,
  room_id    uuid not null references rooms(id) on delete cascade,
  user_id    uuid default auth.uid() references profiles(id) on delete cascade,
  body       text not null check (char_length(btrim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);
create index on messages (room_id, id);

-- 권한 검사용 함수 (RLS 재귀를 피하려고 security definer 사용)
create function is_room_member(p_room_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.room_members
                 where room_id = p_room_id and user_id = auth.uid());
$$;

create function shares_room(p_user_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.room_members a
                 join public.room_members b using (room_id)
                 where a.user_id = auth.uid() and b.user_id = p_user_id);
$$;

-- 프로필 저장. 참여 코드는 최초 저장 때만 확인한다.
create function save_profile(p_join_code text, p_name text, p_student_no text, p_age int,
                             p_class_no int, p_mbti text, p_taste_ids int[]) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'NOT_SIGNED_IN'; end if;
  if not exists (select 1 from public.profiles where id = v_uid)
     and not exists (select 1 from public.camp_settings where join_code = p_join_code) then
    raise exception 'BAD_JOIN_CODE';
  end if;
  if coalesce(cardinality(p_taste_ids), 0) = 0 then raise exception 'NO_TASTE'; end if;

  insert into public.profiles (id, name, class_no, mbti)
  values (v_uid, btrim(p_name), p_class_no, p_mbti)
  on conflict (id) do update
    set name = excluded.name, class_no = excluded.class_no, mbti = excluded.mbti;
  insert into public.profile_private (user_id, student_no, age)
  values (v_uid, p_student_no, p_age)
  on conflict (user_id) do update
    set student_no = excluded.student_no, age = excluded.age;
  delete from public.profile_tastes where user_id = v_uid and taste_id <> all (p_taste_ids);
  insert into public.profile_tastes (user_id, taste_id)
  select distinct v_uid, t from unnest(p_taste_ids) t on conflict do nothing;
end $$;

-- 매칭. 방에 들어가면 방 id, 대기 상태면 null 을 돌려준다.
create function join_taste(p_taste_id int) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_room uuid;
begin
  -- 같은 취향의 요청을 한 줄로 세워 정원 초과와 중복 방을 막는다.
  perform pg_advisory_xact_lock(p_taste_id);

  select r.id into v_room from public.rooms r join public.room_members m on m.room_id = r.id
  where r.taste_id = p_taste_id and m.user_id = v_uid;
  if found then return v_room; end if;

  update public.profile_tastes set requested_at = coalesce(requested_at, clock_timestamp())
  where user_id = v_uid and taste_id = p_taste_id;
  if not found then raise exception 'TASTE_NOT_IN_PROFILE'; end if;

  -- 1) 자리가 남은 방이 있으면 들어간다 (최대 6명)
  select r.id into v_room from public.rooms r
  where r.taste_id = p_taste_id
    and (select count(*) from public.room_members m where m.room_id = r.id) < 6
  order by r.created_at limit 1;
  if found then
    insert into public.room_members (room_id, user_id) values (v_room, v_uid);
    insert into public.messages (room_id, user_id, body)
    select v_room, null, name || '님이 들어왔어요.' from public.profiles where id = v_uid;
    update public.profile_tastes set requested_at = null
    where user_id = v_uid and taste_id = p_taste_id;
    return v_room;
  end if;

  -- 2) 대기자가 3명이 안 되면 방을 만들지 않는다
  if (select count(*) from public.profile_tastes
      where taste_id = p_taste_id and requested_at is not null) < 3 then
    return null;
  end if;

  -- 3) 대기자로 새 방을 만든다
  insert into public.rooms (taste_id) values (p_taste_id) returning id into v_room;
  insert into public.messages (room_id, user_id, body)
  select v_room, null, '공통 취향: ' || name || '! 서로 인사하고 약속을 잡아보세요.'
  from public.tastes where id = p_taste_id;
  with picked as (
    update public.profile_tastes set requested_at = null
    where taste_id = p_taste_id and requested_at is not null returning user_id
  )
  insert into public.room_members (room_id, user_id) select v_room, user_id from picked;
  return v_room;
end $$;

create function cancel_taste(p_taste_id int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(p_taste_id);
  update public.profile_tastes set requested_at = null
  where user_id = auth.uid() and taste_id = p_taste_id;
end $$;

-- 홈 화면용: 내 취향별 상태와 대기 인원
create function my_taste_status()
returns table (taste_id int, name text, category text, state text, waiting_count int, room_id uuid)
language sql stable security definer set search_path = '' as $$
  select t.id, t.name, t.category,
         case when r.id is not null then 'matched'
              when pt.requested_at is not null then 'waiting' else 'idle' end,
         (select count(*)::int from public.profile_tastes w
          where w.taste_id = t.id and w.requested_at is not null),
         r.id
  from public.profile_tastes pt
  join public.tastes t on t.id = pt.taste_id
  left join (public.rooms r join public.room_members m
             on m.room_id = r.id and m.user_id = auth.uid()) on r.taste_id = t.id
  where pt.user_id = auth.uid()
  order by t.category, t.id;
$$;

-- 테이블 권한: 전부 막고 필요한 것만 연다
alter table camp_settings   enable row level security;
alter table profiles        enable row level security;
alter table profile_private enable row level security;
alter table tastes          enable row level security;
alter table profile_tastes  enable row level security;
alter table rooms           enable row level security;
alter table room_members    enable row level security;
alter table messages        enable row level security;

revoke all on camp_settings, profiles, profile_private, tastes, profile_tastes,
              rooms, room_members, messages from anon, authenticated;
grant select on profiles, profile_private, tastes, profile_tastes,
                rooms, room_members, messages to authenticated;
grant insert (room_id, body) on messages to authenticated;

create policy "self or roommate" on profiles for select to authenticated
  using (id = auth.uid() or shares_room(id));
create policy "self" on profile_private for select to authenticated using (user_id = auth.uid());
create policy "all"  on tastes          for select to authenticated using (true);
create policy "self" on profile_tastes  for select to authenticated using (user_id = auth.uid());
create policy "member" on rooms         for select to authenticated using (is_room_member(id));
create policy "member" on room_members  for select to authenticated using (is_room_member(room_id));
create policy "member read"  on messages for select to authenticated using (is_room_member(room_id));
create policy "member write" on messages for insert to authenticated
  with check (user_id = auth.uid() and is_room_member(room_id));

revoke execute on function is_room_member(uuid), shares_room(uuid),
  save_profile(text, text, text, int, int, text, int[]), join_taste(int),
  cancel_taste(int), my_taste_status() from public, anon;
grant execute on function is_room_member(uuid), shares_room(uuid),
  save_profile(text, text, text, int, int, text, int[]), join_taste(int),
  cancel_taste(int), my_taste_status() to authenticated;

alter publication supabase_realtime add table messages, room_members;
