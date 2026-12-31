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
