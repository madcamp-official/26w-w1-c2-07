-- N분의 1 정산. 결제한 사람이 총액을 올리면 그룹원 전원이 똑같이 나누고, 결제자가 입금을 한 명씩 확인한다.
-- 정산을 만들면 바로 확정되어 채팅방의 공지로 보여준다. 모두 입금하면 완료이고, 그 뒤에 새 정산을 만들 수 있다.
create table settlements (
  id           int generated always as identity primary key,
  room_id      uuid not null references rooms(id) on delete cascade,
  payer_id     uuid not null references profiles(id) on delete cascade, -- 결제자이자 요청자
  title        text not null check (char_length(title) between 1 and 30),
  total        int  not null check (total <= 10000000),
  member_count int  not null, -- 결제자를 포함한 참여 인원
  per_person   int  generated always as (total / member_count) stored, -- 나누어떨어지지 않는 몇 원은 결제자가 부담한다
  created_at   timestamptz not null default now(),
  check (total >= member_count) -- 1인 부담액은 1원 이상
);
create index on settlements (room_id, id);

-- 돈을 보낼 사람마다 한 줄. 결제자는 넣지 않는다.
create table settlement_shares (
  settlement_id int  references settlements(id) on delete cascade,
  user_id       uuid references profiles(id) on delete cascade,
  paid_at       timestamptz, -- 결제자가 입금을 확인한 시각. null이면 입금 미완료
  primary key (settlement_id, user_id)
);

-- 그룹원은 조회만 할 수 있고, 정산 요청과 입금 확인은 아래 함수로만 한다.
alter table settlements       enable row level security;
alter table settlement_shares enable row level security;
revoke all on settlements, settlement_shares from anon, authenticated;
grant select on settlements, settlement_shares to authenticated;
create policy "member" on settlements for select to authenticated using (is_room_member(room_id));
create policy "member" on settlement_shares for select to authenticated
  using (exists (select 1 from settlements s where s.id = settlement_id and is_room_member(s.room_id)));

-- 정산을 확정한다. 부른 사람이 결제자가 된다. 정산 id를 돌려준다.
create function create_settlement(p_room_id uuid, p_title text, p_total int) returns int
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
          (select count(*) from public.room_members where room_id = p_room_id))
  returning id into v_id;
  insert into public.settlement_shares (settlement_id, user_id)
  select v_id, user_id from public.room_members where room_id = p_room_id and user_id <> auth.uid();
  insert into public.messages (room_id, user_id, body)
  select p_room_id, null, p.name || '님이 정산을 요청했어요. ' || s.title || ' · 1인 '
         || to_char(s.per_person, 'FM999,999,999') || '원'
  from public.profiles p, public.settlements s where p.id = auth.uid() and s.id = v_id;
  return v_id;
end $$;

-- 결제자가 한 사람의 입금을 확인한다. 모두 입금해 정산이 완료되었으면 true.
create function confirm_payment(p_settlement_id int, p_user_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_settlement public.settlements;
  v_changed    boolean;
begin
  select * into v_settlement from public.settlements where id = p_settlement_id;
  perform public.lock_open_room(v_settlement.room_id); -- 없는 정산이면 그룹원이 아닌 것으로 본다
  if v_settlement.payer_id <> auth.uid() then raise exception 'NOT_PAYER'; end if;

  update public.settlement_shares set paid_at = now()
  where settlement_id = p_settlement_id and user_id = p_user_id and paid_at is null;
  v_changed := found;
  if not exists (select 1 from public.settlement_shares
                 where settlement_id = p_settlement_id and user_id = p_user_id) then
    raise exception 'NOT_IN_SETTLEMENT';
  end if;
  if exists (select 1 from public.settlement_shares
             where settlement_id = p_settlement_id and paid_at is null) then
    return false;
  end if;

  if v_changed then -- 완료된 뒤 다시 눌러도 한 번만 알린다
    insert into public.messages (room_id, user_id, body)
    values (v_settlement.room_id, null, v_settlement.title || ' 정산이 완료됐어요!');
  end if;
  return true;
end $$;

revoke execute on function create_settlement(uuid, text, int), confirm_payment(int, uuid) from public, anon;
grant execute on function create_settlement(uuid, text, int), confirm_payment(int, uuid) to authenticated;

alter publication supabase_realtime add table settlements, settlement_shares;
