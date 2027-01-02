import { PGlite } from "@electric-sql/pglite";
import { expect, test } from "vitest";
import { OLD_TASTE, readSql, SUPABASE_STUB, uid } from "./db-helpers";

test("0002를 적용해도 기존 프로필은 남고 학번만 사라진다", async () => {
  const old = new PGlite();
  await old.exec(SUPABASE_STUB);
  await old.exec(readSql("migrations/0001_init.sql"));
  await old.exec(OLD_TASTE);
  await old.exec(`
    insert into camp_settings (join_code) values ('test-code');
    insert into auth.users values ('${uid(1)}');
    select set_config('request.jwt.claim.sub', '${uid(1)}', false);
    select save_profile('test-code', '기존', '20260001', 20, 1, 'ENFP', '{1}');
  `);
  await old.exec(readSql("migrations/0002_profile_json.sql"));
  const { rows } = await old.query("select get_my_profile() as profile");
  expect(rows).toEqual([
    { profile: { name: "기존", age: 20, class_no: 1, mbti: "ENFP", taste_ids: [1] } },
  ]);
  const columns = await old.query("select * from information_schema.columns where column_name = 'student_no'");
  expect(columns.rows).toEqual([]);
  await old.close();
}, 30_000);

test("0004를 적용해도 기존 나이가 profiles에 그대로 남는다", async () => {
  const old = new PGlite();
  await old.exec(SUPABASE_STUB);
  for (const file of ["0001_init", "0002_profile_json", "0003_check_join_code"]) {
    await old.exec(readSql(`migrations/${file}.sql`));
  }
  await old.exec(OLD_TASTE);
  await old.exec(`
    insert into camp_settings (join_code) values ('test-code');
    insert into auth.users values ('${uid(1)}'), ('${uid(2)}');
    select set_config('request.jwt.claim.sub', '${uid(1)}', false);
    select save_profile('test-code', '{"name":"하나","age":21,"class_no":1,"mbti":null,"taste_ids":[1]}');
    select set_config('request.jwt.claim.sub', '${uid(2)}', false);
    select save_profile('test-code', '{"name":"둘","age":34,"class_no":2,"mbti":null,"taste_ids":[1]}');
  `);
  await old.exec(readSql("migrations/0004_age_in_profiles.sql"));
  const { rows } = await old.query("select name, age from profiles order by age");
  expect(rows).toEqual([
    { name: "하나", age: 21 },
    { name: "둘", age: 34 },
  ]);
  const table = await old.query("select to_regclass('public.profile_private') as name");
  expect(table.rows).toEqual([{ name: null }]);
  await old.close();
}, 30_000);

test("0005를 적용해도 기존 계정과 대화는 남고, 프로필을 다시 저장하면 신청할 수 있다", async () => {
  const old = new PGlite();
  await old.exec(SUPABASE_STUB);
  for (const file of ["0001_init", "0002_profile_json", "0003_check_join_code", "0004_age_in_profiles"]) {
    await old.exec(readSql(`migrations/${file}.sql`));
  }
  await old.exec(OLD_TASTE);
  await old.exec("insert into camp_settings (join_code) values ('test-code')");
  for (const n of [1, 2, 3]) {
    await old.exec(`
      insert into auth.users values ('${uid(n)}');
      select set_config('request.jwt.claim.sub', '${uid(n)}', false);
      select save_profile('test-code', '{"name":"기존","age":20,"class_no":1,"mbti":null,"taste_ids":[1]}');
      select join_taste(1);
    `);
  }
  await old.exec(readSql("migrations/0005_score_matching.sql"));
  await old.exec(readSql("seed.sql"));

  expect((await old.query("select * from messages")).rows).toHaveLength(1);
  const { rows } = await old.query("select get_my_profile() as p, my_match_status() as s");
  expect(rows[0]).toMatchObject({ p: { name: "기존", gender: null, taste_ids: [] }, s: { state: "idle" } });
  await expect(old.query("select request_match()")).rejects.toThrow("NO_PROFILE");
  await old.query(`select save_profile(null, jsonb_build_object(
    'name', '기존', 'age', 20, 'class_no', 1, 'gender', 'male', 'gender_preference', 'any',
    'preferred_mbti', '____', 'taste_ids', (select jsonb_agg(id) from (select id from tastes limit 5) t)))`);
  expect((await old.query("select request_match() as room")).rows).toEqual([{ room: null }]);
  await old.close();
}, 30_000);

