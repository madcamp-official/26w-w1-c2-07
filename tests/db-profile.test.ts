import { describe, expect, test } from "vitest";
import { SCHOOLS } from "@/lib/types";
import { as, db, getProfile, openRoom, save, saveJson, setSignupCode, setupDatabase, TASTES, uid } from "./db-helpers";

setupDatabase();

describe("프로필", () => {
  test("가입할 때 맞는 참여 코드를 입력하지 않은 계정은 처음 저장할 수 없다", async () => {
    for (const code of ["wrong", "", null]) {
      await setSignupCode(9, code);
      await expect(save(9)).rejects.toThrow("JOIN_CODE_NOT_VERIFIED");
    }
    await db.query("update auth.users set raw_user_meta_data = null where id = $1", [uid(9)]);
    await expect(save(9)).rejects.toThrow("JOIN_CODE_NOT_VERIFIED");
    await setSignupCode(9, "test-code");
    await save(9);
  });

  test("한 번 저장한 뒤에는 참여 코드를 확인하지 않고 수정한다", async () => {
    await setSignupCode(1, null);
    await save(1, { name: "새이름" });
    expect(await getProfile(1)).toMatchObject({ name: "새이름" });
  });

  test("취향은 정확히 5개만 저장하고, 같은 취향은 한 번만 센다", async () => {
    for (const taste_ids of [[1, 2, 3, 4], [1, 2, 3, 4, 4], [1, 2, 3, 4, 5, 6], [], null, undefined]) {
      await expect(save(1, { taste_ids })).rejects.toThrow("BAD_TASTE_COUNT");
    }
    await save(1, { taste_ids: [1, 2, 3, 4, 5, 5] });
    expect(await getProfile(1)).toMatchObject({ taste_ids: [1, 2, 3, 4, 5] });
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
});

describe("프로필 JSON", () => {
  const profile = {
    name: "새참가자",
    age: 23,
    class_no: 3,
    school: "UNIST",
    mbti: "INTP",
    gender: "female",
    gender_preference: "same",
    preferred_mbti: "E__P",
    taste_ids: [2, 9, 14, 30, 31],
  };

  test("저장한 프로필을 같은 JSON 모양으로 돌려받는다", async () => {
    await saveJson(9, profile);
    expect(await getProfile(9)).toEqual(profile);
  });

  test("프로필이 없으면 null을 돌려준다", async () => {
    expect(await getProfile(9)).toBeNull();
  });

  test("본인 MBTI는 반드시 골라야 한다", async () => {
    for (const mbti of [null, undefined]) await expect(save(1, { mbti })).rejects.toThrow("NO_MBTI");
    await expect(save(1, { mbti: "ABCD" })).rejects.toThrow(/check constraint/);
  });

  test("이름은 앞뒤 공백을 빼고 1~5자, 나이는 15~30세만 저장한다", async () => {
    await save(1, { name: " 가나다라마 ", age: 30 });
    expect(await getProfile(1)).toMatchObject({ name: "가나다라마", age: 30 });
    await save(1, { age: 15 });
    for (const name of ["가나다라마바", "  ", "", null]) await expect(save(1, { name })).rejects.toThrow("BAD_NAME");
    for (const age of [14, 31, null]) await expect(save(1, { age })).rejects.toThrow("BAD_AGE");
  });

  test("취향 목록은 35개이고 이름은 화면과 같다", async () => {
    const names = (await as<{ name: string }>(1, "select name from tastes")).map((t) => t.name);
    expect(names).toHaveLength(35);
    for (const name of ["구기종목", "아시안", "패스트푸드", "술 / 논알콜"]) expect(names).toContain(name);
  });

  test("화면의 학교 목록은 모두 저장할 수 있고, 목록에 없거나 비어 있으면 거부한다", async () => {
    expect(SCHOOLS).toHaveLength(15);
    for (const school of SCHOOLS) {
      await save(1, { school });
      expect(await getProfile(1)).toMatchObject({ school });
    }
    await expect(save(1, { school: "없는대" })).rejects.toThrow(/check constraint/);
    for (const school of [null, undefined]) await expect(save(1, { school })).rejects.toThrow("NO_SCHOOL");
  });

  test("필수 항목이 빠지거나 범위를 벗어나면 거부하고 기존 프로필을 유지한다", async () => {
    const before = await getProfile(1);
    await expect(saveJson(1, { ...profile, class_no: undefined })).rejects.toThrow(/not-null/);
    await expect(saveJson(1, { ...profile, class_no: 4 })).rejects.toThrow(/check constraint/);
    await expect(saveJson(1, { ...profile, gender: null })).rejects.toThrow(/check constraint/);
    await expect(saveJson(1, { ...profile, gender_preference: undefined })).rejects.toThrow(/check constraint/);
    await expect(saveJson(1, { ...profile, preferred_mbti: "E" })).rejects.toThrow(/check constraint/);
    expect(await getProfile(1)).toEqual(before);
  });

  test("로그인하지 않으면 프로필을 저장하거나 불러올 수 없다", async () => {
    await expect(as(null, "select get_my_profile()")).rejects.toThrow(/permission denied/);
    await expect(as(null, "select save_profile('{}'::jsonb)")).rejects.toThrow(/permission denied/);
  });
});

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
      expect(await as(8, `select * from ${table}`)).toEqual([]);
    }
    await expect(send(8, room, "침입")).rejects.toThrow(/row-level security/);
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

  test("이름, 나이, 분반, 학교, MBTI는 같은 방 사람에게만 보인다", async () => {
    await openRoom();
    expect(await as(1, "select id, name, age, class_no, school, mbti from profiles")).toHaveLength(4);
    expect(await as(8, "select id, school from profiles")).toHaveLength(1);
  });

  test("성별, 선호, 대기 여부는 다른 사람이 조회할 수 없다", async () => {
    await openRoom();
    for (const column of ["gender", "gender_preference", "preferred_mbti", "requested_at"]) {
      await expect(as(1, `select ${column} from profiles`)).rejects.toThrow(/permission denied/);
    }
    await expect(as(1, "select mbti_fit('____', null)")).rejects.toThrow(/permission denied/);
    await expect(as(1, "select try_match($1)", [uid(5)])).rejects.toThrow(/permission denied/);
  });

  test("공통 취향은 네 명이 모두 고른 것만 보여준다", async () => {
    await save(1, { taste_ids: [2, 1, 6, 11, 27] });
    await save(2, { taste_ids: [2, 1, 6, 11, 28] });
    await save(3, { taste_ids: [2, 1, 6, 12, 29] });
    await save(4, { taste_ids: [2, 13, 14, 15, 30] });
    const room = await openRoom();
    expect(await as(1, "select id from common_tastes($1)", [room])).toEqual([{ id: 2 }]);
    const [{ body }] = await as<{ body: string }>(1, "select body from messages");
    expect(body).toMatch(/^공통 취향: 러닝!/);
  });

  test("공통 취향은 그룹원에게만 보인다", async () => {
    const room = await openRoom();
    expect(await as(1, "select id from common_tastes($1)", [room])).toEqual(TASTES.map((id) => ({ id })));
    expect(await as(8, "select id from common_tastes($1)", [room])).toEqual([]);
  });

  test("DB 함수를 거치지 않고 방에 직접 들어갈 수 없다", async () => {
    const room = await openRoom();
    await expect(
      as(8, "insert into room_members (room_id, user_id) values ($1, $2)", [room, uid(8)]),
    ).rejects.toThrow(/permission denied/);
  });

  test("참여 코드는 볼 수 없고, 로그인하지 않으면 아무것도 할 수 없다", async () => {
    await expect(as(1, "select * from camp_settings")).rejects.toThrow(/permission denied/);
    await expect(as(null, "select * from profiles")).rejects.toThrow(/permission denied/);
    await expect(as(null, "select request_match()")).rejects.toThrow(/permission denied/);
  });
});
