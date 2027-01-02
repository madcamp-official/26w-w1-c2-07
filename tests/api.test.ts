import { afterEach, beforeEach, expect, test, vi } from "vitest";

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://localhost:1");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-key");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test("DB 함수의 오류를 Error로 던져 화면이 원인을 알 수 있게 한다", async () => {
  vi.stubGlobal("fetch", async () =>
    Response.json({ code: "P0001", message: "BAD_TASTE_COUNT", details: null, hint: null }, { status: 400 }),
  );
  const { saveProfile } = await import("@/lib/api");
  const profile = {
    name: "홍길동",
    age: 20,
    class_no: 1,
    school: "KAIST",
    mbti: null,
    gender: "male",
    gender_preference: "any",
    preferred_mbti: "____",
    taste_ids: [],
  } as const;

  const error = await saveProfile({ ...profile, taste_ids: [] }).catch((e: unknown) => e);

  expect(error).toBeInstanceOf(Error);
  expect((error as Error).message).toBe("BAD_TASTE_COUNT");
});

function stubRpc(result: unknown) {
  const calls: { path: string; body: unknown }[] = [];
  vi.stubGlobal("fetch", async (url: string | URL, init?: RequestInit) => {
    calls.push({ path: new URL(url).pathname, body: JSON.parse(String(init?.body ?? "{}")) });
    return Response.json(result);
  });
  return calls;
}

test("참여 코드가 맞으면 가입할 때 계정 정보에 함께 저장하고, 틀리면 계정을 만들지 않는다", async () => {
  const { signUp } = await import("@/lib/api");
  let calls = stubRpc(true);
  await signUp("tester1", "test-password", " test-code ").catch(() => {}); // 가짜 응답에는 세션이 없다
  expect(calls[1]).toMatchObject({ path: "/auth/v1/signup", body: { data: { join_code: "test-code" } } });

  calls = stubRpc(false);
  await expect(signUp("tester1", "test-password", "wrong")).rejects.toThrow("BAD_JOIN_CODE");
  expect(calls).toHaveLength(1);
});

test("매칭 신청, 취소, 모임 확인은 각각의 DB 함수를 부른다", async () => {
  const { cancelMatch, confirmMeeting, requestMatch } = await import("@/lib/api");
  const calls = stubRpc(null);
  await requestMatch();
  await cancelMatch();
  await confirmMeeting("r1");
  expect(calls).toEqual([
    { path: "/rest/v1/rpc/request_match", body: {} },
    { path: "/rest/v1/rpc/cancel_match", body: {} },
    { path: "/rest/v1/rpc/confirm_meeting", body: { p_room_id: "r1" } },
  ]);
});

test("내 매칭 상태를 불러온다", async () => {
  const { getMatchStatus } = await import("@/lib/api");
  const status = { state: "waiting", waiting_count: 2, room_id: null };
  const calls = stubRpc(status);
  expect(await getMatchStatus()).toEqual(status);
  expect(calls[0].path).toBe("/rest/v1/rpc/my_match_status");
});

test("밸런스 게임 질문을 불러오고, 모두 답했으면 null을 돌려준다", async () => {
  const { getBalanceQuestion } = await import("@/lib/api");
  const question = { id: 2, question: "질문", option_a: "가", option_b: "나" };
  const calls = stubRpc(question);
  expect(await getBalanceQuestion()).toEqual(question);
  await getBalanceQuestion(1);
  expect(calls).toEqual([
    { path: "/rest/v1/rpc/next_balance_question", body: { p_after_id: null } },
    { path: "/rest/v1/rpc/next_balance_question", body: { p_after_id: 1 } },
  ]);
  stubRpc(null);
  expect(await getBalanceQuestion()).toBeNull();
});

test("밸런스 게임에 투표하고 선택지별 인원을 받는다", async () => {
  const { voteBalance } = await import("@/lib/api");
  const result = { my_choice: "B", count_a: 2, count_b: 5 };
  const calls = stubRpc(result);
  expect(await voteBalance(3, "B")).toEqual(result);
  expect(calls).toEqual([{ path: "/rest/v1/rpc/vote_balance", body: { p_question_id: 3, p_choice: "B" } }]);
});

test("채팅방의 공통 취향과 그룹원을 불러온다", async () => {
  const { getRoom } = await import("@/lib/api");
  const member = { id: "u1", name: "홍길동", age: 20, class_no: 1, mbti: "ENFP" };
  vi.stubGlobal("fetch", async (url: string | URL) =>
    Response.json(
      String(url).includes("common_tastes")
        ? [{ id: 2, category: "sports", name: "러닝" }]
        : [{ id: "r1", room_members: [{ met_at: "2027-01-01", profiles: member }] }],
    ),
  );
  expect(await getRoom("r1")).toEqual({
    id: "r1",
    commonTastes: ["러닝"],
    members: [{ ...member, met: true }],
  });
});

test("매칭 성공 창에 보여줄 공통 취향의 이름만 불러온다", async () => {
  const { getCommonTastes } = await import("@/lib/api");
  const calls = stubRpc([{ id: 2, category: "sports", name: "러닝" }, { id: 27, category: "food", name: "한식" }]);
  expect(await getCommonTastes("r1")).toEqual(["러닝", "한식"]);
  expect(calls).toEqual([{ path: "/rest/v1/rpc/common_tastes", body: { p_room_id: "r1" } }]);
});

test("그룹원이 아니거나 주소가 잘못된 방은 null을 돌려준다", async () => {
  const { getRoom } = await import("@/lib/api");
  stubRpc([]);
  expect(await getRoom("r1")).toBeNull();
  vi.stubGlobal("fetch", async () =>
    Response.json({ code: "22P02", message: "invalid input syntax for type uuid" }, { status: 400 }),
  );
  expect(await getRoom("잘못된-주소")).toBeNull();
});

