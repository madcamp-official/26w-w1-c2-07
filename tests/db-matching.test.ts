import { describe, expect, test } from "vitest";
import {
  as,
  confirm,
  db,
  openRoom,
  readSql,
  request,
  requestAll,
  save,
  setupDatabase,
  status,
  uid,
} from "./db-helpers";

setupDatabase();

describe("매칭", () => {
  test("4명이 모이기 전에는 기다리고, 4번째 신청에 바로 방이 열린다", async () => {
    expect(await requestAll(1, 2, 3)).toBeNull();
    expect(await status(1)).toMatchObject({ state: "waiting", waiting_count: 3, room_id: null });
    const room = await request(4);
    expect(room).toBeTruthy();
    for (const n of [1, 2, 3, 4]) {
      expect(await status(n)).toMatchObject({ state: "matched", waiting_count: 0, room_id: room });
    }
    const messages = await as<{ user_id: string | null; body: string }>(1, "select * from messages");
    expect(messages).toHaveLength(1);
    expect(messages[0].user_id).toBeNull();
    expect(messages[0].body).toMatch(/^공통 취향: 헬스, 러닝, 영화\/드라마, 게임, 한식!/);
  });

  test("여러 번 신청해도 한 명으로 세고, 매칭된 사람은 같은 방을 받는다", async () => {
    expect(await requestAll(1, 1, 1, 1)).toBeNull();
    expect((await status(1)).waiting_count).toBe(1);
    const room = await requestAll(2, 3, 4);
    expect(await request(1)).toBe(room);
  });

  test("5번째 사람은 열린 방에 들어가지 않고 기다린다", async () => {
    await openRoom();
    expect(await request(5)).toBeNull();
    expect(await status(5)).toMatchObject({ state: "waiting", waiting_count: 1 });
  });

  const removeTaste = (n: number) =>
    db.query("delete from profile_tastes where user_id = $1 and taste_id = 1", [uid(n)]);

  test("취향이 5개가 아니면 신청할 수 없고, 다시 5개를 고르면 신청할 수 있다", async () => {
    await requestAll(1, 2, 3);
    await removeTaste(4);
    await expect(request(4)).rejects.toThrow("BAD_TASTE_COUNT");
    expect(await status(4)).toMatchObject({ state: "idle", waiting_count: 3 });
    await save(4);
    expect(await request(4)).toBeTruthy();
  });

  test("0009는 취향이 5개가 아닌 대기자만 대기를 푼다", async () => {
    await requestAll(1, 2);
    await removeTaste(1);
    // 함수는 0010에서 다시 바뀌었으므로 대기를 푸는 부분만 실행한다.
    const sql = readSql("migrations/0009_require_five_tastes.sql");
    await db.exec(sql.slice(sql.indexOf("update profiles p set")));
    expect(await status(1)).toMatchObject({ state: "idle", waiting_count: 1 });
    expect((await status(2)).state).toBe("waiting");
  });

  test("취소한 사람은 매칭하지 않는다", async () => {
    await requestAll(1, 2, 3);
    await as(1, "select cancel_match()");
    expect(await request(4)).toBeNull();
    expect(await status(1)).toMatchObject({ state: "idle", waiting_count: 3 });
  });

  test("취향 1개만 4명 모두 같아도 매칭한다", async () => {
    for (const n of [1, 2, 3, 4]) await save(n, { taste_ids: [1, 4 * n, 4 * n + 1, 4 * n + 2, 4 * n + 3] });
    expect(await requestAll(1, 2, 3, 4)).toBeTruthy();
  });

  test("두 사람씩은 모두 겹쳐도 4명 공통 취향이 없으면 기다리고, 생기면 매칭한다", async () => {
    await save(1, { taste_ids: [1, 2, 3, 4, 5] });
    await save(2, { taste_ids: [1, 2, 3, 4, 6] });
    await save(3, { taste_ids: [1, 2, 3, 5, 6] });
    await save(4, { taste_ids: [4, 5, 6, 7, 8] });
    expect(await requestAll(1, 2, 3, 4)).toBeNull();
    await save(4, { taste_ids: [1, 5, 6, 7, 8] }); // 대기 중 수정하면 다시 검사한다
    expect((await status(1)).state).toBe("matched");
  });

  describe("우선순위", () => {
    // 1~3번은 취향 1, 4~6번은 취향 2가 같고 나머지는 겹치지 않는다. 8번은 둘 다 골라 어느 쪽과도 묶일 수 있다.
    const first = [1, 2, 3];
    const second = [4, 5, 6];
    const own = (n: number) => [0, 1, 2, 3].map((i) => 2 + 4 * n + i); // 6~29
    async function expectMatched(
      team: number[],
      firstOver: (n: number) => Record<string, unknown>,
      secondOver: (n: number) => Record<string, unknown>,
    ) {
      for (const n of first) await save(n, { taste_ids: [1, ...own(n)], ...firstOver(n) });
      for (const n of second) await save(n, { taste_ids: [2, ...own(n)], ...secondOver(n) });
      await save(7, { taste_ids: [4, 5, 17, 34, 35] }); // 아무 팀과도 묶이지 않는다 (17은 3번만 고른다)
      await save(8, { taste_ids: [1, 2, 3, 4, 5] });
      expect(await requestAll(1, 2, 3, 4, 5, 6, 7)).toBeNull();
      const room = await request(8);
      expect(room).toBeTruthy();
      const rows = await as<{ user_id: string }>(8, "select user_id from room_members order by user_id");
      expect(rows.map((r) => r.user_id)).toEqual([...team, 8].map(uid));
      expect((await status(7)).waiting_count).toBe(4);
    }
    const none = () => ({});
    const classes = (n: number) => ({ class_no: (n % 3) + 1 });
    const schools = (n: number) => ({ school: ["DGIST", "UNIST", "GIST"][n % 3] });
    const mbti = () => ({ mbti: "ENFP", preferred_mbti: "ENFP" });

    test("1순위: 4명 공통 취향이 많은 쪽 (두 사람씩 겹치는 수가 적어도)", () =>
      expectMatched(
        second,
        () => ({ taste_ids: [1, 30, 31, 32, 33] }),
        (n) => ({ taste_ids: [2, 3, ...own(n).slice(0, 3)] }),
      ));

    test("2순위: 두 사람씩 겹치는 취향이 많은 쪽 (분반, 학교, MBTI보다 먼저)", () =>
      expectMatched(
        second,
        (n) => ({ ...classes(n), ...schools(n), ...mbti() }),
        (n) => ({ taste_ids: [2, 30, ...own(n).slice(0, 3)] }),
      ));

    test("3순위: 분반이 다양한 쪽 (학교, MBTI보다 먼저)", () =>
      expectMatched(second, (n) => ({ ...schools(n), ...mbti() }), classes));

    test("4순위: 학교가 다양한 쪽 (MBTI보다 먼저)", () => expectMatched(second, mbti, schools));

    test("5순위: 서로 바라는 MBTI에 맞는 쪽", () => expectMatched(second, none, mbti));

    test("모두 같으면 먼저 신청한 쪽", () => expectMatched(first, none, none));
  });

  const clearSchool = (n: number) => db.query("update profiles set school = null where id = $1", [uid(n)]);

  test("학교가 없는 이전 프로필은 신청할 수 없고, 학교를 저장하면 신청할 수 있다", async () => {
    await clearSchool(1);
    await expect(request(1)).rejects.toThrow("NO_SCHOOL");
    expect((await status(1)).state).toBe("idle");
    await save(1);
    await request(1);
    expect((await status(1)).state).toBe("waiting");
  });

  test("학교를 받기 전부터 기다리던 사람도 매칭한다", async () => {
    await requestAll(1, 2, 3);
    await clearSchool(1);
    expect(await request(4)).toBeTruthy();
    expect((await status(1)).state).toBe("matched");
  });

  test("MBTI를 모름으로 저장한 이전 프로필은 신청할 수 없고, 고르면 신청할 수 있다", async () => {
    await db.query("update profiles set mbti = null where id = $1", [uid(1)]);
    await expect(request(1)).rejects.toThrow("NO_MBTI");
    expect((await status(1)).state).toBe("idle");
    await save(1);
    await request(1);
    expect((await status(1)).state).toBe("waiting");
  });

  test("규칙이 바뀌기 전부터 기다리던 사람도 매칭한다", async () => {
    await requestAll(1, 2, 3);
    await db.query("update profiles set name = '아주긴이름이다', age = 40, mbti = null where id = $1", [uid(1)]);
    expect(await request(4)).toBeTruthy();
  });

  test("성별 조건에 맞는 조합만 고른다", async () => {
    // 1, 2번은 먼저 신청했지만 동성만 원한다
    for (const n of [1, 2]) await save(n, { gender_preference: "same" });
    await save(3, { gender: "female" });
    await save(4, { gender: "female" });
    await save(5, { gender: "female" });
    await requestAll(1, 2, 3, 4, 5);
    await request(6);
    expect((await status(6)).state).toBe("matched");
    expect((await status(1)).state).toBe("waiting");
    expect((await status(3)).state).toBe("matched");
  });

  test("한 명이라도 동성만 원하면 다른 성별과 묶지 않는다", async () => {
    await save(1, { gender_preference: "same" });
    await save(4, { gender: "female" });
    expect(await requestAll(1, 2, 3, 4)).toBeNull();
    expect(await request(5)).toBeTruthy(); // 남자 4명이 되거나, 1번을 뺀 혼성 4명이 된다
    expect((await status(1)).waiting_count).toBe(1);
  });

  test("프로필이 없으면 신청할 수 없다", async () => {
    await expect(request(9)).rejects.toThrow("NO_PROFILE");
  });
});

