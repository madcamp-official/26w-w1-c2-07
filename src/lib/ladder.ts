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
