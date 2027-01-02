"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { ProfileForm } from "@/components/ProfileForm";
import { signOut } from "@/lib/api";
import { errorText } from "@/lib/errors";

export default function ProfilePage() {
  const router = useRouter();

  return (
    <AuthGate allowNoProfile>
      {(profile) => (
        <main className="site-width py-6 md:py-10">
          <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-[32px] font-black md:text-[38px]">{profile ? "프로필 수정" : "프로필 작성"}</h1>
              <p className="mt-1 text-sm text-muted">기본 정보와 선호를 입력하고, 나를 나타내는 취향을 골라 주세요.</p>
            </div>
            {!profile && <SignOutButton />}
          </header>
          <ProfileForm profile={profile} onSaved={() => router.replace("/")} />
        </main>
      )}
    </AuthGate>
  );
}

// 프로필을 만들기 전에도 다른 계정으로 바꿀 수 있게 한다. 로그아웃하면 AuthGate가 로그인 화면으로 보낸다.
function SignOutButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSignOut() {
    setBusy(true);
    setError("");
    try {
      await signOut();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }

  return (
    <div className="grid justify-items-end gap-1">
      <button type="button" className="action-outline" disabled={busy} onClick={handleSignOut}>로그아웃</button>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
