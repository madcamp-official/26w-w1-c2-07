-- 가입 화면에서 참여 코드가 맞는지 바로 알려준다.
-- 코드 자체는 돌려주지 않으며, 최종 검사는 save_profile이 한다.
create function check_join_code(p_join_code text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.camp_settings where join_code = p_join_code);
$$;

revoke execute on function check_join_code(text) from public;
grant execute on function check_join_code(text) to anon, authenticated;
