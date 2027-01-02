-- 채팅방의 미니게임인 사다리 타기. 시작하면 사다리와 미션을 DB가 정해 그룹원 모두 같은 결과를 본다.
-- 매칭, 정산, 그룹 해제에는 영향을 주지 않는다.
create table ladder_games (
  id         int generated always as identity primary key,
  room_id    uuid not null references rooms(id) on delete cascade,
  starter_id uuid references profiles(id) on delete set null, -- 시작한 사람이 계정을 삭제하면 null
  players    uuid[] not null, -- 세로줄 위쪽의 참여자. 왼쪽부터
  missions   text[] not null, -- 세로줄 아래쪽의 미션. 왼쪽부터
  rungs      int[]  not null, -- 가로줄. 위부터, 값 n은 n번과 n+1번 세로줄(0부터)을 잇는다
  created_at timestamptz not null default now(),
  check (cardinality(players) = cardinality(missions))
);
create index on ladder_games (room_id, id);

-- 그룹원은 조회만 할 수 있고, 시작은 아래 함수로만 한다.
alter table ladder_games enable row level security;
revoke all on ladder_games from anon, authenticated;
grant select on ladder_games to authenticated;
create policy "member" on ladder_games for select to authenticated using (is_room_member(room_id));

-- 사다리 타기를 시작하고 게임 id를 돌려준다. p_seen_id는 화면에서 마지막으로 본 게임이다.
-- 그 사이 다른 사람이 시작한 게임이 있으면 새로 만들지 않고 그 게임을 돌려준다.
create function start_ladder(p_room_id uuid, p_seen_id int default null) returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_id      int;
  v_players uuid[];
  v_count   int;
begin
  perform public.lock_open_room(p_room_id);
  select max(id) into v_id from public.ladder_games where room_id = p_room_id;
  if v_id is not null and v_id is distinct from p_seen_id then return v_id; end if;

  v_players := array(select user_id from public.room_members where room_id = p_room_id order by user_id);
  v_count := cardinality(v_players);
  insert into public.ladder_games (room_id, starter_id, players, missions, rungs)
  values (
    p_room_id, auth.uid(), v_players,
    array(select m from unnest(array['인사 먼저', '메뉴 고르기', '사진 찍기', '간식 추천']) m
          order by random() limit v_count),
    -- 이웃한 세로줄 사이마다 가로줄을 2개씩 두고 순서를 섞는다
    array(select g from generate_series(0, v_count - 2) g, generate_series(1, 2) order by random())
  ) returning id into v_id;
  insert into public.messages (room_id, user_id, body)
  select p_room_id, null, name || '님이 사다리 타기를 시작했어요!' from public.profiles where id = auth.uid();
  return v_id;
end $$;

revoke execute on function start_ladder(uuid, int) from public, anon;
grant execute on function start_ladder(uuid, int) to authenticated;

alter publication supabase_realtime add table ladder_games;
