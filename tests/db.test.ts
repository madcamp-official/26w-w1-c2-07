import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, beforeEach, describe, expect, test } from "vitest";

// Supabase가 기본으로 제공하는 역할, 계정 테이블, 함수를 흉내 낸다.
const SUPABASE_STUB = `
  create role anon; create role authenticated; create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  create publication supabase_realtime;
`;
const SPORTS = 1;
const GAME = 2;
const MUSIC = 3;

let db: PGlite;
const readSql = (path: string) =>
  readFileSync(new URL(`../supabase/${path}`, import.meta.url), "utf8");
const uid = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;

// n번 사용자로 실행한다. null이면 로그인하지 않은 상태.
async function as<T = Record<string, unknown>>(n: number | null, sql: string, params: unknown[] = []) {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [n ? uid(n) : ""]);
  await db.exec(`set role ${n ? "authenticated" : "anon"}`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec("reset role");
  }
}
const saveJson = (n: number, profile: Record<string, unknown>, code: string | null = null) =>
  as(n, "select save_profile($1, $2::jsonb)", [code, JSON.stringify(profile)]);
const getProfile = async (n: number) =>
  (await as<{ profile: unknown }>(n, "select get_my_profile() as profile"))[0].profile;
const save = (n: number, tastes = [SPORTS, GAME], code: string | null = "test-code", name = `참가자${n}`) =>
  saveJson(n, { name, age: 20, class_no: 1, mbti: "ENFP", taste_ids: tastes }, code);
const join = async (n: number, taste = SPORTS) =>
  (await as<{ room: string | null }>(n, "select join_taste($1) as room", [taste]))[0].room;
const status = (n: number) =>
  as<{ taste_id: number; state: string; waiting_count: number; room_id: string | null }>(
    n,
    "select * from my_taste_status()",
  );
const roomSizes = async () =>
  (
    await db.query<{ size: number }>(
      "select count(*)::int as size from room_members group by room_id order by size desc",
    )
  ).rows.map((row) => row.size);
async function openRoom() {
  await join(1);
  await join(2);
  return (await join(3))!;
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STUB);
  await db.exec(readSql("migrations/0001_init.sql"));
  await db.exec(readSql("migrations/0002_profile_json.sql"));
  await db.exec(readSql("migrations/0003_check_join_code.sql"));
  await db.exec(readSql("migrations/0004_age_in_profiles.sql"));
  await db.exec(readSql("seed.sql"));
  await db.exec("insert into camp_settings (join_code) values ('test-code')");
}, 60_000);

beforeEach(async () => {
  await db.exec("truncate auth.users, rooms cascade");
  for (let n = 1; n <= 15; n++) await db.query("insert into auth.users values ($1)", [uid(n)]);
  for (let n = 1; n <= 14; n++) await save(n); // 15번은 프로필이 없다
});

describe("매칭", () => {
  test("3명이 모이기 전에는 방을 만들지 않는다", async () => {
    expect(await join(1)).toBeNull();
    expect(await join(2)).toBeNull();
    expect(await roomSizes()).toEqual([]);
  });

  test("같은 사람이 두 번 신청해도 한 명으로 센다", async () => {
    await join(1);
    await join(1);
    expect(await join(1)).toBeNull();
    expect((await status(1))[0]).toMatchObject({ state: "waiting", waiting_count: 1 });
  });

  test("3번째 신청에 방이 열리고 공통 취향이 첫 메시지로 나온다", async () => {
    const room = await openRoom();
    expect(room).toBeTruthy();
    expect(await roomSizes()).toEqual([3]);
    const messages = await as<{ user_id: string | null; body: string }>(1, "select * from messages order by id");
    expect(messages).toHaveLength(1);
    expect(messages[0].user_id).toBeNull();
    expect(messages[0].body).toMatch(/^공통 취향: 운동!/);
  });

  test("4~6번째는 같은 방에 들어가고, 이미 들어간 사람은 같은 방을 받는다", async () => {
    const room = await openRoom();
    for (const n of [4, 5, 6]) expect(await join(n)).toBe(room);
    expect(await join(1)).toBe(room);
    expect(await roomSizes()).toEqual([6]);
  });

  test("6명을 넘으면 기다렸다가 3명이 모일 때 새 방을 연다", async () => {
    const room = await openRoom();
    for (const n of [4, 5, 6]) await join(n);
    expect(await join(7)).toBeNull();
    expect(await join(8)).toBeNull();
    const second = await join(9);
    expect(second).toBeTruthy();
    expect(second).not.toBe(room);
    expect(await roomSizes()).toEqual([6, 3]);
  });

  test("14명이 신청하면 6명, 6명으로 나뉘고 2명은 대기한다", async () => {
    for (let n = 1; n <= 14; n++) await join(n);
    expect(await roomSizes()).toEqual([6, 6]);
    expect((await status(14))[0]).toMatchObject({ state: "waiting", waiting_count: 2 });
  });

  test("취소한 사람은 인원에 포함하지 않는다", async () => {
    await join(1);
    await join(2);
    await as(1, "select cancel_taste($1)", [SPORTS]);
    expect(await join(3)).toBeNull();
    expect((await status(1))[0].state).toBe("idle");
  });

  test("취향마다 따로 매칭한다", async () => {
    const room = await openRoom();
    await join(1, GAME);
    const rows = await status(1);
    expect(rows[0]).toMatchObject({ taste_id: SPORTS, state: "matched", room_id: room });
    expect(rows[1]).toMatchObject({ taste_id: GAME, state: "waiting", room_id: null });
  });

  test("프로필에 없는 취향은 신청할 수 없다", async () => {
    await expect(join(1, MUSIC)).rejects.toThrow("TASTE_NOT_IN_PROFILE");
  });
});

