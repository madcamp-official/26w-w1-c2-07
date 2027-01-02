import { describe, expect, test } from "vitest";
import { as, confirm, db, openRoom, request, setupDatabase, uid } from "./db-helpers";

setupDatabase();

const MISSIONS = ["간식 추천", "메뉴 고르기", "사진 찍기", "인사 먼저"];
type Game = { id: number; starter_id: string | null; players: string[]; missions: string[]; rungs: number[] };
const start = async (n: number | null, room: string, seen: number | null = null) =>
  (await as<{ id: number }>(n, "select start_ladder($1, $2) as id", [room, seen]))[0].id;
const games = (n: number | null) => as<Game>(n, "select * from ladder_games order by id");

describe("사다리 타기", () => {
  test("시작하면 그룹원 4명이 같은 사다리를 보고, 미션은 하나씩 나뉜다", async () => {
    const room = await openRoom();
    const id = await start(1, room);
    const [game] = await games(1);
    expect(game).toMatchObject({ id, room_id: room, starter_id: uid(1) });
    expect([...game.players].sort()).toEqual([uid(1), uid(2), uid(3), uid(4)]);
    expect([...game.missions].sort()).toEqual(MISSIONS);
    expect([...game.rungs].sort()).toEqual([0, 0, 1, 1, 2, 2]); // 세로줄 사이마다 가로줄 2개
    for (const n of [2, 3, 4]) expect(await games(n)).toEqual([game]);
    const messages = await as<{ body: string }>(2, "select body from messages where user_id is null order by id");
    expect(messages.at(-1)!.body).toBe("참가자1님이 사다리 타기를 시작했어요!");
  });

  test("동시에 시작하면 먼저 시작한 게임을 같이 보고, 그 게임을 본 뒤에는 다시 할 수 있다", async () => {
    const room = await openRoom();
    const first = await start(1, room);
    expect(await start(2, room)).toBe(first); // 첫 게임을 아직 못 본 사람
    expect(await games(1)).toHaveLength(1);
    const second = await start(2, room, first);
    expect(second).not.toBe(first);
    expect(await start(3, room, first)).toBe(second);
    expect(await games(1)).toHaveLength(2);
  });

  test("할 때마다 사다리와 미션이 바뀐다", async () => {
    const room = await openRoom();
    let seen: number | null = null;
    for (let i = 0; i < 20; i++) seen = await start(1, room, seen);
    const all = await games(1);
    expect(new Set(all.map((g) => g.missions.join())).size).toBeGreaterThan(1);
    expect(new Set(all.map((g) => g.rungs.join())).size).toBeGreaterThan(1);
  });

  test("그룹원이 아니면 보거나 시작할 수 없고, 다른 방의 게임은 보이지 않는다", async () => {
    const room = await openRoom();
    let other: string | null = null;
    for (const n of [5, 6, 7, 8]) other = await request(n);
    await start(1, room);
    await expect(start(5, room)).rejects.toThrow("NOT_ROOM_MEMBER");
    expect(await games(5)).toEqual([]);
    await start(5, other!); // 방마다 따로 진행한다
    expect(await games(5)).toHaveLength(1);
    await expect(games(null)).rejects.toThrow(/permission denied/);
    await expect(start(null, room)).rejects.toThrow(/permission denied/);
  });

  test("함수를 거치지 않고 결과를 직접 만들거나 고칠 수 없다", async () => {
    await start(1, await openRoom());
    for (const sql of [
      "update ladder_games set missions = players::text[]",
      "delete from ladder_games",
      "insert into ladder_games (room_id, players, missions, rungs) select id, '{}', '{}', '{}' from rooms",
    ]) {
      await expect(as(1, sql)).rejects.toThrow(/permission denied/);
    }
  });

  test("해제된 방에서는 시작할 수 없고 지난 결과만 볼 수 있다", async () => {
    const room = await openRoom();
    const id = await start(1, room);
    for (const n of [1, 2]) await confirm(n, room);
    await expect(start(3, room, id)).rejects.toThrow("ROOM_CLOSED");
    expect(await games(3)).toHaveLength(1);
  });

  test("계정을 삭제한 사람이 있으면 남은 사람끼리 하고, 지난 결과는 남는다", async () => {
    const room = await openRoom();
    const id = await start(4, room);
    await db.query("delete from auth.users where id = $1", [uid(4)]);
    await start(1, room, id);
    const [old, game] = await games(1);
    expect(old).toMatchObject({ id, starter_id: null });
    expect(game.players).toHaveLength(3);
    expect(game.missions).toHaveLength(3);
    expect([...game.rungs].sort()).toEqual([0, 0, 1, 1]);
  });

  test("게임 시작은 실시간으로 전달된다", async () => {
    const { rows } = await db.query(
      "select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'ladder_games'",
    );
    expect(rows).toHaveLength(1);
  });
});
