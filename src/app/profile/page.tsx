"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthGate } from "@/components/AuthGate";
import { ProfileForm } from "@/components/ProfileForm";

export default function ProfilePage() {
  const router = useRouter();

  return (
    <AuthGate allowNoProfile>
      {(profile) => (
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 p-6">
          <header className="flex items-center justify-between">
            <h1 className="text-2xl font-bold">{profile ? "프로필 수정" : "프로필 작성"}</h1>
            {profile && (
              <Link href="/" className="p-2 text-sm underline">
                홈으로
              </Link>
            )}
          </header>
          <ProfileForm profile={profile} onSaved={() => router.replace("/")} />
        </main>
      )}
    </AuthGate>
  );
}
