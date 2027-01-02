-- Keep membership history for rematching. Earlier meeting votes did not leave the room.
alter table public.room_members add column left_at timestamptz;

create or replace function public.active_room(p_user_id uuid) returns uuid
language sql stable set search_path = '' as $$
  select r.id from public.rooms r join public.room_members m on m.room_id = r.id
  where m.user_id = p_user_id and m.left_at is null and r.closed_at is null;
$$;

create or replace function public.is_room_member(p_room_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.room_members m join public.rooms r on r.id = m.room_id
    where m.room_id = p_room_id and m.user_id = auth.uid()
      and m.left_at is null and r.closed_at is null
  );
$$;

create or replace function public.shares_room(p_user_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.room_members m
    where m.user_id = p_user_id and m.left_at is null and public.is_room_member(m.room_id)
  );
$$;

alter policy "member" on public.room_members using (left_at is null and public.is_room_member(room_id));

alter policy "member" on public.appointment_agreements using (
  exists (
    select 1 from public.appointments a join public.room_members m on m.room_id = a.room_id
    where a.id = appointment_id and m.user_id = appointment_agreements.user_id
  )
);

create or replace function public.common_tastes(p_room_id uuid) returns table (id int, category text, name text)
language sql stable security definer set search_path = '' as $$
  select t.id, t.category, t.name
  from public.room_members m
  join public.profile_tastes pt on pt.user_id = m.user_id
  join public.tastes t on t.id = pt.taste_id
  where m.room_id = p_room_id and m.left_at is null and public.is_room_member(p_room_id)
  group by t.id
  having count(*) = (select count(*) from public.room_members where room_id = p_room_id and left_at is null)
  order by t.id;
$$;

-- Check membership again after waiting for concurrent room operations to finish.
create or replace function public.lock_open_room(p_room_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_room_member(p_room_id) then raise exception 'NOT_ROOM_MEMBER'; end if;
  perform 1 from public.rooms where id = p_room_id for update;
  if not public.is_room_member(p_room_id) then raise exception 'NOT_ROOM_MEMBER'; end if;
end $$;

-- Both agreement and departure can leave an appointment with unanimous consent.
create function public.confirm_appointment_if_ready(p_room_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_appt public.appointments;
begin
  update public.appointments a set confirmed_at = now()
  where a.room_id = p_room_id and a.confirmed_at is null and a.meet_at > now()
    and exists (select 1 from public.room_members m where m.room_id = p_room_id and m.left_at is null)
    and not exists (
      select 1 from public.room_members m
      where m.room_id = p_room_id and m.left_at is null
        and not exists (select 1 from public.appointment_agreements g
                        where g.appointment_id = a.id and g.user_id = m.user_id)
    )
  returning a.* into v_appt;
  if not found then return false; end if;

  insert into public.messages (room_id, user_id, body)
  values (p_room_id, null, '약속이 확정됐어요! ' || public.appointment_text(v_appt.meet_at, v_appt.place));
  return true;
end $$;

revoke execute on function public.confirm_appointment_if_ready(uuid) from public, anon, authenticated;

create or replace function public.confirm_meeting(p_room_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_closed boolean;
begin
  if not exists (select 1 from public.room_members where room_id = p_room_id and user_id = v_uid) then
    raise exception 'NOT_ROOM_MEMBER';
  end if;
  select closed_at is not null into v_closed from public.rooms where id = p_room_id for update;
  if v_closed then return true; end if;

  update public.room_members set left_at = now()
  where room_id = p_room_id and user_id = v_uid and left_at is null;
  if not found then return true; end if;

  insert into public.messages (room_id, user_id, body)
  select p_room_id, null, name || '님이 만남을 완료하고 그룹에서 나갔어요.'
  from public.profiles where id = v_uid;
  perform public.confirm_appointment_if_ready(p_room_id);
  return true;
end $$;

create or replace function public.agree_appointment(p_appointment_id int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_room uuid;
  v_appt public.appointments;
begin
  select room_id into v_room from public.appointments where id = p_appointment_id;
  perform public.lock_open_room(v_room); -- 없는 약속이면 그룹원이 아닌 것으로 본다
  select * into v_appt from public.appointments where id = p_appointment_id;
  if v_appt.confirmed_at is not null then return true; end if;
  if v_appt.meet_at <= now() then raise exception 'APPOINTMENT_EXPIRED'; end if;

  insert into public.appointment_agreements (appointment_id, user_id)
  values (p_appointment_id, auth.uid()) on conflict do nothing;
  return public.confirm_appointment_if_ready(v_room);
end $$;

create or replace function public.create_settlement(p_room_id uuid, p_title text, p_total int) returns int
language plpgsql security definer set search_path = '' as $$
declare v_id int;
begin
  perform public.lock_open_room(p_room_id);
  if exists (select 1 from public.settlements s join public.settlement_shares h on h.settlement_id = s.id
             where s.room_id = p_room_id and h.paid_at is null) then
    raise exception 'SETTLEMENT_EXISTS';
  end if;

  insert into public.settlements (room_id, payer_id, title, total, member_count)
  values (p_room_id, auth.uid(), btrim(p_title), p_total,
          (select count(*) from public.room_members where room_id = p_room_id and left_at is null))
  returning id into v_id;
  insert into public.settlement_shares (settlement_id, user_id)
  select v_id, user_id from public.room_members where room_id = p_room_id and left_at is null and user_id <> auth.uid();
  insert into public.messages (room_id, user_id, body)
  select p_room_id, null, p.name || '님이 정산을 요청했어요. ' || s.title || ' · 1인 '
         || to_char(s.per_person, 'FM999,999,999') || '원'
  from public.profiles p, public.settlements s where p.id = auth.uid() and s.id = v_id;
  return v_id;
end $$;

create or replace function public.start_ladder(p_room_id uuid, p_items text[], p_seen_id int default null) returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_id      int;
  v_players uuid[];
  v_items   text[];
  v_count   int;
begin
  perform public.lock_open_room(p_room_id);
  select max(id) into v_id from public.ladder_games where room_id = p_room_id;
  if v_id is not null and v_id is distinct from p_seen_id then return v_id; end if;

  -- 가로줄만 섞으면 항목 바로 위에 있는 사람이 더 자주 걸린다. 이름 자리도 섞어 모두 같은 확률로 만든다.
  v_players := array(select user_id from public.room_members where room_id = p_room_id and left_at is null order by random());
  v_count := cardinality(v_players);
  v_items := array(
    select coalesce(nullif(btrim(regexp_replace(item, '\s+', ' ', 'g')), ''), '통과')
    from unnest(p_items) with ordinality as i(item, n) order by n
  );
  if cardinality(v_items) <> v_count or exists (select 1 from unnest(v_items) item where char_length(item) > 10) then
    raise exception 'BAD_LADDER_ITEMS';
  end if;
  if '통과' = all (v_items) then raise exception 'NO_LADDER_ITEM'; end if;

  insert into public.ladder_games (room_id, starter_id, players, missions, rungs)
  values (
    p_room_id, auth.uid(), v_players, v_items,
    -- 이웃한 세로줄 사이마다 가로줄을 2개씩 두고 순서를 섞는다
    array(select g from generate_series(0, v_count - 2) g, generate_series(1, 2) order by random())
  ) returning id into v_id;
  insert into public.messages (room_id, user_id, body)
  select p_room_id, null, name || '님이 사다리 타기를 시작했어요!' from public.profiles where id = auth.uid();
  return v_id;
end $$;
