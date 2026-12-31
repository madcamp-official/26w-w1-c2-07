import { clearJoinCode, keepJoinCode } from "./join-code";
import { toLoginEmail } from "./login-id";
import { supabase } from "./supabase";
import type { ProfileInput, Taste, TasteStatus } from "./types";

// 이 파일의 함수는 실패하면 Error를 던진다.
// Supabase가 돌려주는 DB 오류는 Error가 아닌 일반 객체라서 감싸서 던진다.

export async function signUp(loginId: string, password: string, joinCode: string): Promise<void> {
  const email = toLoginEmail(loginId);
  const code = joinCode.trim();
  const { data: codeOk, error: codeError } = await supabase.rpc("check_join_code", { p_join_code: code });
  if (codeError) throw new Error(codeError.message);
  if (!codeOk) throw new Error("BAD_JOIN_CODE");

  const { error } = await supabase.auth.signUp({ email, password });
  if (error) throw new Error(error.message);
  keepJoinCode(code);
}

export async function signIn(loginId: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email: toLoginEmail(loginId), password });
  if (error) throw new Error(error.message);
}

export async function signOut(): Promise<void> {
  clearJoinCode();
  const { error } = await supabase.auth.signOut({ scope: "local" }); // 이 기기에서만 로그아웃
  if (error) throw new Error(error.message);
}

export async function isSignedIn(): Promise<boolean> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw new Error(error.message);
  return data.session !== null;
}

// 반환값을 호출하면 구독이 해제된다.
export function onSignedOut(callback: () => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") callback();
  });
  return () => data.subscription.unsubscribe();
}

export async function getTastes(): Promise<Taste[]> {
  const { data, error } = await supabase.from("tastes").select("id, category, name").order("id");
  if (error) throw new Error(error.message);
  return data as Taste[];
}

export async function getMyProfile(): Promise<ProfileInput | null> {
  const { data, error } = await supabase.rpc("get_my_profile");
  if (error) throw new Error(error.message);
  return data as ProfileInput | null;
}

export async function saveProfile(input: ProfileInput, joinCode: string | null): Promise<void> {
  const { error } = await supabase.rpc("save_profile", { p_join_code: joinCode, p_profile: input });
  if (error) throw new Error(error.message);
  clearJoinCode();
}

export async function getTasteStatus(): Promise<TasteStatus[]> {
  const { data, error } = await supabase.rpc("my_taste_status");
  if (error) throw new Error(error.message);
  return data as TasteStatus[];
}

// 방에 들어갔으면 방 id, 대기 상태면 null
export async function joinTaste(tasteId: number): Promise<string | null> {
  const { data, error } = await supabase.rpc("join_taste", { p_taste_id: tasteId });
  if (error) throw new Error(error.message);
  return data as string | null;
}

export async function cancelTaste(tasteId: number): Promise<void> {
  const { error } = await supabase.rpc("cancel_taste", { p_taste_id: tasteId });
  if (error) throw new Error(error.message);
}

let channelCount = 0;

// 내 방에 누군가(나 포함) 들어오면 알려준다. 다른 방의 소식은 DB 권한(RLS)이 걸러낸다.
// 연결되기 전에 놓친 소식이 있을 수 있어 연결된 직후에도 한 번 호출한다.
// 반환값을 호출하면 구독이 해제된다.
export function onMatched(callback: () => void): () => void {
  const channel = supabase
    .channel(`matched-${++channelCount}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "room_members" }, callback)
    .subscribe((status) => {
      if (status === "SUBSCRIBED") callback();
    });
  return () => {
    supabase.removeChannel(channel);
  };
}
