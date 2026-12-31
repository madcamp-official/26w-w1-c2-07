"use client";

import Link from "next/link";
import { AuthGate } from "@/components/AuthGate";

// 채팅 화면(Task 5)을 만들기 전까지 쓰는 임시 화면
export default function RoomPage() {
  return (
    <AuthGate>
      {() => (
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
          <h1 className="text-2xl font-bold">매칭됐어요!</h1>
          <p>채팅 화면은 준비하고 있어요.</p>
          <Link href="/" className="btn">
            홈으로
          </Link>
        </main>
      )}
    </AuthGate>
  );
}
