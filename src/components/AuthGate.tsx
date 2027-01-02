"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { getMyProfile, isSignedIn, onSignedOut } from "@/lib/api";
import { errorText } from "@/lib/errors";
import { TASTE_COUNT, type ProfileInput } from "@/lib/types";

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; profile: ProfileInput | null };

type Props = {
  allowNoProfile?: boolean;
  children: (profile: ProfileInput | null) => ReactNode;
};

// 로그인하지 않았으면 /login, 프로필이 없거나 다 채워지지 않았으면 /profile로 보낸다.
export function AuthGate({ allowNoProfile = false, children }: Props) {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        if (!(await isSignedIn())) {
          if (active) router.replace("/login");
          return;
        }
        const profile = await getMyProfile();
        if (!active) return;
        // 성별이나 학교를 받기 전에 만들었거나, 취향 목록이 바뀌어 취향이 5개가 아닌 프로필도 다시 작성하게 한다.
        const complete = profile?.gender && profile.school && profile.taste_ids.length === TASTE_COUNT;
        if (!complete && !allowNoProfile) router.replace("/profile");
        else setState({ status: "ready", profile });
      } catch (error) {
        if (active) setState({ status: "error", message: errorText(error) });
      }
    }

    load();
    const unsubscribe = onSignedOut(() => router.replace("/login"));

    return () => {
      active = false;
      unsubscribe();
      // Next.js는 떠난 페이지의 상태를 유지하므로, 다른 사람이 로그인했을 때
      // 이전 프로필이 보이지 않도록 비운다.
      setState({ status: "loading" });
    };
  }, [router, allowNoProfile, attempt]);

  if (state.status === "ready") return children(state.profile);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 p-6">
      {state.status === "loading" ? (
        <p role="status">불러오는 중...</p>
      ) : (
        <>
          <p role="alert">{state.message}</p>
          <button type="button" className="btn" onClick={() => setAttempt((n) => n + 1)}>
            다시 시도
          </button>
        </>
      )}
    </main>
  );
}