test("0008은 뺀 취향만 지우고 나머지 선택은 남긴다", async () => {
  const old = new PGlite();
  await old.exec(SUPABASE_STUB);
  for (const file of ["0001_init", "0002_profile_json", "0003_check_join_code", "0004_age_in_profiles", "0005_score_matching"]) {
    await old.exec(readSql(`migrations/${file}.sql`));
  }
  await old.exec(`
    insert into tastes (category, name) values
      ('growth', '코딩/개발'), ('growth', '스터디'), ('food', '분식/야식'), ('food', '한식');
    insert into auth.users (id) values ('${uid(1)}');
    insert into profiles (id, name, age, class_no, gender, gender_preference)
      values ('${uid(1)}', '기존', 20, 1, 'male', 'any');
    insert into profile_tastes (user_id, taste_id) select '${uid(1)}', id from tastes;
  `);
  await old.exec(readSql("migrations/0008_trim_tastes.sql"));
  const { rows } = await old.query(
    "select t.name from profile_tastes pt join tastes t on t.id = pt.taste_id order by t.id",
  );
  expect(rows).toEqual([{ name: "분식" }, { name: "한식" }]);
  await old.close();
}, 30_000);

test("0010을 적용해도 기존 프로필과 대기 상태는 남고 학교만 비어 있다", async () => {
  const old = new PGlite();
  await old.exec(SUPABASE_STUB);
  for (const file of ["0001_init", "0002_profile_json", "0003_check_join_code", "0004_age_in_profiles", "0005_score_matching", "0006_three_classes", "0007_join_code_at_signup", "0008_trim_tastes", "0009_require_five_tastes"]) {
    await old.exec(readSql(`migrations/${file}.sql`));
  }
  await old.exec(readSql("seed.sql"));
  await old.exec(`
    insert into auth.users (id) values ('${uid(1)}');
    insert into profiles (id, name, age, class_no, gender, gender_preference, requested_at)
      values ('${uid(1)}', '기존', 20, 1, 'male', 'any', now());
    insert into profile_tastes (user_id, taste_id) select '${uid(1)}', id from tastes where id <= 5;
    select set_config('request.jwt.claim.sub', '${uid(1)}', false);
  `);
  await old.exec(readSql("migrations/0010_common_taste_matching.sql"));
  const { rows } = await old.query("select get_my_profile() as p, my_match_status() as s");
  expect(rows[0]).toMatchObject({
    p: { name: "기존", school: null, taste_ids: [1, 2, 3, 4, 5] },
    s: { state: "waiting", waiting_count: 1 },
  });
  await old.close();
}, 30_000);

test("0017은 술과 논알콜을 합치고 나머지 선택은 남긴다", async () => {
  const old = new PGlite();
  await old.exec(SUPABASE_STUB);
  for (const file of ["0001_init", "0002_profile_json", "0003_check_join_code", "0004_age_in_profiles", "0005_score_matching"]) {
    await old.exec(readSql(`migrations/${file}.sql`));
  }
  await old.exec("insert into tastes (category, name) values ('food', '한식'), ('food', '술(맥주·소주·위스키)'), ('food', '논알콜')");
  // 1번은 술만, 2번은 논알콜만, 3번은 둘 다 골랐다
  for (const [n, tastes] of [[1, "1, 2"], [2, "1, 3"], [3, "1, 2, 3"]] as const) {
    await old.exec(`
      insert into auth.users (id) values ('${uid(n)}');
      insert into profiles (id, name, age, class_no, gender, gender_preference)
        values ('${uid(n)}', '기존의긴이름', 40, 1, 'male', 'any');
      insert into profile_tastes (user_id, taste_id) select '${uid(n)}', id from tastes where id in (${tastes});
    `);
  }
  await old.exec(readSql("migrations/0017_profile_rules.sql"));
  const { rows } = await old.query(
    "select count(*)::int as people, t.name from profile_tastes pt join tastes t on t.id = pt.taste_id group by t.id order by t.id",
  );
  expect(rows).toEqual([{ people: 3, name: "한식" }, { people: 3, name: "술 / 논알콜" }]);
  expect((await old.query("select distinct name, age from profiles")).rows).toEqual([{ name: "기존의긴이름", age: 40 }]);
  await old.close();
}, 30_000);
