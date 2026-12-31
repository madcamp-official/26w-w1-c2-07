import { expect, test } from "vitest";
import { toLoginEmail } from "@/lib/login-id";

test("아이디를 Supabase용 이메일로 바꾼다", () => {
  expect(toLoginEmail("hansung")).toBe("hansung@taste-matching.invalid");
});

test("앞뒤 공백과 대문자는 정리한다 (휴대폰 자동 대문자 대비)", () => {
  expect(toLoginEmail(" Hansung01 ")).toBe("hansung01@taste-matching.invalid");
});

test.each(["", "abc", "a".repeat(21), "한성이다", "han sung", "han@sung", "han_sung"])(
  "형식이 틀린 아이디는 거부한다: %j",
  (loginId) => {
    expect(() => toLoginEmail(loginId)).toThrow("BAD_LOGIN_ID");
  },
);