describe("모임 확인", () => {
  test("확인한 사람만 나가고, 남은 사람은 같은 방에서 계속 대화한다", async () => {
    const room = await openRoom();
    await db.query("update room_members set met_at = now() where room_id = $1 and user_id = $2", [room, uid(2)]);
    await as(1, "insert into messages (room_id, body) values ($1, '안녕하세요')", [room]);
    expect(await confirm(1, room)).toBe(true);
    expect(await confirm(1, room)).toBe(true); // 재시도해도 알림은 한 번만 보낸다.
    expect(await status(1)).toEqual({ state: "idle", waiting_count: 0, room_id: null });
    expect(await status(2)).toMatchObject({ state: "matched", room_id: room });
    expect(await confirm(2, room)).toBe(true);
    for (const table of ["rooms", "room_members", "messages"]) {
      expect(await as(1, `select * from ${table}`)).toEqual([]);
    }
    expect(await as(1, "select id from profiles")).toEqual([{ id: uid(1) }]);
    expect(await as(1, "select * from common_tastes($1)", [room])).toEqual([]);
    await expect(as(1, "insert into messages (room_id, body) values ($1, '또 만나요')", [room])).rejects.toThrow(
      /row-level security/,
    );
    expect(await status(3)).toMatchObject({ state: "matched", room_id: room });
    expect(await as(3, "select user_id from room_members order by user_id")).toEqual([{ user_id: uid(3) }, { user_id: uid(4) }]);
    expect(await as(3, "select body from messages order by id")).toEqual([
      { body: expect.stringMatching(/^공통 취향:/) },
      { body: "안녕하세요" },
      { body: "참가자1님이 만남을 완료하고 그룹에서 나갔어요." },
      { body: "참가자2님이 만남을 완료하고 그룹에서 나갔어요." },
    ]);
    await as(3, "insert into messages (room_id, body) values ($1, '계속 대화해요')", [room]);
    expect(await as(4, "select body from messages order by id desc limit 1")).toEqual([{ body: "계속 대화해요" }]);
  });

  test("해제된 방의 데이터는 지우지 않는다", async () => {
    const room = await openRoom();
    await as(1, "insert into messages (room_id, body) values ($1, '안녕하세요')", [room]);
    for (const n of [1, 2]) await confirm(n, room);
    const count = async (table: string) =>
      (await db.query(`select 1 from ${table} where room_id = $1`, [room])).rows.length;
    expect(await count("room_members")).toBe(4);
    expect(await count("messages")).toBe(4); // 공통 취향, 대화, 두 사람의 퇴장 안내
  });

  test("해제된 뒤 새 그룹에 들어가면 새 방만 보인다", async () => {
    const old = await openRoom();
    await confirm(1, old);
    const next = await requestAll(1, 5, 6, 7);
    expect(next).toBeTruthy();
    expect(await as(1, "select id from rooms")).toEqual([{ id: next }]);
    const people = await as<{ id: string }>(1, "select id from profiles order by id");
    expect(people.map((p) => p.id)).toEqual([1, 5, 6, 7].map(uid));
    expect(await status(2)).toMatchObject({ state: "matched", room_id: old });
  });

  test("방금 만난 4명은 그대로 다시 매칭하지 않지만, 한 명이라도 바뀌면 매칭한다", async () => {
    const room = await openRoom();
    for (const n of [1, 2, 3, 4]) await confirm(n, room);
    expect(await requestAll(1, 2, 3, 4)).toBeNull();
    const next = await request(5);
    expect(next).toBeTruthy();
    expect(next).not.toBe(room);
  });

  test("그룹원이 아니면 확인할 수 없다", async () => {
    const room = await openRoom();
    await expect(confirm(5, room)).rejects.toThrow("NOT_ROOM_MEMBER");
  });
});
