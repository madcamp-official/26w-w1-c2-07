-- 공개 직전에 Supabase SQL Editor에서 한 번만 실행한다. 마이그레이션이 아니다.
-- 모든 계정과 활동 기록을 지우고 참여 코드를 바꾼다. 되돌릴 수 없다.
-- 취향 목록과 밸런스 게임 질문은 남는다.

-- 1단계: 이 조회문만 선택해 실행하고, 지워질 수를 확인한다.
select (select count(*) from auth.users)            as "계정",
       (select count(*) from public.profiles)       as "프로필",
       (select count(*) from public.rooms)          as "채팅방",
       (select count(*) from public.messages)       as "메시지",
       (select count(*) from public.balance_votes)  as "밸런스 게임 투표",
       (select count(*) from public.tastes)            as "남는 취향",
       (select count(*) from public.balance_questions) as "남는 질문";

-- 2단계: 새 참여 코드를 적고 아래만 선택해 실행한다. 코드가 비어 있으면 아무것도 지우지 않는다.
-- 적은 코드를 이 파일에 저장하거나 커밋하지 않는다.
do $$
declare v_new_code text := '';
begin
  if btrim(v_new_code) = '' then raise exception '새 참여 코드를 먼저 적어주세요. 아무것도 지우지 않았습니다.'; end if;
  delete from public.rooms;  -- 대화, 약속, 정산, 사다리 타기도 함께 지워진다
  delete from auth.users;    -- 프로필, 고른 취향, 밸런스 게임 투표도 함께 지워진다
  update public.camp_settings set join_code = btrim(v_new_code);
end $$;
