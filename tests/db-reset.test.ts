import { expect, test } from "vitest";
import { db, openRoom, readSql, setupDatabase } from "./db-helpers";

setupDatabase();

const RESET = readSql("reset_before_launch.sql");
const count = async (table: string) =>
  (await db.query<{ n: number }>(`select count(*)::int as n from ${table}`)).rows[0].n;

test("새 참여 코드를 적지 않으면 아무것도 지우지 않는다", async () => {
  await openRoom();
  await expect(db.exec(RESET)).rejects.toThrow("새 참여 코드를 먼저 적어주세요");
  expect(await count("auth.users")).toBe(9);
  expect(await count("rooms")).toBe(1);
});

test("계정과 활동 기록을 지우고, 취향과 밸런스 게임 질문은 남긴다", async () => {
  await openRoom();
  await db.exec(RESET.replace("v_new_code text := ''", "v_new_code text := 'new-code'"));
  for (const table of ["auth.users", "profiles", "profile_tastes", "rooms", "room_members", "messages"]) {
    expect(await count(table)).toBe(0);
  }
  expect(await count("tastes")).toBe(35);
  expect(await count("balance_questions")).toBe(33);
  expect((await db.query("select join_code from camp_settings")).rows).toEqual([{ join_code: "new-code" }]);
});
