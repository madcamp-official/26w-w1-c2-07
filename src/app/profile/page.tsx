"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthGate } from "@/components/AuthGate";
import { ProfileForm } from "@/components/ProfileForm";
import { SiteFrame } from "@/components/SiteFrame";

export default function ProfilePage() {
  const router = useRouter();

  return (
    <AuthGate allowNoProfile>
      {(profile) => (
        <SiteFrame>
          <main className="site-width py-6 md:py-10">
            <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-[32px] font-black md:text-[38px]">{profile ? "프로필 수정" : "프로필 작성"}</h1>
                <p className="mt-1 text-sm text-muted">기본 정보와 선호를 입력하고, 나를 나타내는 취향을 골라 주세요.</p>
              </div>
            {profile && (
                <Link href="/" className="action-outline">← 홈</Link>
            )}
            </header>
            <ProfileForm profile={profile} onSaved={() => router.replace("/")} />
          </main>
        </SiteFrame>
      )}
    </AuthGate>
  );
}
