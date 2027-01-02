import type { LadderGame } from "./types";

// column번 세로줄에서 출발해 내려가며 지나는 세로줄. 첫 값은 출발한 곳이고, 그 뒤는 가로줄을 하나씩 지난 뒤의 위치다.
// 마지막 값이 도착한 세로줄이라서, players[column]의 미션은 missions[마지막 값]이다.
export function ladderPath(rungs: number[], column: number): number[] {
  const path = [column];
  for (const left of rungs) {
    if (column === left) column = left + 1;
    else if (column === left + 1) column = left;
    path.push(column);
  }
  return path;
}

// 항목을 적지 않은 칸. DB가 빈칸을 이 말로 바꿔 저장한다.
const PASS = "통과";

export type Caught = { playerId: string; column: number; end: number; item: string };

// 걸린 사람과 항목. 출발한 세로줄이 왼쪽인 사람부터
export function ladderCaught({ players, missions, rungs }: LadderGame): Caught[] {
  return players
    .map((playerId, column) => {
      const end = ladderPath(rungs, column)[rungs.length];
      return { playerId, column, end, item: missions[end] };
    })
    .filter(({ item }) => item !== PASS);
}

// 그림의 세로 위치(px). 세로줄은 0에서 LADDER_HEIGHT까지다.
export const LADDER_HEIGHT = 96;
export const rungY = (index: number) => 9 + index * 15;

// 끝까지 내려가는 데 걸리는 시간. 가로줄 하나가 1이고, 마지막에 바닥까지 내려가는 데 0.5가 더 든다.
export const ladderSteps = (rungs: number[]) => rungs.length + 0.5;

// 시각 time까지 지나온 길. 이어서 그리면 선이 되고, 마지막 점이 지금 위치다.
// 가로줄마다 앞의 절반은 내려가고 뒤의 절반은 옆으로 건넌다. 건너지 않는 사람은 기다려서 모두 같은 높이에 있다.
export function ladderTrail(rungs: number[], column: number, time: number): { column: number; y: number }[] {
  const path = ladderPath(rungs, column);
  const trail = [{ column, y: 0 }];
  let top = 0;
  for (let i = 0; i <= rungs.length && time > i; i++) {
    const bottom = i < rungs.length ? rungY(i) : LADDER_HEIGHT;
    trail.push({ column: path[i], y: top + (bottom - top) * Math.min(1, (time - i) * 2) });
    const crossed = Math.min(1, (time - i) * 2 - 1);
    if (i < rungs.length && path[i + 1] !== path[i] && crossed > 0) {
      trail.push({ column: path[i] + (path[i + 1] - path[i]) * crossed, y: bottom });
    }
    top = bottom;
  }
  return trail;
}