test("최근 메시지를 오래된 순서로 돌려준다", async () => {
  const { getMessages } = await import("@/lib/api");
  stubRpc([{ id: 3 }, { id: 2 }]); // DB는 최신순으로 준다
  expect((await getMessages("r1")).map((x) => x.id)).toEqual([2, 3]);
});

test("메시지는 방과 내용만 보낸다", async () => {
  const { sendMessage } = await import("@/lib/api");
  const calls = stubRpc(null);
  await sendMessage("r1", "안녕하세요");
  expect(calls).toEqual([{ path: "/rest/v1/messages", body: { room_id: "r1", body: "안녕하세요" } }]);
});

test("정산을 불러와 입금 여부와 완료 여부를 계산한다", async () => {
  const { getSettlements } = await import("@/lib/api");
  const row = { id: 2, payer_id: "u1", title: "카페", total: 20000, member_count: 4, per_person: 5000, created_at: "t" };
  const paid = { user_id: "u2", paid_at: "2027-01-02" };
  stubRpc([
    { ...row, settlement_shares: [paid, { user_id: "u3", paid_at: null }] },
    { ...row, id: 1, settlement_shares: [paid] },
  ]);
  expect(await getSettlements("r1")).toEqual([
    { ...row, done: false, shares: [{ user_id: "u2", paid: true }, { user_id: "u3", paid: false }] },
    { ...row, id: 1, done: true, shares: [{ user_id: "u2", paid: true }] },
  ]);
});

test("정산 요청과 입금 확인은 각각의 DB 함수를 부른다", async () => {
  const { confirmPayment, createSettlement } = await import("@/lib/api");
  const calls = stubRpc(null);
  await createSettlement("r1", "저녁 식사", 48000);
  await confirmPayment(3, "u2");
  expect(calls).toEqual([
    { path: "/rest/v1/rpc/create_settlement", body: { p_room_id: "r1", p_title: "저녁 식사", p_total: 48000 } },
    { path: "/rest/v1/rpc/confirm_payment", body: { p_settlement_id: 3, p_user_id: "u2" } },
  ]);
});

test("약속이 없으면 null을, 있으면 동의한 사람과 진행 상태를 돌려준다", async () => {
  const { getAppointment } = await import("@/lib/api");
  const row = { id: 1, proposer_id: "u1", meet_at: "2099-01-01T09:30:00+00:00", place: "오리연못 앞", memo: null };
  const agreements = { appointment_agreements: [{ user_id: "u1" }, { user_id: "u2" }] };
  const load = (over: object) => {
    stubRpc([{ ...row, confirmed_at: null, ...agreements, ...over }]);
    return getAppointment("r1");
  };
  expect(await load({})).toEqual({ ...row, state: "pending", agreed: ["u1", "u2"] });
  const past = "2020-01-01T09:30:00+00:00";
  expect((await load({ meet_at: past }))?.state).toBe("expired");
  expect((await load({ meet_at: past, confirmed_at: past }))?.state).toBe("confirmed"); // 확정된 약속은 끝나지 않는다

  stubRpc([]);
  expect(await getAppointment("r1")).toBeNull();
});

test("약속 제안은 한국 시각으로 보내고, 동의는 약속 번호만 보낸다", async () => {
  const { agreeAppointment, proposeAppointment } = await import("@/lib/api");
  const calls = stubRpc(null);
  await proposeAppointment("r1", { date: "2099-01-01", time: "18:30", place: "오리연못 앞", memo: "" });
  await agreeAppointment(3);
  expect(calls).toEqual([
    {
      path: "/rest/v1/rpc/propose_appointment",
      body: { p_room_id: "r1", p_meet_at: "2099-01-01T18:30:00+09:00", p_place: "오리연못 앞", p_memo: "" },
    },
    { path: "/rest/v1/rpc/agree_appointment", body: { p_appointment_id: 3 } },
  ]);
});

test("가장 최근 사다리 타기를 불러오고, 한 적이 없으면 null을 돌려준다", async () => {
  const { getLadder } = await import("@/lib/api");
  const game = { id: 2, starter_id: "u1", players: ["u1", "u2"], missions: ["커피 사기", "통과"], rungs: [0, 0] };
  const urls: URL[] = [];
  let rows: unknown[] = [game];
  vi.stubGlobal("fetch", async (url: string | URL) => {
    urls.push(new URL(url));
    return Response.json(rows);
  });
  expect(await getLadder("r1")).toEqual(game);
  expect(Object.fromEntries(urls[0].searchParams)).toMatchObject({ room_id: "eq.r1", order: "id.desc", limit: "1" });
  rows = [];
  expect(await getLadder("r1")).toBeNull();
});

test("사다리 타기를 시작할 때 적은 항목과 마지막으로 본 게임 번호를 함께 보낸다", async () => {
  const { startLadder } = await import("@/lib/api");
  const calls = stubRpc(3);
  await startLadder("r1", ["커피 사기", "", "", ""], null);
  await startLadder("r1", ["", "설거지", "", ""], 2);
  expect(calls).toEqual([
    { path: "/rest/v1/rpc/start_ladder", body: { p_room_id: "r1", p_items: ["커피 사기", "", "", ""], p_seen_id: null } },
    { path: "/rest/v1/rpc/start_ladder", body: { p_room_id: "r1", p_items: ["", "설거지", "", ""], p_seen_id: 2 } },
  ]);
});
