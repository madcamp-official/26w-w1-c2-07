-- 매칭을 기다리는 동안 하는 밸런스 게임. 결과는 지금까지 투표한 모든 사람의 표를 센다.
create table balance_questions (
  id       int generated always as identity primary key,
  question text not null unique,
  option_a text not null,
  option_b text not null
);

-- 한 사람이 질문마다 한 표. 매칭되어 대기가 끝나도 표는 남는다.
create table balance_votes (
  question_id int  references balance_questions(id) on delete cascade,
  user_id     uuid references profiles(id) on delete cascade,
  choice      text not null check (choice in ('A', 'B')),
  created_at  timestamptz not null default now(),
  primary key (question_id, user_id)
);

-- 질문과 표는 아래 함수로만 다룬다. 누가 무엇을 골랐는지는 아무도 조회할 수 없다.
alter table balance_questions enable row level security;
alter table balance_votes     enable row level security;
revoke all on balance_questions, balance_votes from anon, authenticated;

create function require_waiting() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and requested_at is not null) then
    raise exception 'NOT_WAITING';
  end if;
end $$;

-- 아직 투표하지 않은 다음 질문. 모두 답했으면 null.
-- 시간이 지나 넘긴 질문은 p_after_id로 보내면 나머지 질문을 다 본 뒤에 다시 나온다.
create function next_balance_question(p_after_id int default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_waiting();
  return (
    select jsonb_build_object('id', q.id, 'question', q.question, 'option_a', q.option_a, 'option_b', q.option_b)
    from public.balance_questions q
    where not exists (select 1 from public.balance_votes v
                      where v.question_id = q.id and v.user_id = auth.uid())
    order by q.id > coalesce(p_after_id, 0) desc, q.id
    limit 1);
end $$;

-- 투표하고 결과를 받는다. 이미 투표한 질문이면 처음 고른 값을 유지한다.
-- {"my_choice": "A", "count_a": 4, "count_b": 2}
create function vote_balance(p_question_id int, p_choice text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_waiting();
  insert into public.balance_votes (question_id, user_id, choice)
  values (p_question_id, auth.uid(), p_choice)
  on conflict do nothing;
  return (
    select jsonb_build_object(
      'my_choice', max(choice) filter (where user_id = auth.uid()),
      'count_a', count(*) filter (where choice = 'A'),
      'count_b', count(*) filter (where choice = 'B'))
    from public.balance_votes where question_id = p_question_id);
end $$;

revoke execute on function require_waiting() from public, anon, authenticated;
revoke execute on function next_balance_question(int), vote_balance(int, text) from public, anon;
grant execute on function next_balance_question(int), vote_balance(int, text) to authenticated;

insert into balance_questions (question, option_a, option_b) values
  ('첫 모임 메뉴를 고른다면?', '뜨끈한 국물', '바삭한 치킨'),
  ('밥 먹고 한 곳만 더 간다면?', '카페에서 수다', '캠퍼스 한 바퀴'),
  ('캠프 친구들과 하루를 보낸다면?', '보드게임 한 판', '근처 맛집 탐방');
