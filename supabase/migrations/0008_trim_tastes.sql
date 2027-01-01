-- 취향 목록에서 코딩/개발, 스터디를 빼고 분식/야식을 분식으로 바꾼다.
-- 두 항목을 고른 사람은 취향이 5개보다 적어지므로 프로필에서 다시 골라야 한다.
delete from profile_tastes where taste_id in (select id from tastes where name in ('코딩/개발', '스터디'));
delete from tastes where name in ('코딩/개발', '스터디');
update tastes set name = '분식' where name = '분식/야식';
