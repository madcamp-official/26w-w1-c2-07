-- 1. 그룹이 해제되면 그룹원도 그 방을 볼 수 없다. 데이터는 지우지 않고 접근만 막는다.
-- 2. 공통 취향은 그룹원 모두가 고른 취향만 뜻한다.

-- 방, 그룹원, 메시지, 약속, 정산, 사다리 타기의 조회 권한이 모두 이 함수를 쓴다.
create or replace function is_room_member(p_room_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.room_members m join public.rooms r on r.id = m.room_id
                 where m.room_id = p_room_id and m.user_id = auth.uid() and r.closed_at is null);
$$;

-- 해제된 뒤에는 예전 그룹원의 프로필도 볼 수 없다.
create or replace function shares_room(p_user_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.room_members a
                 join public.room_members b using (room_id)
                 join public.rooms r on r.id = a.room_id
                 where a.user_id = auth.uid() and b.user_id = p_user_id and r.closed_at is null);
$$;

create or replace function common_tastes(p_room_id uuid) returns table (id int, category text, name text)
language sql stable security definer set search_path = '' as $$
  select t.id, t.category, t.name
  from public.room_members m
  join public.profile_tastes pt on pt.user_id = m.user_id
  join public.tastes t on t.id = pt.taste_id
  where m.room_id = p_room_id and public.is_room_member(p_room_id)
  group by t.id
  having count(*) = (select count(*) from public.room_members where room_id = p_room_id)
  order by t.id;
$$;

-- 지난 방은 볼 수 없으므로 last_room_id를 돌려주지 않는다.
create or replace function my_match_status() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'state', case when public.active_room(p.id) is not null then 'matched'
                  when p.requested_at is not null then 'waiting' else 'idle' end,
    'waiting_count', (select count(*) from public.profiles w where w.requested_at is not null),
    'room_id', public.active_room(p.id))
  from public.profiles p where p.id = auth.uid();
$$;

-- 모임 확인. 2명째 확인에 그룹을 해제한다. 해제된 상태면 참.
-- 이미 해제된 방에서 늦게 누른 사람도 참을 받도록 참여 기록을 직접 확인한다.
create or replace function confirm_meeting(p_room_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_closed boolean;
  v_met    int;
begin
  if not exists (select 1 from public.room_members where room_id = p_room_id and user_id = auth.uid()) then
    raise exception 'NOT_ROOM_MEMBER';
  end if;
  select closed_at is not null into v_closed from public.rooms where id = p_room_id for update;
  if v_closed then return true; end if;

  update public.room_members set met_at = now()
  where room_id = p_room_id and user_id = auth.uid() and met_at is null;
  if not found then return false; end if; -- 이미 확인한 사람

  select count(*) into v_met from public.room_members where room_id = p_room_id and met_at is not null;
  if v_met >= 2 then
    update public.rooms set closed_at = now() where id = p_room_id;
    return true;
  end if;
  insert into public.messages (room_id, user_id, body)
  select p_room_id, null, name || '님이 모임을 확인했어요. 한 명이 더 확인하면 완료돼요.'
  from public.profiles where id = auth.uid();
  return false;
end $$;
