// 가입 화면에서 받은 참여 코드를 최초 프로필 저장 때까지만 보관한다.
const KEY = "join-code";

export const getJoinCode = () => sessionStorage.getItem(KEY);
export const keepJoinCode = (code: string) => sessionStorage.setItem(KEY, code);
export const clearJoinCode = () => sessionStorage.removeItem(KEY);
