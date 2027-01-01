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
    'preferred_mbti', '____', 'taste_ids', (select jsonb_agg(id) from (select id from tastes limit 3) t)))`);
  expect((await old.query("select request_match() as room")).rows).toEqual([{ room: null }]);
  await old.close();
}, 30_000);
