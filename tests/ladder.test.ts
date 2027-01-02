import { expect, test } from "vitest";
import { ladderPath } from "@/lib/ladder";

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
