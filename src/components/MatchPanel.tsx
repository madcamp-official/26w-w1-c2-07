"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { cancelMatch, getMatchStatus, onMatched, requestMatch } from "@/lib/api";
import { errorText } from "@/lib/errors";
import { isNoticeSeen, markNoticeSeen } from "@/lib/match-notice";
import type { MatchStatus } from "@/lib/types";
import { MatchNotice } from "./MatchNotice";

// 다른 사람의 대기 여부는 실시간으로 받을 수 없어 주기적으로 다시 불러온다.
const REFRESH_MS = 15_000;

export function MatchPanel() {
  const router = useRouter();
  const [status, setStatus] = useState<MatchStatus | null>(null);
  const [noticeRoom, setNoticeRoom] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lastRequest = useRef(0);

  const refresh = useCallback(async () => {
    const request = ++lastRequest.current;
    try {
      const next = await getMatchStatus();
      // 늦게 도착한 이전 응답이 최신 상태를 덮어쓰지 않게 한다.
      if (request !== lastRequest.current) return;
      setStatus(next);
      setNoticeRoom(next.room_id && !isNoticeSeen(next.room_id) ? next.room_id : null);
      setError("");
    } catch (e) {
      if (request === lastRequest.current) setError(errorText(e));
    }
  }, []);

  useEffect(() => {
    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    refreshIfVisible();
    const unsubscribe = onMatched(refresh);
    const timer = setInterval(refreshIfVisible, REFRESH_MS);
    document.addEventListener("visibilitychange", refreshIfVisible);
    return () => {
      unsubscribe();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, [refresh]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
      await refresh();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  function closeNotice(roomId: string) {
    markNoticeSeen(roomId);
    setNoticeRoom(null);
  }

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-gray-300 p-5">
      {!status && !error && <p role="status">불러오는 중...</p>}
      {status && (
        <div aria-live="polite">
          <h2 className="text-lg font-bold">{TITLES[status.state]}</h2>
          {status.state !== "matched" && (
            <p className="mt-1 text-sm text-gray-600">지금 {status.waiting_count}명이 기다리고 있어요</p>
          )}
        </div>
      )}
      {status?.state === "idle" && (
        <button type="button" className="btn" disabled={busy} onClick={() => run(requestMatch)}>
          매칭 신청
        </button>
      )}
      {status?.state === "waiting" && (
        <button
          type="button"
          className="p-3 underline disabled:opacity-50"
          disabled={busy}
          onClick={() => run(cancelMatch)}
        >
          매칭 취소
        </button>
      )}
      {status?.room_id && (
        <Link href={`/rooms/${status.room_id}`} className="btn">
          채팅방 가기
        </Link>
      )}
      {status && !status.room_id && status.last_room_id && (
        <Link href={`/rooms/${status.last_room_id}`} className="text-center text-sm underline">
          지난 채팅방 보기
        </Link>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      {noticeRoom && (
        <MatchNotice
          roomId={noticeRoom}
          onEnter={() => {
            closeNotice(noticeRoom);
            router.push(`/rooms/${noticeRoom}`);
          }}
          onClose={() => closeNotice(noticeRoom)}
        />
      )}
    </section>
  );
}

const TITLES = {
  idle: "나와 잘 맞는 4명을 만나보세요",
  waiting: "잘 맞는 4명을 찾고 있어요",
  matched: "매칭 완료",
};
