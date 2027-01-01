-- 취향이 정확히 5개인 사람만 매칭한다. 0008을 먼저 적용해야 한다.
-- 저장할 때는 이미 검사하지만, 취향 목록에서 항목을 지우면 저장된 취향이 5개보다 적어질 수 있다.
create or replace function request_match() returns uuid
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
  -- 오류가 나면 위의 대기 신청도 함께 취소된다.
  if (select count(*) from public.profile_tastes where user_id = v_uid) <> 5 then
    raise exception 'BAD_TASTE_COUNT';
  end if;
  return public.try_match(v_uid);
end $$;

-- 이미 대기 중인 사람도 5개가 아니면 대기를 푼다.
update profiles p set requested_at = null
where requested_at is not null
  and (select count(*) from profile_tastes pt where pt.user_id = p.id) <> 5;
