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
    Response.json({ code: "P0001", message: "NO_TASTE", details: null, hint: null }, { status: 400 }),
  );
  const { saveProfile } = await import("@/lib/api");
  const profile = { name: "홍길동", age: 20, class_no: 1, mbti: null, taste_ids: [] };

  const error = await saveProfile(profile, "code").catch((e: unknown) => e);

  expect(error).toBeInstanceOf(Error);
  expect((error as Error).message).toBe("NO_TASTE");
});

function stubRpc(result: unknown) {
  const calls: { path: string; body: unknown }[] = [];
  vi.stubGlobal("fetch", async (url: string | URL, init?: RequestInit) => {
    calls.push({ path: new URL(url).pathname, body: JSON.parse(String(init?.body ?? "{}")) });
    return Response.json(result);
  });
  return calls;
}

test("매칭을 신청하면 방 id를, 대기 상태면 null을 돌려준다", async () => {
  const { joinTaste } = await import("@/lib/api");

  const calls = stubRpc("room-1");
  expect(await joinTaste(3)).toBe("room-1");
  expect(calls).toEqual([{ path: "/rest/v1/rpc/join_taste", body: { p_taste_id: 3 } }]);

  stubRpc(null);
  expect(await joinTaste(3)).toBeNull();
});

test("매칭 신청을 취소한다", async () => {
  const { cancelTaste } = await import("@/lib/api");
  const calls = stubRpc(null);
  await cancelTaste(3);
  expect(calls).toEqual([{ path: "/rest/v1/rpc/cancel_taste", body: { p_taste_id: 3 } }]);
});

test("내 취향별 매칭 상태를 불러온다", async () => {
  const { getTasteStatus } = await import("@/lib/api");
  const rows = [
    { taste_id: 1, name: "운동", category: "hobby", state: "waiting", waiting_count: 2, room_id: null },
  ];
  const calls = stubRpc(rows);
  expect(await getTasteStatus()).toEqual(rows);
  expect(calls[0].path).toBe("/rest/v1/rpc/my_taste_status");
});
