-- 채팅방에서 약속을 제안하고, 그룹원이 모두 동의하면 확정한다.
-- 약속은 방마다 하나다. 약속 시각까지 동의를 기다리고, 확정되지 않은 채 시각이 지나면 끝난다.
-- 끝난 제안에는 동의할 수 없고, 누구나 새로 제안할 수 있다.
create table appointments (
  id           int generated always as identity primary key,
  room_id      uuid not null unique references rooms(id) on delete cascade,
  proposer_id  uuid references profiles(id) on delete set null, -- 제안자가 계정을 삭제하면 null
  meet_at      timestamptz not null,
  place        text not null check (char_length(place) between 1 and 50),
  memo         text check (char_length(memo) between 1 and 200),
  created_at   timestamptz not null default now(),
  confirmed_at timestamptz -- 값이 있으면 확정된 약속. 채팅방의 공지로 보여준다.
);

-- 동의한 사람마다 한 줄. 줄이 없으면 동의 대기다.
create table appointment_agreements (
  appointment_id int  references appointments(id) on delete cascade,
  user_id        uuid references profiles(id) on delete cascade,
  agreed_at      timestamptz not null default now(),
  primary key (appointment_id, user_id)
);

-- 그룹원은 조회만 할 수 있고, 제안과 동의는 아래 함수로만 한다.
alter table appointments           enable row level security;
alter table appointment_agreements enable row level security;
revoke all on appointments, appointment_agreements from anon, authenticated;
grant select on appointments, appointment_agreements to authenticated;
create policy "member" on appointments for select to authenticated using (is_room_member(room_id));
create policy "member" on appointment_agreements for select to authenticated
  using (exists (select 1 from appointments a where a.id = appointment_id and is_room_member(a.room_id)));

-- 시스템 메시지에 쓰는 문구. 예: 1월 1일 18:30 · 오리연못 앞
create function appointment_text(p_meet_at timestamptz, p_place text) returns text
language sql stable set search_path = '' as $$
  select to_char(p_meet_at at time zone 'Asia/Seoul', 'FMMM"월" FMDD"일" HH24:MI') || ' · ' || p_place;
$$;

-- 그룹원인지, 해제되지 않은 방인지 검사하고 방을 잠근다. 동시에 누른 요청은 한 줄로 처리된다.
create function lock_open_room(p_room_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_closed_at timestamptz;
begin
  if not public.is_room_member(p_room_id) then raise exception 'NOT_ROOM_MEMBER'; end if;
  select closed_at into v_closed_at from public.rooms where id = p_room_id for update;
  if v_closed_at is not null then raise exception 'ROOM_CLOSED'; end if;
end $$;

-- 약속을 제안한다. 제안한 사람은 바로 동의한 것으로 본다. 약속 id를 돌려준다.
create function propose_appointment(p_room_id uuid, p_meet_at timestamptz, p_place text, p_memo text default null)
returns int
language plpgsql security definer set search_path = '' as $$
declare v_id int;
begin
  perform public.lock_open_room(p_room_id);
  -- 확정되지 않은 채 시각이 지난 제안은 지우고 새로 받는다. 동의도 함께 지워진다.
  delete from public.appointments
  where room_id = p_room_id and confirmed_at is null and meet_at <= now();
  if exists (select 1 from public.appointments where room_id = p_room_id) then
    raise exception 'APPOINTMENT_EXISTS';
  end if;
  if p_meet_at <= now() then raise exception 'PAST_MEET_AT'; end if;

  insert into public.appointments (room_id, proposer_id, meet_at, place, memo)
  values (p_room_id, auth.uid(), p_meet_at, btrim(p_place), nullif(btrim(p_memo), ''))
  returning id into v_id;
  insert into public.appointment_agreements (appointment_id, user_id) values (v_id, auth.uid());
  insert into public.messages (room_id, user_id, body)
  select p_room_id, null,
         p.name || '님이 약속을 제안했어요. ' || public.appointment_text(p_meet_at, btrim(p_place))
  from public.profiles p where p.id = auth.uid();
  return v_id;
end $$;

-- 약속에 동의한다. 그룹원이 모두 동의해 확정되었으면 true.
create function agree_appointment(p_appointment_id int) returns boolean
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
  if exists (select 1 from public.room_members m
             where m.room_id = v_room
               and not exists (select 1 from public.appointment_agreements g
                               where g.appointment_id = p_appointment_id and g.user_id = m.user_id)) then
    return false;
  end if;

  update public.appointments set confirmed_at = now() where id = p_appointment_id;
  insert into public.messages (room_id, user_id, body)
  values (v_room, null, '약속이 확정됐어요! ' || public.appointment_text(v_appt.meet_at, v_appt.place));
  return true;
end $$;

revoke execute on function appointment_text(timestamptz, text), lock_open_room(uuid) from public, anon, authenticated;
revoke execute on function propose_appointment(uuid, timestamptz, text, text), agree_appointment(int) from public, anon;
grant execute on function propose_appointment(uuid, timestamptz, text, text), agree_appointment(int) to authenticated;

alter publication supabase_realtime add table appointments, appointment_agreements;
