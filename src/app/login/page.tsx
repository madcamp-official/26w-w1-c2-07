"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { isSignedIn, signIn, signUp } from "@/lib/api";
import { errorText } from "@/lib/errors";
import { CAMP_NAME, SiteFrame } from "@/components/SiteFrame";
import styles from "./login.module.css";

export default function LoginPage() {
  const router = useRouter();
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState("");
  const [passwordMismatch, setPasswordMismatch] = useState(false);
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
    if (busy) return;

    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const text = (name: string) => String(form.get(name) ?? "");
    const password = text("password");
    setError("");
    setPasswordMismatch(false);

    if (isNew && password !== text("password_confirmation")) {
      setPasswordMismatch(true);
      const confirmation = formElement.elements.namedItem("password_confirmation");
      if (confirmation instanceof HTMLInputElement) confirmation.focus();
      return;
    }

    setBusy(true);
    try {
      if (isNew) await signUp(text("login_id"), password, text("join_code"));
      else await signIn(text("login_id"), password);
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
    <SiteFrame>
      <main className={`site-width ${styles.main}`}>
        <section className={styles.hero} aria-labelledby="login-hero-title">
          <p className={styles.heroCamp}>{CAMP_NAME}</p>
          <h2 className={styles.heroTitle} id="login-hero-title">
            거위 하나, 둘, 셋,<br />
            <span>너까지 넷!</span>
          </h2>
          <p className={styles.heroCopy}>
            취향이 통하는 캠프 친구들과 첫 약속을 잡아보세요.
          </p>
          <Image
            src="/goose-pond.svg"
            alt=""
            width={410}
            height={301}
            className={styles.heroImage}
          />
        </section>

        <form
          method="post"
          onSubmit={handleSubmit}
          className={styles.form}
          aria-labelledby="auth-title"
          aria-busy={busy}
        >
          <h1 id="auth-title">{isNew ? "회원가입" : "로그인"}</h1>
          <p className={styles.description}>
            {isNew ? "캠프에서 받은 참여 코드를 준비해 주세요." : "거위넷에 오신 걸 환영해요."}
          </p>

          <label className={styles.field}>
            아이디
            <input
              name="login_id"
              placeholder="영문 소문자와 숫자 4–20자"
              required
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
            />
          </label>
          <label className={styles.field}>
            비밀번호
            <input
              key={String(isNew)}
              name="password"
              type="password"
              placeholder="비밀번호 입력"
              required
              minLength={isNew ? 6 : undefined}
              autoComplete={isNew ? "new-password" : "current-password"}
            />
          </label>
          {isNew && (
            <>
              <label className={styles.field}>
                비밀번호 확인
                <input
                  name="password_confirmation"
                  type="password"
                  placeholder="비밀번호 다시 입력"
                  required
                  autoComplete="new-password"
                  aria-invalid={passwordMismatch || undefined}
                  aria-describedby={passwordMismatch ? "password-mismatch" : undefined}
                  onChange={() => setPasswordMismatch(false)}
                />
              </label>
              {passwordMismatch && (
                <p id="password-mismatch" role="alert" className={styles.error}>
                  비밀번호 확인이 일치하지 않아요.
                </p>
              )}
              <label className={styles.field}>
                참여 코드
                <input
                  name="join_code"
                  placeholder="캠프 참여 코드"
                  required
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                />
              </label>
            </>
          )}
          {error && <p role="alert" className={styles.error}>{error}</p>}
          <button type="submit" className={styles.primary} disabled={busy}>
            {busy ? "잠시만요..." : isNew ? "가입하기" : "로그인"}
          </button>
          <button
            type="button"
            className={styles.secondary}
            disabled={busy}
            onClick={() => {
              setIsNew(!isNew);
              setError("");
              setPasswordMismatch(false);
            }}
          >
            {isNew ? "로그인으로 돌아가기" : "회원가입"}
          </button>
        </form>
      </main>

    </SiteFrame>
  );
}
