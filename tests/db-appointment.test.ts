import { describe, expect, test } from "vitest";
import { as, confirm, db, openRoom, request, setupDatabase, uid } from "./db-helpers";

setupDatabase();

const MEET_AT = "2099-01-01T18:30:00+09:00";
const propose = async (n: number | null, room: string, over: Record<string, unknown> = {}) => {
  const v = { meet_at: MEET_AT, place: "오리연못 앞", memo: "만나서 같이 이동해요.", ...over };
  const sql = "select propose_appointment($1, $2, $3, $4) as id";
  return (await as<{ id: number }>(n, sql, [room, v.meet_at, v.place, v.memo]))[0].id;
};
const agree = async (n: number | null, id: number) =>
  (await as<{ done: boolean }>(n, "select agree_appointment($1) as done", [id]))[0].done;
const appointments = (n: number | null) =>
  as<{ id: number; confirmed_at: Date | null }>(n, "select * from appointments");
const agreed = async (n: number) =>
  (await as<{ user_id: string }>(n, "select user_id from appointment_agreements order by user_id")).map((r) => r.user_id);
const systemMessages = async (n: number) =>
  (await as<{ body: string }>(n, "select body from messages where user_id is null order by id")).map((r) => r.body);

describe("약속 잡기", () => {
  test("제안하면 제안자만 동의한 상태로 그룹원에게 보인다", async () => {
    const room = await openRoom();
    const id = await propose(1, room, { place: "  오리연못 앞 " });
    expect(await appointments(2)).toEqual([
      expect.objectContaining({
        id,
        room_id: room,
        proposer_id: uid(1),
        meet_at: new Date(MEET_AT),
        place: "오리연못 앞",
        memo: "만나서 같이 이동해요.",
        confirmed_at: null,
      }),
    ]);
    expect(await agreed(2)).toEqual([uid(1)]);
    expect((await systemMessages(2)).at(-1)).toBe(
      "참가자1님이 약속을 제안했어요. 1월 1일 18:30 · 오리연못 앞",
    );
  });

  test("4명이 모두 동의해야 확정되고, 확정은 한 번만 알린다", async () => {
    const room = await openRoom();
    const id = await propose(1, room);
    expect(await agree(2, id)).toBe(false);
    expect(await agree(3, id)).toBe(false);
    expect((await appointments(1))[0].confirmed_at).toBeNull();
    expect(await agree(4, id)).toBe(true);
    expect((await appointments(1))[0].confirmed_at).toBeInstanceOf(Date);
    expect(await agree(4, id)).toBe(true); // 확정된 뒤 다시 눌러도 그대로다
    const notices = (await systemMessages(1)).filter((body) => body.startsWith("약속이 확정됐어요!"));
    expect(notices).toEqual(["약속이 확정됐어요! 1월 1일 18:30 · 오리연못 앞"]);
  });

  test("같은 사람이 여러 번 눌러도 한 번만 센다", async () => {
    const room = await openRoom();
    const id = await propose(1, room);
    for (let i = 0; i < 4; i++) expect(await agree(1, id)).toBe(false);
    expect(await agree(2, id)).toBe(false);
    expect(await agree(2, id)).toBe(false);
    expect(await agreed(1)).toEqual([uid(1), uid(2)]);
  });

  test("동의를 기다리는 동안에도, 확정된 뒤에도 새로 제안할 수 없다", async () => {
    const room = await openRoom();
    const id = await propose(1, room);
    await expect(propose(1, room)).rejects.toThrow("APPOINTMENT_EXISTS");
    await expect(propose(2, room)).rejects.toThrow("APPOINTMENT_EXISTS");
    for (const n of [2, 3, 4]) await agree(n, id);
    await expect(propose(2, room)).rejects.toThrow("APPOINTMENT_EXISTS");
    expect(await appointments(1)).toHaveLength(1);
  });

  const passMeetAt = () => db.exec("update appointments set meet_at = now() - interval '1 minute'");

  test("모두 동의하기 전에 약속 시각이 지나면 끝나고, 새로 제안할 수 있다", async () => {
    const room = await openRoom();
    const old = await propose(1, room);
    for (const n of [2, 3]) await agree(n, old);
    await passMeetAt();
    await expect(agree(4, old)).rejects.toThrow("APPOINTMENT_EXPIRED");
    expect((await appointments(1))[0].confirmed_at).toBeNull();

    const id = await propose(2, room, { place: "정문" });
    expect(await appointments(1)).toEqual([expect.objectContaining({ id, place: "정문", confirmed_at: null })]);
    expect(await agreed(1)).toEqual([uid(2)]); // 동의는 새로 받는다
    await expect(agree(4, old)).rejects.toThrow("NOT_ROOM_MEMBER"); // 끝난 제안을 보던 화면에서 누른 경우
  });

  test("새 제안이 잘못되면 끝난 제안은 그대로 남는다", async () => {
    const room = await openRoom();
    const old = await propose(1, room);
    await passMeetAt();
    await expect(propose(2, room, { place: " " })).rejects.toThrow(/check constraint/);
    expect(await appointments(1)).toEqual([expect.objectContaining({ id: old })]);
  });

  test("확정된 약속은 시각이 지나도 남는다", async () => {
    const room = await openRoom();
    const id = await propose(1, room);
    for (const n of [2, 3, 4]) await agree(n, id);
    await passMeetAt();
    expect(await agree(4, id)).toBe(true);
    await expect(propose(2, room)).rejects.toThrow("APPOINTMENT_EXISTS");
    expect(await appointments(1)).toHaveLength(1);
  });

  test("지난 시각, 빈 장소, 너무 긴 내용은 거부하고 메모는 비워도 된다", async () => {
    const room = await openRoom();
    await expect(propose(1, room, { meet_at: "2020-01-01T18:30:00+09:00" })).rejects.toThrow("PAST_MEET_AT");
    await expect(propose(1, room, { meet_at: null })).rejects.toThrow(/not-null/);
    await expect(propose(1, room, { place: "   " })).rejects.toThrow(/check constraint/);
    await expect(propose(1, room, { place: null })).rejects.toThrow(/not-null/);
    await expect(propose(1, room, { place: "가".repeat(51) })).rejects.toThrow(/check constraint/);
    await expect(propose(1, room, { memo: "가".repeat(201) })).rejects.toThrow(/check constraint/);
    await propose(1, room, { memo: "  " });
    expect(await appointments(1)).toEqual([expect.objectContaining({ memo: null })]);
  });

  test("그룹원이 아니면 보거나 제안하거나 동의할 수 없다", async () => {
    const room = await openRoom();
    await expect(propose(5, room)).rejects.toThrow("NOT_ROOM_MEMBER");
    const id = await propose(1, room);
    await expect(agree(5, id)).rejects.toThrow("NOT_ROOM_MEMBER");
    await expect(agree(1, id + 1000)).rejects.toThrow("NOT_ROOM_MEMBER");
    expect(await appointments(5)).toEqual([]);
    expect(await agreed(5)).toEqual([]);
    await expect(propose(null, room)).rejects.toThrow(/permission denied/);
    await expect(agree(null, id)).rejects.toThrow(/permission denied/);
    await expect(appointments(null)).rejects.toThrow(/permission denied/);
  });

  test("함수를 거치지 않고 약속이나 동의를 직접 고칠 수 없다", async () => {
    const room = await openRoom();
    const id = await propose(1, room);
    for (const sql of [
      "update appointments set confirmed_at = now()",
      "delete from appointments",
      "delete from appointment_agreements",
      `insert into appointment_agreements (appointment_id, user_id) values (${id}, '${uid(2)}')`,
    ]) {
      await expect(as(1, sql)).rejects.toThrow(/permission denied/);
    }
  });

  test("나간 사람만 약속 접근이 막히고, 남은 사람이 동의하면 확정된다", async () => {
    const room = await openRoom();
    const id = await propose(1, room);
    await confirm(2, room);
    await expect(agree(2, id)).rejects.toThrow("NOT_ROOM_MEMBER");
    await expect(propose(2, room)).rejects.toThrow("NOT_ROOM_MEMBER");
    expect(await appointments(2)).toEqual([]);
    expect(await agree(3, id)).toBe(false);
    expect(await agree(4, id)).toBe(true);
  });

  test("마지막 미동의자가 나가면 남은 사람의 동의로 약속이 확정된다", async () => {
    const room = await openRoom();
    const id = await propose(1, room);
    expect(await agree(2, id)).toBe(false);
    expect(await agree(3, id)).toBe(false);
    await confirm(4, room);
    expect(await appointments(1)).toEqual([expect.objectContaining({ confirmed_at: expect.anything() })]);
  });

  test("방마다 약속을 따로 잡고, 다른 방의 약속은 보이지 않는다", async () => {
    const first = await openRoom();
    let second: string | null = null;
    for (const n of [5, 6, 7, 8]) second = await request(n);
    await propose(1, first);
    const id = await propose(5, second!);
    expect(await appointments(6)).toEqual([expect.objectContaining({ id, room_id: second })]);
    expect(await agreed(6)).toEqual([uid(5)]);
  });

  test("제안자가 계정을 삭제해도 약속은 남고, 남은 사람의 동의로 확정된다", async () => {
    const room = await openRoom();
    const id = await propose(1, room);
    await agree(2, id);
    await db.query("delete from auth.users where id = $1", [uid(1)]);
    expect(await appointments(2)).toEqual([expect.objectContaining({ id, proposer_id: null })]);
    expect(await agree(3, id)).toBe(false);
    expect(await agree(4, id)).toBe(true);
  });

  test("약속과 동의는 실시간으로 전달된다", async () => {
    const { rows } = await db.query<{ tablename: string }>(
      "select tablename from pg_publication_tables where pubname = 'supabase_realtime' and tablename like 'appointment%' order by 1",
    );
    expect(rows.map((r) => r.tablename)).toEqual(["appointment_agreements", "appointments"]);
  });
});
