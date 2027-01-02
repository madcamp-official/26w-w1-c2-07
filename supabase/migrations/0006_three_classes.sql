-- 분반은 1~3분반만 있다. 4분반 이상인 프로필이 있으면 오류가 나고 아무것도 바뀌지 않는다.
alter table profiles drop constraint profiles_class_no_check,
  add constraint profiles_class_no_check check (class_no between 1 and 3);
