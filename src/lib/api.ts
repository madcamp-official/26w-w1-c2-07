import { toLoginEmail } from "./login-id";
import { clearLadderSeen } from "./ladder-notice";
import { clearNotice } from "./match-notice";
import { supabase } from "./supabase";
import type {
  Appointment,
  AppointmentInput,
  BalanceQuestion,
  BalanceResult,
  LadderGame,
  MatchStatus,
  Member,
  Message,
  ProfileInput,
  Room,
  Settlement,
  Taste,
} from "./types";

// 이 파일의 함수는 실패하면 Error를 던진다.
// Supabase가 돌려주는 DB 오류는 Error가 아닌 일반 객체라서 감싸서 던진다.

export async function signUp(loginId: string, password: string, joinCode: string): Promise<void> {
  const email = toLoginEmail(loginId);
  const code = joinCode.trim();
  const { data: codeOk, error: codeError } = await supabase.rpc("check_join_code", { p_join_code: code });
  if (codeError) throw new Error(codeError.message);
  if (!codeOk) throw new Error("BAD_JOIN_CODE");

  // 처음 프로필을 저장할 때 DB가 계정에 저장된 코드를 다시 확인한다.
  const { error } = await supabase.auth.signUp({ email, password, options: { data: { join_code: code } } });
  if (error) throw new Error(error.message);
}

export async function signIn(loginId: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email: toLoginEmail(loginId), password });
  if (error) throw new Error(error.message);
}

export async function signOut(): Promise<void> {
  clearNotice();
  clearLadderSeen();
  const { error } = await supabase.auth.signOut({ scope: "local" }); // 이 기기에서만 로그아웃
  if (error) throw new Error(error.message);
}

export async function getMyId(): Promise<string | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw new Error(error.message);
  return data.session?.user.id ?? null;
}

