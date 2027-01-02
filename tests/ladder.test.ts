import { afterEach, expect, test, vi } from "vitest";
import { ladderCaught, ladderPath, ladderSteps, ladderTrail } from "@/lib/ladder";
import { clearLadderSeen, markLadderSeen, seenLadderId } from "@/lib/ladder-notice";

afterEach(() => vi.unstubAllGlobals());

test("가로줄을 만나면 옆 세로줄로 옮겨 가며 내려간다", () => {
  const rungs = [0, 2, 1, 0, 2];
  expect(ladderPath(rungs, 0)).toEqual([0, 1, 1, 2, 2, 3]);
  expect(ladderPath(rungs, 3)).toEqual([3, 3, 2, 1, 0, 0]);
  expect(ladderPath([], 1)).toEqual([1]);
});

test("서로 다른 세로줄에서 출발하면 도착하는 세로줄도 서로 다르다", () => {
  const ends = [0, 1, 2, 3].map((column) => ladderPath([2, 2, 0, 1, 0, 1], column).at(-1));
  expect(ends.sort()).toEqual([0, 1, 2, 3]);
});

test("통과가 아닌 칸에 도착한 사람만 걸린다", () => {
  const game = { id: 1, starter_id: "a", players: ["a", "b", "c"], missions: ["커피 사기", "통과", "설거지"], rungs: [0, 1] };
  // a → 1 → 2, b → 0, c → 1
  expect(ladderCaught(game)).toEqual([
    { playerId: "a", column: 0, end: 2, item: "설거지" },
    { playerId: "b", column: 1, end: 0, item: "커피 사기" },
  ]);
});

test("지나온 길은 시간에 따라 이어지고, 모두 같은 높이로 내려간다", () => {
  const rungs = [0, 1];
  expect(ladderTrail(rungs, 0, 0)).toEqual([{ column: 0, y: 0 }]);
  // 첫 가로줄까지 내려온 뒤 절반을 건넜다
  expect(ladderTrail(rungs, 0, 0.75).at(-1)).toEqual({ column: 0.5, y: 9 });
  expect(ladderTrail(rungs, 2, 0.75).at(-1)).toEqual({ column: 2, y: 9 }); // 건널 가로줄이 없으면 기다린다
  const end = ladderSteps(rungs);
  expect(ladderTrail(rungs, 0, end)).toEqual([
    { column: 0, y: 0 },
    { column: 0, y: 9 },
    { column: 1, y: 9 },
    { column: 1, y: 24 },
    { column: 2, y: 24 },
    { column: 2, y: 96 },
  ]);
  expect(ladderTrail(rungs, 0, end + 5)).toEqual(ladderTrail(rungs, 0, end));
});

test("이미 본 사다리를 이 브라우저에 기억하고, 지우면 처음으로 돌아간다", () => {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  });
  expect(seenLadderId()).toBe(0);
  markLadderSeen(7);
  expect(seenLadderId()).toBe(7);
  clearLadderSeen();
  expect(seenLadderId()).toBe(0);
});
