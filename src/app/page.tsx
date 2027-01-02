"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { MatchPanel } from "@/components/MatchPanel";
import { SiteFrame } from "@/components/SiteFrame";
import { getTastes, signOut } from "@/lib/api";
import { errorText } from "@/lib/errors";
import type { ProfileInput, Taste } from "@/lib/types";

export default function HomePage() {
  return (
    <AuthGate>
      {(profile) => profile && (
        <SiteFrame>
          <MatchPanel profileCard={(waiting) => <ProfileCard profile={profile} waiting={waiting} />} />
        </SiteFrame>
      )}
    </AuthGate>
  );
}

function ProfileCard({ profile, waiting }: { profile: ProfileInput; waiting: boolean }) {
  const [tastes, setTastes] = useState<Taste[]>([]);
  const [error, setError] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    getTastes().then(setTastes, (e) => setError(errorText(e)));
  }, []);

  async function handleSignOut() {
    setSigningOut(true);
    setError("");
    try {
      await signOut();
    } catch (e) {
      setError(errorText(e));
      setSigningOut(false);
    }
  }

  return (
    <section className="card grid gap-4">
      <h2 className="font-black">내 프로필</h2>
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-brand-soft font-black text-brand">{Array.from(profile.name)[0]}</span>
        <div>
          <p className="font-bold">{profile.name}</p>
          <p className="text-xs text-muted">{profile.class_no}분반 · {profile.gender === "female" ? "여성" : "남성"} · {profile.mbti ?? "MBTI 미입력"}</p>
        </div>
      </div>
      <div>
        <p className="mb-2 text-sm font-bold">선택 취향</p>
        <ul className="flex flex-wrap gap-1.5">
          {tastes.filter((taste) => profile.taste_ids.includes(taste.id)).map((taste) => (
            <li key={taste.id} className="rounded-xl border border-brand bg-brand-soft px-3 py-1.5 text-xs font-bold text-brand">{taste.name}</li>
          ))}
        </ul>
      </div>
      <div>
        <p className="text-sm font-bold">상대 선호</p>
        <p className="mt-1 text-sm text-muted">성별 {profile.gender_preference === "same" ? "동성" : "상관없음"} · MBTI {profile.preferred_mbti}</p>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="grid grid-cols-2 gap-2 border-t border-line pt-4">
        {waiting ? <button type="button" className="action-outline" disabled>프로필 수정</button> : (
          <Link href="/profile" className="action-outline">프로필 수정</Link>
        )}
        <button type="button" className="action-outline" disabled={waiting || signingOut} onClick={handleSignOut}>로그아웃</button>
      </div>
    </section>
  );
}