describe("프로필", () => {
  test("참여 코드가 틀리면 처음 저장할 수 없다", async () => {
    await expect(save(15, [SPORTS], "wrong")).rejects.toThrow("BAD_JOIN_CODE");
    await expect(save(15, [SPORTS], null)).rejects.toThrow("BAD_JOIN_CODE");
  });

  test("한 번 저장한 뒤에는 참여 코드 없이 수정한다", async () => {
    await save(1, [SPORTS], null, "새이름");
    const rows = await as<{ name: string }>(1, "select name from profiles where id = $1", [uid(1)]);
    expect(rows[0].name).toBe("새이름");
  });

  test("취향을 하나 이상 골라야 한다", async () => {
    await expect(save(1, [])).rejects.toThrow("NO_TASTE");
  });

  test("취향을 빼면 그 취향의 대기도 취소된다", async () => {
    await join(1, GAME);
    await save(1, [SPORTS]);
    await save(1, [SPORTS, GAME]);
    expect((await status(1))[1]).toMatchObject({ taste_id: GAME, state: "idle", waiting_count: 0 });
  });
});

describe("가입 화면의 참여 코드 확인", () => {
  const check = async (code: string | null) =>
    (await as<{ ok: boolean }>(null, "select check_join_code($1) as ok", [code]))[0].ok;

  test("로그인하기 전에도 코드가 맞는지 알 수 있다", async () => {
    expect(await check("test-code")).toBe(true);
    expect(await check("wrong")).toBe(false);
  });

  test("빈 값과 null은 틀린 코드로 처리한다", async () => {
    expect(await check("")).toBe(false);
    expect(await check(null)).toBe(false);
  });

  test("가입 화면을 건너뛰어도 프로필을 저장할 때 다시 막는다", async () => {
    await expect(save(15, [SPORTS], "wrong")).rejects.toThrow("BAD_JOIN_CODE");
  });
});

