"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { isSignedIn, signIn, signUp } from "@/lib/api";
import { errorText } from "@/lib/errors";

export default function LoginPage() {
  const router = useRouter();
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // 이미 로그인되어 있으면 홈으로 보낸다.
  useEffect(() => {
    let active = true;
    isSignedIn().then(
      (signedIn) => active && signedIn && router.replace("/"),
      () => {}, // 확인하지 못하면 로그인 화면을 그대로 보여준다
    );
    return () => {
      active = false;
    };
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const text = (name: string) => String(form.get(name) ?? "");
    setError("");
    setBusy(true);
    try {
      if (isNew) await signUp(text("login_id"), text("password"), text("join_code"));
      else await signIn(text("login_id"), text("password"));
      formElement.reset(); // 화면을 떠나도 입력값이 남기 때문에 비운다
      setIsNew(false);
      router.replace("/");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">취향 매칭</h1>
        <p className="mt-1 text-gray-600">취향이 맞는 캠프 친구를 만나보세요.</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="field">
          아이디
          <input
            name="login_id"
            className="input"
            required
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
          />
          {isNew && <span className="font-normal text-gray-600">영문 소문자와 숫자 4~20자</span>}
        </label>
        <label className="field">
          비밀번호
          <input
            name="password"
            type="password"
            className="input"
            required
            minLength={isNew ? 6 : undefined}
            autoComplete={isNew ? "new-password" : "current-password"}
          />
          {isNew && (
            <span className="font-normal text-gray-600">6자 이상. 잊으면 직접 찾을 수 없으니 기억해주세요.</span>
          )}
        </label>
        {isNew && (
          <label className="field">
            참여 코드
            <input name="join_code" className="input" required autoComplete="off" autoCapitalize="none" />
          </label>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <button type="submit" className="btn" disabled={busy}>
          {busy ? "잠시만요..." : isNew ? "가입하기" : "로그인"}
        </button>
      </form>

      <button
        type="button"
        className="p-2 text-sm underline"
        onClick={() => {
          setIsNew(!isNew);
          setError("");
        }}
      >
        {isNew ? "이미 가입했어요" : "처음이에요"}
      </button>
    </main>
  );
}
