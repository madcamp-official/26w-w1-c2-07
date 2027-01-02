-- 사다리 타기의 미션을 정해진 목록 대신 시작하는 사람이 직접 적는다. 빈칸은 '통과'가 된다.
drop function start_ladder(uuid, int);

-- 사다리 타기를 시작하고 게임 id를 돌려준다.
-- p_items는 세로줄 아래쪽의 항목이다. 왼쪽부터 그룹원 수만큼 보내고, 적지 않은 칸은 빈 문자열로 둔다.
-- p_seen_id는 화면에서 마지막으로 본 게임이다.
-- 그 사이 다른 사람이 시작한 게임이 있으면 새로 만들지 않고 그 게임을 돌려준다.
create function start_ladder(p_room_id uuid, p_items text[], p_seen_id int default null) returns int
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
  v_players := array(select user_id from public.room_members where room_id = p_room_id order by random());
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

revoke execute on function start_ladder(uuid, text[], int) from public, anon;
grant execute on function start_ladder(uuid, text[], int) to authenticated;
