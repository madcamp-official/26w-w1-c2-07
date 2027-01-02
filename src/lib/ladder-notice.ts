// 새로 시작된 사다리 타기를 한 번만 자동으로 열기 위해, 마지막으로 본 게임의 번호를 이 브라우저에 기억한다.
const KEY = "seen-ladder";

// 본 적이 없으면 0. 게임 번호는 1부터 커진다.
export const seenLadderId = () => Number(localStorage.getItem(KEY) ?? 0);
export const markLadderSeen = (id: number) => localStorage.setItem(KEY, String(id));
// 같은 브라우저에 다른 사람이 로그인해도 열리도록 로그아웃할 때 지운다.
export const clearLadderSeen = () => localStorage.removeItem(KEY);
