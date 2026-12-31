"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { signOut } from "@/lib/api";
import { errorText } from "@/lib/errors";

export default function HomePage() {
  const [error, setError] = useState("");

  return (
    <AuthGate>
      {(profile) =>
        profile && (
          <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 p-6">
            <header>
              <h1 className="text-2xl font-bold">{profile.name}님, 반가워요!</h1>
              <p className="mt-1 text-gray-600">
                {profile.class_no}분반 · {profile.mbti ?? "MBTI 모름"} · 고른 취향 {profile.taste_ids.length}개
              </p>
            </header>
            <p>매칭 신청은 준비하고 있어요.</p>
            <nav className="flex gap-3">
              <Link href="/profile" className="btn">
                프로필 수정
              </Link>
              <button
                type="button"
                className="p-3 underline"
                onClick={() => signOut().catch((e) => setError(errorText(e)))}
              >
                로그아웃
              </button>
            </nav>
            {error && (
              <p role="alert" className="text-sm text-red-700">
                {error}
              </p>
            )}
          </main>
        )
      }
    </AuthGate>
  );
}