export async function isSignedIn(): Promise<boolean> {
  return (await getMyId()) !== null;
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

export async function saveProfile(input: ProfileInput): Promise<void> {
  const { error } = await supabase.rpc("save_profile", { p_profile: input });
  if (error) throw new Error(error.message);
}

export async function getMatchStatus(): Promise<MatchStatus> {
  const { data, error } = await supabase.rpc("my_match_status");
  if (error) throw new Error(error.message);
  return data as MatchStatus;
}

// 결과는 getMatchStatus로 확인한다.
export async function requestMatch(): Promise<void> {
  const { error } = await supabase.rpc("request_match");
  if (error) throw new Error(error.message);
}

export async function cancelMatch(): Promise<void> {
  const { error } = await supabase.rpc("cancel_match");
  if (error) throw new Error(error.message);
}

// 아직 투표하지 않은 다음 밸런스 게임 질문. 모두 답했으면 null
// 시간이 지나 넘긴 질문의 id를 afterId로 보내면 나머지 질문을 다 본 뒤에 다시 나온다.
export async function getBalanceQuestion(afterId?: number): Promise<BalanceQuestion | null> {
  const { data, error } = await supabase.rpc("next_balance_question", { p_after_id: afterId ?? null });
  if (error) throw new Error(error.message);
  return data as BalanceQuestion | null;
}

// 투표하고 선택지별 인원을 받는다.
export async function voteBalance(questionId: number, choice: "A" | "B"): Promise<BalanceResult> {
  const { data, error } = await supabase.rpc("vote_balance", { p_question_id: questionId, p_choice: choice });
  if (error) throw new Error(error.message);
  return data as BalanceResult;
}

export async function confirmMeeting(roomId: string): Promise<void> {
  const { error } = await supabase.rpc("confirm_meeting", { p_room_id: roomId });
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

const RECENT_MESSAGES = 200;

// 그룹원 2명 이상이 고른 취향의 이름
export async function getCommonTastes(roomId: string): Promise<string[]> {
  const { data, error } = await supabase.rpc("common_tastes", { p_room_id: roomId });
  if (error) throw new Error(error.message);
  return (data as Taste[]).map((taste) => taste.name);
}

// 그룹원이 아니거나 없거나 해제된 방이면 null
export async function getRoom(roomId: string): Promise<Room | null> {
  const [{ data, error }, tastes] = await Promise.all([
    supabase
      .from("rooms")
      .select("id, room_members(met_at, profiles(id, name, age, class_no, school, mbti))")
      .eq("id", roomId)
      .limit(1),
    supabase.rpc("common_tastes", { p_room_id: roomId }),
  ]);
  if (error?.code === "22P02") return null; // 방 id 형식이 아닌 주소
  if (error) throw new Error(error.message);
  if (tastes.error) throw new Error(tastes.error.message);
  const row = (data as unknown as RoomRow[])[0];
  if (!row) return null;
  return {
    id: row.id,
    commonTastes: (tastes.data as Taste[]).map((taste) => taste.name),
    members: row.room_members.map((m) => ({ ...m.profiles, met: m.met_at !== null })),
  };
}

type RoomRow = {
  id: string;
  room_members: { met_at: string | null; profiles: Omit<Member, "met"> }[];
};

// afterId가 없으면 최근 메시지, 있으면 그 이후의 메시지를 오래된 순서로 돌려준다.
export async function getMessages(roomId: string, afterId?: number): Promise<Message[]> {
  const query = supabase.from("messages").select("id, room_id, user_id, body, created_at").eq("room_id", roomId);
  const { data, error } =
    afterId === undefined
      ? await query.order("id", { ascending: false }).limit(RECENT_MESSAGES)
      : await query.gt("id", afterId).order("id");
  if (error) throw new Error(error.message);
  const messages = data as Message[];
  return afterId === undefined ? messages.reverse() : messages;
}

export async function sendMessage(roomId: string, body: string): Promise<void> {
  const { error } = await supabase.from("messages").insert({ room_id: roomId, body });
  if (error) throw new Error(error.message);
}

// onReady는 처음 연결될 때와 끊겼다가 다시 연결될 때마다 호출된다.
// 반환값을 호출하면 구독이 해제된다.
export function onMessage(
  roomId: string,
  onInsert: (message: Message) => void,
  onReady: () => void,
): () => void {
  const channel = supabase
    .channel(`room-${++channelCount}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "messages", filter: `room_id=eq.${roomId}` },
      (payload) => onInsert(payload.new as Message),
    )
    .subscribe((status) => {
      if (status === "SUBSCRIBED") onReady();
    });
  return () => {
    supabase.removeChannel(channel);
  };
}

// 방의 약속. 제안한 적이 없으면 null
export async function getAppointment(roomId: string): Promise<Appointment | null> {
  const { data, error } = await supabase
    .from("appointments")
    .select("id, proposer_id, meet_at, place, memo, confirmed_at, appointment_agreements(user_id)")
    .eq("room_id", roomId)
    .limit(1);
  if (error) throw new Error(error.message);
  const row = (data as AppointmentRow[])[0];
  if (!row) return null;
  const { confirmed_at, appointment_agreements, ...appointment } = row;
  const waiting = new Date(appointment.meet_at).getTime() > Date.now();
  return {
    ...appointment,
    state: confirmed_at !== null ? "confirmed" : waiting ? "pending" : "expired",
    agreed: appointment_agreements.map((agreement) => agreement.user_id),
  };
}

type AppointmentRow = Omit<Appointment, "state" | "agreed"> & {
  confirmed_at: string | null;
  appointment_agreements: { user_id: string }[];
};

// 제안한 사람은 바로 동의한 것으로 처리된다. 시각은 기기 설정과 관계없이 한국 시각으로 본다.
export async function proposeAppointment(roomId: string, input: AppointmentInput): Promise<void> {
  const { error } = await supabase.rpc("propose_appointment", {
    p_room_id: roomId,
    p_meet_at: `${input.date}T${input.time}:00+09:00`,
    p_place: input.place,
    p_memo: input.memo,
  });
  if (error) throw new Error(error.message);
}

// 마지막 사람이 동의하면 확정된다. 결과는 getAppointment로 확인한다.
export async function agreeAppointment(appointmentId: number): Promise<void> {
  const { error } = await supabase.rpc("agree_appointment", { p_appointment_id: appointmentId });
  if (error) throw new Error(error.message);
}

// 약속이 제안되거나 확정되거나 누가 동의하면 알려준다. 시각이 지나 끝나는 것은 알려주지 않는다.
// 동의에는 방 번호가 없어 내가 속한 다른 방의 소식에도 호출될 수 있다.
// 연결되기 전에 놓친 소식이 있을 수 있어 연결된 직후에도 한 번 호출한다.
// 반환값을 호출하면 구독이 해제된다.
export function onAppointmentChange(roomId: string, callback: () => void): () => void {
  const appointments = { schema: "public", table: "appointments", filter: `room_id=eq.${roomId}` };
  const channel = supabase
    .channel(`appointment-${++channelCount}`)
    .on("postgres_changes", { event: "INSERT", ...appointments }, callback)
    .on("postgres_changes", { event: "UPDATE", ...appointments }, callback)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "appointment_agreements" }, callback)
    .subscribe((status) => {
      if (status === "SUBSCRIBED") callback();
    });
  return () => {
    supabase.removeChannel(channel);
  };
}

// 방의 정산을 최근 순서로 돌려준다. 진행 중인 정산은 많아야 하나다.
export async function getSettlements(roomId: string): Promise<Settlement[]> {
  const { data, error } = await supabase
    .from("settlements")
    .select("id, payer_id, title, total, member_count, per_person, created_at, settlement_shares(user_id, paid_at)")
    .eq("room_id", roomId)
    .order("id", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as SettlementRow[]).map(({ settlement_shares, ...settlement }) => ({
    ...settlement,
    done: settlement_shares.every((share) => share.paid_at !== null),
    shares: settlement_shares.map((share) => ({ user_id: share.user_id, paid: share.paid_at !== null })),
  }));
}

type SettlementRow = Omit<Settlement, "done" | "shares"> & {
  settlement_shares: { user_id: string; paid_at: string | null }[];
};

// 부른 사람이 결제자가 되고, 그룹원 전원이 총액을 똑같이 나눈다.
export async function createSettlement(roomId: string, title: string, total: number): Promise<void> {
  const { error } = await supabase.rpc("create_settlement", { p_room_id: roomId, p_title: title, p_total: total });
  if (error) throw new Error(error.message);
}

// 결제자만 부를 수 있다. 결과는 getSettlements로 확인한다.
export async function confirmPayment(settlementId: number, userId: string): Promise<void> {
  const { error } = await supabase.rpc("confirm_payment", { p_settlement_id: settlementId, p_user_id: userId });
  if (error) throw new Error(error.message);
}

// 정산이 생기거나 입금이 확인되면 알려준다. 입금 상태에는 방 번호가 없어 내가 속한 다른 방의 소식에도 호출될 수 있다.
// 연결되기 전에 놓친 소식이 있을 수 있어 연결된 직후에도 한 번 호출한다.
// 반환값을 호출하면 구독이 해제된다.
export function onSettlementChange(roomId: string, callback: () => void): () => void {
  const channel = supabase
    .channel(`settlement-${++channelCount}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "settlements", filter: `room_id=eq.${roomId}` },
      callback,
    )
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "settlement_shares" }, callback)
    .subscribe((status) => {
      if (status === "SUBSCRIBED") callback();
    });
  return () => {
    supabase.removeChannel(channel);
  };
}

