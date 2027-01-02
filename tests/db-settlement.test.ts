import { describe, expect, test } from "vitest";
import { as, confirm, db, openRoom, request, setupDatabase, uid } from "./db-helpers";

setupDatabase();

const create = async (n: number | null, room: string, title: string | null = "저녁 식사", total: number | null = 48000) =>
  (await as<{ id: number }>(n, "select create_settlement($1, $2, $3) as id", [room, title, total]))[0].id;
const pay = async (n: number | null, id: number, from: number) =>
  (await as<{ done: boolean }>(n, "select confirm_payment($1, $2) as done", [id, uid(from)]))[0].done;
const settlements = (n: number | null) => as(n, "select * from settlements order by id");
const unpaid = async (n: number) =>
  (await as<{ user_id: string }>(n, "select user_id from settlement_shares where paid_at is null order by user_id")).map(
    (r) => r.user_id,
  );
const systemMessages = async (n: number) =>
  (await as<{ body: string }>(n, "select body from messages where user_id is null order by id")).map((r) => r.body);

describe("N분의 1 정산", () => {
  test("확정하면 4명이 똑같이 나누고, 결제자를 뺀 3명이 입금 미완료로 보인다", async () => {
    const room = await openRoom();
    const id = await create(1, room, "  저녁 식사 ");
    expect(await settlements(2)).toEqual([
      expect.objectContaining({
        id, room_id: room, payer_id: uid(1), title: "저녁 식사", total: 48000, member_count: 4, per_person: 12000,
      }),
    ]);
    expect(await unpaid(2)).toEqual([uid(2), uid(3), uid(4)]);
    expect((await systemMessages(2)).at(-1)).toBe("참가자1님이 정산을 요청했어요. 저녁 식사 · 1인 12,000원");
  });

  test("나누어떨어지지 않으면 1원 미만은 버리고 결제자가 부담한다", async () => {
    await create(1, await openRoom(), "간식", 10003);
    expect(await settlements(1)).toEqual([expect.objectContaining({ total: 10003, per_person: 2500 })]);
  });

  test("결제자가 3명의 입금을 모두 확인하면 완료되고, 완료는 한 번만 알린다", async () => {
    const id = await create(1, await openRoom());
    expect(await pay(1, id, 2)).toBe(false);
    expect(await pay(1, id, 2)).toBe(false); // 여러 번 눌러도 한 명으로 센다
    expect(await pay(1, id, 3)).toBe(false);
    expect(await unpaid(4)).toEqual([uid(4)]);
    expect(await pay(1, id, 4)).toBe(true);
    expect(await pay(1, id, 4)).toBe(true);
    expect((await systemMessages(1)).filter((b) => b.includes("완료"))).toEqual(["저녁 식사 정산이 완료됐어요!"]);
  });

  test("결제자만 입금을 확인할 수 있고, 돈을 보낼 사람만 확인 대상이다", async () => {
    const id = await create(1, await openRoom());
    await expect(pay(2, id, 2)).rejects.toThrow("NOT_PAYER");
    await expect(pay(1, id, 1)).rejects.toThrow("NOT_IN_SETTLEMENT");
    await expect(pay(1, id, 5)).rejects.toThrow("NOT_IN_SETTLEMENT");
    expect(await unpaid(1)).toHaveLength(3);
  });

  test("진행 중인 정산이 있으면 새로 만들 수 없고, 완료되면 다른 사람도 만들 수 있다", async () => {
    const room = await openRoom();
    const id = await create(1, room);
    await expect(create(2, room)).rejects.toThrow("SETTLEMENT_EXISTS");
    for (const n of [2, 3, 4]) await pay(1, id, n);
    await create(2, room, "카페", 20000);
    expect(await settlements(1)).toHaveLength(2);
    expect(await unpaid(1)).toEqual([uid(1), uid(3), uid(4)]);
  });

  test("잘못된 제목과 금액은 거부한다", async () => {
    const room = await openRoom();
    for (const title of ["  ", "가".repeat(31)]) await expect(create(1, room, title)).rejects.toThrow(/check constraint/);
    for (const total of [3, 0, -4000, 10000001]) {
      await expect(create(1, room, "저녁", total)).rejects.toThrow(/check constraint/);
    }
    await expect(create(1, room, null)).rejects.toThrow(/not-null/);
    await expect(create(1, room, "저녁", null)).rejects.toThrow(/not-null/);
    await create(1, room, "저녁", 10000000);
  });

  test("그룹원이 아니면 보거나 만들거나 확인할 수 없고, 다른 방의 정산은 보이지 않는다", async () => {
    const room = await openRoom();
    let other: string | null = null;
    for (const n of [5, 6, 7, 8]) other = await request(n);
    const id = await create(1, room);
    await expect(create(5, room)).rejects.toThrow("NOT_ROOM_MEMBER");
    await expect(pay(5, id, 2)).rejects.toThrow("NOT_ROOM_MEMBER");
    await expect(pay(1, id + 1000, 2)).rejects.toThrow("NOT_ROOM_MEMBER");
    expect(await settlements(5)).toEqual([]);
    expect(await unpaid(5)).toEqual([]);
    await create(5, other!); // 방마다 따로 진행한다
    expect(await settlements(5)).toHaveLength(1);
    await expect(settlements(null)).rejects.toThrow(/permission denied/);
    await expect(create(null, room)).rejects.toThrow(/permission denied/);
    await expect(pay(null, id, 2)).rejects.toThrow(/permission denied/);
  });

  test("함수를 거치지 않고 정산이나 입금 상태를 직접 고칠 수 없다", async () => {
    await create(1, await openRoom());
    for (const sql of [
      "update settlements set total = 4",
      "delete from settlements",
      "update settlement_shares set paid_at = now()",
      "delete from settlement_shares",
      `insert into settlements (room_id, payer_id, title, total, member_count) select id, '${uid(1)}', 'x', 4, 4 from rooms`,
    ]) {
      await expect(as(1, sql)).rejects.toThrow(/permission denied/);
    }
  });

  test("정산이 끝나지 않아도 나갈 수 있고, 남은 사람은 정산을 계속 볼 수 있다", async () => {
    const room = await openRoom();
    const id = await create(1, room);
    await confirm(1, room);
    expect(await confirm(2, room)).toBe(true);
    await expect(pay(1, id, 2)).rejects.toThrow("NOT_ROOM_MEMBER");
    await expect(create(2, room)).rejects.toThrow("NOT_ROOM_MEMBER");
    expect(await settlements(1)).toEqual([]);
    expect(await settlements(3)).toHaveLength(1);
  });

  test("계정을 삭제해도 남은 정산이 새 정산을 막지 않는다", async () => {
    const room = await openRoom();
    const id = await create(1, room);
    for (const n of [2, 3]) await pay(1, id, n);
    await db.query("delete from auth.users where id = $1", [uid(4)]); // 아직 입금하지 않은 사람
    expect(await unpaid(1)).toEqual([]);
    await create(2, room, "카페", 30000);
    expect((await settlements(1))[1]).toMatchObject({ member_count: 3, per_person: 10000 });
    await db.query("delete from auth.users where id = $1", [uid(2)]); // 결제자
    expect(await settlements(1)).toHaveLength(1);
  });

  test("정산과 입금 확인은 실시간으로 전달된다", async () => {
    const { rows } = await db.query<{ tablename: string }>(
      "select tablename from pg_publication_tables where pubname = 'supabase_realtime' and tablename like 'settlement%' order by 1",
    );
    expect(rows.map((r) => r.tablename)).toEqual(["settlement_shares", "settlements"]);
  });
});
