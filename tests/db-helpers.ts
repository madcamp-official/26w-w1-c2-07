import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, beforeEach } from "vitest";

// Supabase가 기본으로 제공하는 역할, 계정 테이블, 함수를 흉내 낸다.
export const SUPABASE_STUB = `
  create role anon; create role authenticated; create schema auth;
  create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  create publication supabase_realtime;
`;
// seed.sql의 취향 번호: 1~6 운동, 7~11 문화, 12~17 실내, 18~22 관람, 23~26 자기계발, 27~36 음식
export const TASTES = [1, 2, 7, 12, 27];
// 0005 이전의 취향 목록
export const OLD_TASTE = "insert into tastes (category, name) values ('hobby', '운동');";

export let db: PGlite;
export const readSql = (path: string) =>
  readFileSync(new URL(`../supabase/${path}`, import.meta.url), "utf8");
export const uid = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;

// n번 사용자로 실행한다. null이면 로그인하지 않은 상태.
export async function as<T = Record<string, unknown>>(n: number | null, sql: string, params: unknown[] = []) {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [n ? uid(n) : ""]);
  await db.exec(`set role ${n ? "authenticated" : "anon"}`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec("reset role");
  }
}
export const saveJson = (n: number, profile: Record<string, unknown>) =>
  as(n, "select save_profile($1::jsonb)", [JSON.stringify(profile)]);
// 가입할 때 입력한 참여 코드를 바꾼다.
export const setSignupCode = (n: number, code: string | null) =>
  db.query("update auth.users set raw_user_meta_data = jsonb_build_object('join_code', $2::text) where id = $1", [
    uid(n),
    code,
  ]);
export const getProfile = async (n: number) =>
  (await as<{ profile: unknown }>(n, "select get_my_profile() as profile"))[0].profile;
export const save = (n: number, over: Record<string, unknown> = {}) =>
  saveJson(
    n,
    {
      name: `참가자${n}`,
      age: 20,
      class_no: 1,
      school: "KAIST",
      mbti: "ENFP",
      gender: "male",
      gender_preference: "any",
      preferred_mbti: "____",
      taste_ids: TASTES,
      ...over,
    },
  );
export const request = async (n: number) =>
  (await as<{ room: string | null }>(n, "select request_match() as room"))[0].room;
export async function requestAll(...people: number[]) {
  let room: string | null = null;
  for (const n of people) room = await request(n);
  return room;
}
export const openRoom = async () => (await requestAll(1, 2, 3, 4))!;
export type Status = { state: string; waiting_count: number; room_id: string | null };
export const status = async (n: number) =>
  (await as<{ s: Status }>(n, "select my_match_status() as s"))[0].s;
export const confirm = async (n: number, room: string) =>
  (await as<{ closed: boolean }>(n, "select confirm_meeting($1) as closed", [room]))[0].closed;

// 이 함수를 부른 테스트 파일마다 DB를 하나씩 띄운다.
export function setupDatabase() {
  beforeAll(async () => {
    db = new PGlite();
    await db.exec(SUPABASE_STUB);
    await db.exec(readSql("migrations/0001_init.sql"));
    await db.exec(readSql("migrations/0002_profile_json.sql"));
    await db.exec(readSql("migrations/0003_check_join_code.sql"));
    await db.exec(readSql("migrations/0004_age_in_profiles.sql"));
    await db.exec(readSql("migrations/0005_score_matching.sql"));
    await db.exec(readSql("migrations/0006_three_classes.sql"));
    await db.exec(readSql("migrations/0007_join_code_at_signup.sql"));
    await db.exec(readSql("migrations/0008_trim_tastes.sql"));
    await db.exec(readSql("migrations/0009_require_five_tastes.sql"));
    await db.exec(readSql("migrations/0010_common_taste_matching.sql"));
    await db.exec(readSql("migrations/0011_balance_game.sql"));
    await db.exec(readSql("migrations/0012_appointments.sql"));
    await db.exec(readSql("migrations/0013_settlements.sql"));
    await db.exec(readSql("migrations/0014_ladder_game.sql"));
    await db.exec(readSql("migrations/0015_ladder_items.sql"));
    await db.exec(readSql("migrations/0016_hide_closed_rooms.sql"));
    await db.exec(readSql("migrations/0017_profile_rules.sql"));
    await db.exec(readSql("migrations/0018_balance_questions.sql"));
    await db.exec(readSql("migrations/0019_individual_meeting_leave.sql"));
    await db.exec(readSql("seed.sql"));
    await db.exec("insert into camp_settings (join_code) values ('test-code')");
  }, 60_000);

  beforeEach(async () => {
    await db.exec("truncate auth.users, rooms cascade");
    for (let n = 1; n <= 9; n++) {
      await db.query("insert into auth.users (id) values ($1)", [uid(n)]);
      await setSignupCode(n, "test-code");
    }
    for (let n = 1; n <= 8; n++) await save(n); // 9번은 프로필이 없다
  });
}
