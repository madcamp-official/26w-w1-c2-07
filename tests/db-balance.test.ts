import { describe, expect, test } from "vitest";
import { as, db, request, requestAll, setupDatabase, status, uid } from "./db-helpers";

setupDatabase();

type Question = { id: number; question: string; option_a: string; option_b: string };
const next = async (n: number | null, after: number | null = null) =>
  (await as<{ q: Question | null }>(n, "select next_balance_question($1) as q", [after]))[0].q;
const vote = async (n: number | null, id: number, choice: string | null) =>
  (await as<{ r: unknown }>(n, "select vote_balance($1, $2) as r", [id, choice]))[0].r;

describe("밸런스 게임", () => {
  test("투표하지 않은 질문을 차례로 주고, 모두 답하면 null을 준다", async () => {
    await request(1);
    expect(await next(1)).toEqual({
      id: 1,
      question: "첫 모임 메뉴를 고른다면?",
      option_a: "뜨끈한 국물",
      option_b: "바삭한 치킨",
    });
    for (let id = 1; id <= 33; id++) {
      expect((await next(1))?.id).toBe(id);
      await vote(1, id, "A");
    }
    expect(await next(1)).toBeNull();
  });

  test("넘긴 질문은 나머지 질문을 본 뒤에 다시 나온다", async () => {
    await request(1);
    expect((await next(1, 1))?.id).toBe(2);
    expect((await next(1, 33))?.id).toBe(1);
    for (let id = 2; id <= 33; id++) await vote(1, id, "A");
    expect((await next(1, 1))?.id).toBe(1);
  });

  test("매칭되어 나간 사람의 표도 계속 센다", async () => {
    await requestAll(1, 2, 3);
    expect(await vote(1, 1, "A")).toEqual({ my_choice: "A", count_a: 1, count_b: 0 });
    await vote(2, 1, "A");
    await vote(3, 1, "B");
    await request(4);
    expect((await status(1)).state).toBe("matched");
    await request(5);
    expect(await vote(5, 1, "B")).toEqual({ my_choice: "B", count_a: 2, count_b: 2 });
    expect(await vote(5, 2, "B")).toEqual({ my_choice: "B", count_a: 0, count_b: 1 }); // 질문마다 따로 센다
  });

  test("여러 번 눌러도 처음 고른 한 표만 센다", async () => {
    await request(1);
    await vote(1, 1, "A");
    expect(await vote(1, 1, "B")).toEqual({ my_choice: "A", count_a: 1, count_b: 0 });
  });

  test("대기 중인 사람만 참여할 수 있다", async () => {
    await expect(next(1)).rejects.toThrow("NOT_WAITING");
    await expect(vote(1, 1, "A")).rejects.toThrow("NOT_WAITING");
    await requestAll(1, 2, 3, 4);
    await expect(vote(1, 1, "A")).rejects.toThrow("NOT_WAITING"); // 매칭된 뒤
    await expect(next(9)).rejects.toThrow("NOT_WAITING"); // 프로필 없음
    await expect(next(null)).rejects.toThrow(/permission denied/);
    await expect(vote(null, 1, "A")).rejects.toThrow(/permission denied/);
  });

  test("없는 선택지와 없는 질문은 거부한다", async () => {
    await request(1);
    await expect(vote(1, 1, "C")).rejects.toThrow(/check constraint/);
    await expect(vote(1, 1, null)).rejects.toThrow(/not-null/);
    await expect(vote(1, 999, "A")).rejects.toThrow(/foreign key/);
  });

  test("표와 질문 테이블은 직접 조회하거나 고칠 수 없다", async () => {
    await request(1);
    await expect(as(1, "select * from balance_votes")).rejects.toThrow(/permission denied/);
    await expect(as(1, "select * from balance_questions")).rejects.toThrow(/permission denied/);
    await expect(
      as(1, "insert into balance_votes (question_id, user_id, choice) values (1, $1, 'A')", [uid(2)]),
    ).rejects.toThrow(/permission denied/);
  });

  test("계정을 삭제하면 표도 삭제된다", async () => {
    await request(1);
    await vote(1, 1, "A");
    await db.query("delete from auth.users where id = $1", [uid(1)]);
    expect((await db.query("select * from balance_votes")).rows).toEqual([]);
  });
});
