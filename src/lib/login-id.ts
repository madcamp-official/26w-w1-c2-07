// Supabase의 비밀번호 로그인은 이메일을 기준으로 하므로 아이디를 이메일 모양으로 바꾼다.
// 이미 가입한 사람이 로그인할 수 없게 되므로 이 주소는 바꾸지 않는다.
const LOGIN_DOMAIN = "taste-matching.invalid";

export function toLoginEmail(loginId: string): string {
  const id = loginId.trim().toLowerCase();
  if (!/^[a-z0-9]{4,20}$/.test(id)) throw new Error("BAD_LOGIN_ID");
  return `${id}@${LOGIN_DOMAIN}`;
}
