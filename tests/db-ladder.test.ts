import { describe, expect, test } from "vitest";
import { ladderPath } from "@/lib/ladder";
import { as, confirm, db, openRoom, request, setupDatabase, uid } from "./db-helpers";

setupDatabase();

const ITEMS = ["커피 사기", "", "", ""];
type Game = { id: number; starter_id: string | null; players: string[]; missions: string[]; rungs: number[] };
const start = async (n: number | null, room: string, seen: number | null = null, items: (string | null)[] = ITEMS) =>
  (await as<{ id: number }>(n, "select start_ladder($1, $2, $3) as id", [room, items, seen]))[0].id;
const games = (n: number | null) => as<Game>(n, "select * from ladder_games order by id");

describe("사다리 타기", () => {
  test("시작하면 그룹원 4명이 같은 사다리를 보고, 적은 항목은 쓴 자리에 그대로 있고 빈칸은 통과가 된다", async () => {
    const room = await openRoom();
    const id = await start(1, room);
    const [game] = await games(1);
    expect(game).toMatchObject({ id, room_id: room, starter_id: uid(1) });
    expect([...game.players].sort()).toEqual([uid(1), uid(2), uid(3), uid(4)]);
    expect(game.missions).toEqual(["커피 사기", "통과", "통과", "통과"]);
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

  test("할 때마다 사다리와 이름 자리가 바뀐다", async () => {
    const room = await openRoom();
    let seen: number | null = null;
    for (let i = 0; i < 20; i++) seen = await start(1, room, seen);
    const all = await games(1);
    expect(new Set(all.map((g) => g.players.join())).size).toBeGreaterThan(1);
    expect(new Set(all.map((g) => g.rungs.join())).size).toBeGreaterThan(1);
  });

  test("한 칸만 적으면 매번 한 명만 걸리고, 네 명이 고르게 걸린다", async () => {
    const room = await openRoom();
    const hits = new Map<string, number>();
    let seen: number | null = null;
    for (let i = 0; i < 200; i++) seen = await start(1, room, seen);
    for (const g of await games(1)) {
      const hit = g.players.filter((_, column) => g.missions[ladderPath(g.rungs, column).at(-1)!] !== "통과");
      expect(hit).toHaveLength(1);
      hits.set(hit[0], (hits.get(hit[0]) ?? 0) + 1);
    }
    // 기대값은 50번. 이름 자리를 섞지 않으면 한 사람이 120번 넘게 걸린다.
    for (const n of [1, 2, 3, 4]) {
      expect(hits.get(uid(n))).toBeGreaterThan(20);
      expect(hits.get(uid(n))).toBeLessThan(85);
    }
  });

  test("항목은 앞뒤 공백을 지우고 10자까지 받으며, 한 칸 이상 적어야 시작할 수 있다", async () => {
    const room = await openRoom();
    const id = await start(1, room, null, ["  커피\n사기 ", null, "  ", "가나다라마바사아자차"]);
    expect((await games(1))[0].missions).toEqual(["커피 사기", "통과", "통과", "가나다라마바사아자차"]);
    for (const items of [["", " ", "", null], ["통과", "", "", ""]]) {
      await expect(start(1, room, id, items)).rejects.toThrow("NO_LADDER_ITEM");
    }
    for (const items of [["가나다라마바사아자차카", "", "", ""], ["커피", "", ""], ["커피", "", "", "", ""], []]) {
      await expect(start(1, room, id, items)).rejects.toThrow("BAD_LADDER_ITEMS");
    }
    expect(await games(1)).toHaveLength(1);
  });

  test("항목을 받지 않던 예전 함수는 남아 있지 않다", async () => {
    const { rows } = await db.query("select 1 from pg_proc where proname = 'start_ladder'");
    expect(rows).toHaveLength(1);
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

  test("나간 사람은 지난 결과를 볼 수 없고, 남은 사람끼리 새 게임을 할 수 있다", async () => {
    const room = await openRoom();
    const id = await start(1, room);
    await confirm(1, room);
    await expect(start(1, room, id)).rejects.toThrow("NOT_ROOM_MEMBER");
    expect(await games(1)).toEqual([]);
    expect(await games(3)).toHaveLength(1);
    const next = await start(3, room, id, ITEMS.slice(0, 3));
    const [, game] = await games(3);
    expect(game.id).toBe(next);
    expect([...game.players].sort()).toEqual([uid(2), uid(3), uid(4)]);
  });

  test("계정을 삭제한 사람이 있으면 남은 사람끼리 하고, 지난 결과는 남는다", async () => {
    const room = await openRoom();
    const id = await start(4, room);
    await db.query("delete from auth.users where id = $1", [uid(4)]);
    await start(1, room, id, ["", "커피 사기", ""]);
    const [old, game] = await games(1);
    expect(old).toMatchObject({ id, starter_id: null });
    expect(game.players).toHaveLength(3);
    expect(game.missions).toEqual(["통과", "커피 사기", "통과"]);
    expect([...game.rungs].sort()).toEqual([0, 0, 1, 1]);
  });

  test("게임 시작은 실시간으로 전달된다", async () => {
    const { rows } = await db.query(
      "select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'ladder_games'",
    );
    expect(rows).toHaveLength(1);
  });
});
