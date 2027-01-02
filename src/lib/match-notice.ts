// 매칭 성공 안내를 방마다 한 번만 띄우기 위해, 이미 본 방을 이 브라우저에 기억한다.
const KEY = "seen-match-room";

export const isNoticeSeen = (roomId: string) => localStorage.getItem(KEY) === roomId;
export const markNoticeSeen = (roomId: string) => localStorage.setItem(KEY, roomId);
// 같은 브라우저에 다른 사람이 로그인해도 안내가 뜨도록 로그아웃할 때 지운다.
export const clearNotice = () => localStorage.removeItem(KEY);