// 방에서 가장 최근에 한 사다리 타기. 한 적이 없으면 null
export async function getLadder(roomId: string): Promise<LadderGame | null> {
  const { data, error } = await supabase
    .from("ladder_games")
    .select("id, starter_id, players, missions, rungs")
    .eq("room_id", roomId)
    .order("id", { ascending: false })
    .limit(1);
  if (error) throw new Error(error.message);
  return (data as LadderGame[])[0] ?? null;
}

// items는 사다리 아래쪽에 적은 항목이다. 왼쪽부터 그룹원 수만큼 보내고 안 적은 칸은 빈 문자열로 둔다(통과가 된다).
// 이름 자리는 시작할 때 섞이므로 화면의 이름 순서는 받아온 players로 다시 그린다.
// seenId는 화면에서 마지막으로 본 게임의 id, 본 적이 없으면 null이다.
// 그 사이 다른 사람이 시작했으면 새로 만들지 않는다. 어느 쪽이든 결과는 getLadder로 확인한다.
export async function startLadder(roomId: string, items: string[], seenId: number | null): Promise<void> {
  const { error } = await supabase.rpc("start_ladder", { p_room_id: roomId, p_items: items, p_seen_id: seenId });
  if (error) throw new Error(error.message);
}

// 누군가(나 포함) 사다리 타기를 시작하면 알려준다.
// 연결되기 전에 놓친 소식이 있을 수 있어 연결된 직후에도 한 번 호출한다.
// 반환값을 호출하면 구독이 해제된다.
export function onLadderStart(roomId: string, callback: () => void): () => void {
  const channel = supabase
    .channel(`ladder-${++channelCount}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "ladder_games", filter: `room_id=eq.${roomId}` },
      callback,
    )
    .subscribe((status) => {
      if (status === "SUBSCRIBED") callback();
    });
  return () => {
    supabase.removeChannel(channel);
  };
}
