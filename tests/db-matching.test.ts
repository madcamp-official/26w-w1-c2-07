import { describe, expect, test } from "vitest";
import {
  as,
  confirm,
  db,
  openRoom,
  readSql,
  request,
  requestAll,
  roomScore,
  save,
  score,
  setupDatabase,
  status,
  uid,
} from "./db-helpers";

setupDatabase();

describe("두 사람의 점수", () => {
  test("문서의 계산 예시와 같다", async () => {
    await save(1, { taste_ids: [1, 2, 7, 12, 29], mbti: "INFP", preferred_mbti: "E_F_" });
    await save(2, { taste_ids: [1, 2, 7, 12, 30], mbti: "ENTP", preferred_mbti: "___P" });
    await save(3, { taste_ids: [1, 3, 8, 12, 30], mbti: "ENTP", preferred_mbti: "___P", class_no: 2 });
    expect(await score(1, 2)).toBeCloseTo(65.75);
    expect(await score(1, 3)).toBeCloseTo(59.75);
    expect(await score(3, 1)).toBeCloseTo(59.75);
  });

  test("취향이 전혀 겹치지 않으면 분반과 MBTI 점수만 남는다", async () => {
    await save(2, { taste_ids: [18, 19, 23, 24, 25], class_no: 2 });
    expect(await score(1, 2)).toBeCloseTo(22.5);
  });

  test("선호를 골랐는데 상대 MBTI를 모르면 중간 점수다", async () => {
    await save(1, { preferred_mbti: "ENFP" });
    expect(await score(1, 2)).toBeCloseTo(77.5);
  });

  test("성별이 다르면 둘 다 상관없음일 때만 연결한다", async () => {
    await save(2, { gender: "female" });
    expect(await score(1, 2)).not.toBeNull();
    await save(1, { gender_preference: "same" });
    expect(await score(1, 2)).toBeNull();
    expect(await score(2, 1)).toBeNull();
    expect(await score(1, 3)).not.toBeNull();
  });
});

describe("매칭", () => {
  // 1~4번끼리 3개 또는 2개가 겹치고 대분류는 같은 취향
  const share3 = (n: number) => [1, 7, 27, 2 + n, 27 + n];
  const share2 = (n: number) => [1, 27, 2 + n, 27 + n, 31 + n];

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
    await db.exec(readSql("migrations/0009_require_five_tastes.sql"));
    expect(await status(1)).toMatchObject({ state: "idle", waiting_count: 1 });
    expect((await status(2)).state).toBe("waiting");
  });

  test("취소한 사람은 매칭하지 않는다", async () => {
    await requestAll(1, 2, 3);
    await as(1, "select cancel_match()");
    expect(await request(4)).toBeNull();
    expect(await status(1)).toMatchObject({ state: "idle", waiting_count: 3 });
  });

  test("기준치 55점: 모두 같은 분반에 3개씩 겹치면 51.5점으로 대기한다", async () => {
    for (const n of [1, 2, 3, 4]) await save(n, { taste_ids: share3(n) });
    expect(await requestAll(1, 2, 3, 4)).toBeNull();
    await save(1, { taste_ids: share3(1), class_no: 2 }); // 대기 중 수정하면 다시 검사한다
    expect((await status(1)).state).toBe("matched");
    expect(await roomScore()).toBeCloseTo(60.5, 2);
  });

  test("기준치 55점: 두 분반 2명씩은 2개 겹치면 대기, 3개 겹치면 64.83점으로 매칭한다", async () => {
    for (const n of [1, 2, 3, 4]) await save(n, { taste_ids: share2(n), class_no: n <= 2 ? 1 : 2 });
    expect(await requestAll(1, 2, 3, 4)).toBeNull();
    for (const n of [1, 2, 3, 4]) await as(n, "select cancel_match()");
    for (const n of [1, 2, 3, 4]) await save(n, { taste_ids: share3(n), class_no: n <= 2 ? 1 : 2 });
    expect(await requestAll(1, 2, 3, 4)).toBeTruthy();
    expect(await roomScore()).toBeCloseTo(64.83, 2);
  });

  test("기준치 55점: 세 분반에서 2·1·1명은 2개 겹치면 대기, 3개 겹치면 67.17점으로 매칭한다", async () => {
    const classNo = (n: number) => (n % 3) + 1;
    for (const n of [1, 2, 3, 4]) await save(n, { taste_ids: share2(n), class_no: classNo(n) });
    expect(await requestAll(1, 2, 3, 4)).toBeNull();
    for (const n of [1, 2, 3, 4]) await as(n, "select cancel_match()");
    for (const n of [1, 2, 3, 4]) await save(n, { taste_ids: share3(n), class_no: classNo(n) });
    expect(await requestAll(1, 2, 3, 4)).toBeTruthy();
    expect(await roomScore()).toBeCloseTo(67.17, 2);
  });

  test("7명이 기다리다가 1명이 들어오면 그 사람과 가장 잘 맞는 4명만 매칭된다", async () => {
    for (const n of [1, 2, 3]) await save(n, { taste_ids: share3(n) });
    for (const n of [4, 5, 6, 7]) await save(n, { taste_ids: [1, 7, 27, 4 + n, 9 + n] });
    expect(await requestAll(1, 2, 3, 4, 5, 6, 7)).toBeNull();
    expect((await status(1)).waiting_count).toBe(7);

    await save(8, { taste_ids: share3(1), class_no: 2 }); // 1번과 취향이 모두 같다
    const room = await request(8);
    expect(room).toBeTruthy();
    expect(await as(8, "select * from room_members")).toHaveLength(4);
    expect(await status(8)).toMatchObject({ state: "matched", waiting_count: 4, room_id: room });
    expect(await status(1)).toMatchObject({ state: "matched", room_id: room });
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
  test("2명째 확인에 그룹이 해제되고 대화는 읽기만 할 수 있다", async () => {
    const room = await openRoom();
    expect(await confirm(1, room)).toBe(false);
    expect(await confirm(1, room)).toBe(false); // 같은 사람은 한 번만 센다
    expect((await status(1)).state).toBe("matched");
    expect(await confirm(2, room)).toBe(true);
    expect(await status(3)).toMatchObject({ state: "idle", room_id: null, last_room_id: room });
    expect(await as(3, "select * from messages")).toHaveLength(3);
    await expect(as(3, "insert into messages (room_id, body) values ($1, '또 만나요')", [room])).rejects.toThrow(
      /row-level security/,
    );
  });

  test("방금 만난 4명은 그대로 다시 매칭하지 않지만, 한 명이라도 바뀌면 매칭한다", async () => {
    const room = await openRoom();
    await confirm(1, room);
    await confirm(2, room);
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