describe("프로필 JSON", () => {
  const profile = { name: "새참가자", age: 23, class_no: 3, mbti: "INTP", taste_ids: [GAME, MUSIC] };

  test("저장한 프로필을 같은 JSON 모양으로 돌려받는다", async () => {
    await saveJson(15, profile, "test-code");
    expect(await getProfile(15)).toEqual(profile);
  });

  test("프로필이 없으면 null을 돌려준다", async () => {
    expect(await getProfile(15)).toBeNull();
  });

  test("MBTI를 몰라도 저장할 수 있다", async () => {
    await saveJson(15, { ...profile, mbti: null }, "test-code");
    expect(await getProfile(15)).toMatchObject({ mbti: null });
  });

  test("취향 목록이 없거나 null이면 거부한다", async () => {
    await expect(saveJson(1, { ...profile, taste_ids: undefined })).rejects.toThrow("NO_TASTE");
    await expect(saveJson(1, { ...profile, taste_ids: null })).rejects.toThrow("NO_TASTE");
  });

  test("필수 항목이 빠지거나 범위를 벗어나면 거부하고 기존 프로필을 유지한다", async () => {
    const before = await getProfile(1);
    await expect(saveJson(1, { ...profile, class_no: undefined })).rejects.toThrow(/not-null/);
    await expect(saveJson(1, { ...profile, class_no: 11 })).rejects.toThrow(/check constraint/);
    await expect(saveJson(1, { ...profile, name: "  " })).rejects.toThrow(/check constraint/);
    await expect(saveJson(1, { ...profile, age: 5 })).rejects.toThrow(/check constraint/);
    expect(await getProfile(1)).toEqual(before);
  });

  test("로그인하지 않으면 프로필을 저장하거나 불러올 수 없다", async () => {
    await expect(as(null, "select get_my_profile()")).rejects.toThrow(/permission denied/);
    await expect(as(null, "select save_profile('test-code', '{}'::jsonb)")).rejects.toThrow(/permission denied/);
  });

  test("0002를 적용해도 기존 프로필은 남고 학번만 사라진다", async () => {
    const old = new PGlite();
    await old.exec(SUPABASE_STUB);
    await old.exec(readSql("migrations/0001_init.sql"));
    await old.exec(readSql("seed.sql"));
    await old.exec(`
      insert into camp_settings (join_code) values ('test-code');
      insert into auth.users values ('${uid(1)}');
      select set_config('request.jwt.claim.sub', '${uid(1)}', false);
      select save_profile('test-code', '기존', '20260001', 20, 1, 'ENFP', '{1}');
    `);
    await old.exec(readSql("migrations/0002_profile_json.sql"));
    const { rows } = await old.query("select get_my_profile() as profile");
    expect(rows).toEqual([
      { profile: { name: "기존", age: 20, class_no: 1, mbti: "ENFP", taste_ids: [SPORTS] } },
    ]);
    const columns = await old.query("select * from information_schema.columns where column_name = 'student_no'");
    expect(columns.rows).toEqual([]);
    await old.close();
  }, 30_000);
});

test("0004를 적용해도 기존 나이가 profiles에 그대로 남는다", async () => {
  const old = new PGlite();
  await old.exec(SUPABASE_STUB);
  for (const file of ["0001_init", "0002_profile_json", "0003_check_join_code"]) {
    await old.exec(readSql(`migrations/${file}.sql`));
  }
  await old.exec(readSql("seed.sql"));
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

describe("권한", () => {
  const send = (n: number, room: string, body: string) =>
    as(n, "insert into messages (room_id, body) values ($1, $2)", [room, body]);

  test("그룹원은 메시지를 보내고 읽는다", async () => {
    const room = await openRoom();
    await send(1, room, "안녕하세요");
    const rows = await as<{ user_id: string; body: string }>(2, "select * from messages order by id");
    expect(rows.at(-1)).toMatchObject({ user_id: uid(1), body: "안녕하세요" });
  });

  test("그룹원이 아니면 방과 메시지를 볼 수도 쓸 수도 없다", async () => {
    const room = await openRoom();
    for (const table of ["rooms", "room_members", "messages"]) {
      expect(await as(7, `select * from ${table}`)).toEqual([]);
    }
    await expect(send(7, room, "침입")).rejects.toThrow(/row-level security/);
  });

  test("다른 사람 이름으로 메시지를 보낼 수 없다", async () => {
    const room = await openRoom();
    await expect(
      as(1, "insert into messages (room_id, user_id, body) values ($1, $2, '사칭')", [room, uid(2)]),
    ).rejects.toThrow(/permission denied/);
  });

  test("빈 메시지와 500자를 넘는 메시지는 거부한다", async () => {
    const room = await openRoom();
    await expect(send(1, room, "   ")).rejects.toThrow(/check constraint/);
    await expect(send(1, room, "가".repeat(501))).rejects.toThrow(/check constraint/);
  });

  test("이름은 같은 방 사람에게만, 나이는 본인에게만 보인다", async () => {
    await openRoom();
    expect(await as(1, "select id from profiles")).toHaveLength(3);
    expect(await as(7, "select id from profiles")).toHaveLength(1);
    await expect(as(1, "select age from profiles")).rejects.toThrow(/permission denied/);
    expect(await getProfile(1)).toMatchObject({ age: 20 });
  });

  test("DB 함수를 거치지 않고 방에 직접 들어갈 수 없다", async () => {
    const room = await openRoom();
    await expect(
      as(7, "insert into room_members (room_id, user_id) values ($1, $2)", [room, uid(7)]),
    ).rejects.toThrow(/permission denied/);
  });

  test("참여 코드는 볼 수 없고, 로그인하지 않으면 아무것도 할 수 없다", async () => {
    await expect(as(1, "select * from camp_settings")).rejects.toThrow(/permission denied/);
    await expect(as(null, "select * from profiles")).rejects.toThrow(/permission denied/);
    await expect(as(null, "select join_taste(1)")).rejects.toThrow(/permission denied/);
  });
});
