"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cancelMatch, getCommonTastes, getMatchStatus, onMatched, requestMatch } from "@/lib/api";
import { errorText } from "@/lib/errors";
import { isNoticeSeen, markNoticeSeen } from "@/lib/match-notice";
import type { MatchStatus } from "@/lib/types";
import { BalanceGame } from "./BalanceGame";
import { MatchNotice } from "./MatchNotice";
import { CAMP_NAME } from "./SiteFrame";

// 다른 사람의 대기 여부는 실시간으로 받을 수 없어 주기적으로 다시 불러온다.
const REFRESH_MS = 15_000;

export function MatchPanel({ profileCard }: { profileCard: (waiting: boolean) => ReactNode }) {
  const router = useRouter();
  const [status, setStatus] = useState<MatchStatus | null>(null);
  const [noticeRoom, setNoticeRoom] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [commonTaste, setCommonTaste] = useState<{ roomId: string; name?: string }>();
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

  const roomId = status?.room_id;
  useEffect(() => {
    if (!roomId) return;
    let active = true;
    getCommonTastes(roomId).then(
      ([name]) => { if (active) setCommonTaste({ roomId, name }); },
      () => {},
    );
    return () => { active = false; };
  }, [roomId]);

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

  const state = status?.state ?? "idle";
  const waiting = state === "waiting";
  const matched = state === "matched";
  const taste = commonTaste?.roomId === roomId ? commonTaste?.name : undefined;

  return (
    <main className="site-width grid items-stretch gap-6 pb-12 pt-6 lg:grid-cols-[minmax(0,620fr)_minmax(0,564fr)] lg:gap-8 lg:pb-[90px] lg:pt-[50px]">
        <section className="relative min-h-[220px] overflow-hidden rounded-[26px] bg-brand px-6 py-6 text-white md:min-h-[248px] md:px-8 lg:col-start-1 lg:row-start-1">
          <p className="text-xs font-bold text-accent md:text-sm">{CAMP_NAME}</p>
          <h1 className="relative z-10 mt-3 w-fit text-[clamp(24px,4vw,42px)] leading-tight font-black">
            거위 하나, 둘, 셋,<br /><span className="text-accent">너까지 넷!</span>
          </h1>
          <p className="relative z-10 mt-4 max-w-[50%] text-sm break-keep">
            {waiting ? "취향이 통하는 친구들을 찾고 있어요. 매칭되면 알려드릴게요." : "취향이 통하는 캠프 친구들과 첫 약속을 잡아보세요."}
          </p>
          <Image src={HERO_IMAGES[state]} alt="" width={278} height={204} className="absolute right-[5%] bottom-[7%] h-auto w-[42%]" />
        </section>
      <div className="grid content-start gap-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <section aria-label="매칭 대기실" className="card flex min-h-[320px] flex-col gap-3 md:min-h-[442px] md:p-[37px]">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xl font-black">{waiting ? "매칭 대기실" : matched ? "내 그룹" : ""}</p>
            <span className="tag">{waiting ? "매칭 진행 중" : matched ? "4인 그룹" : "신청 가능"}</span>
          </div>
          <div aria-live="polite" className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            {!status && !error && <p role="status">불러오는 중...</p>}
            {status && (
              <>
                {waiting && <Image src="/match-spinner.svg" width={84} height={84} alt="" className="mb-1 motion-safe:animate-spin" />}
                <h2 className={waiting ? "text-2xl font-black" : "text-4xl font-black"}>
                  {waiting ? "매칭 대기 중" : matched ? "거위넷 모임" : "매칭 대기실"}
                </h2>
                {waiting && <p className="text-sm text-muted">현재 대기 인원 <strong className="ml-2 text-2xl text-brand">{status.waiting_count}명</strong></p>}
                {matched && taste && <p className="text-sm text-muted">공통 취향 <span className="tag ml-2">{taste}</span></p>}
              </>
            )}
          </div>
          {error && <p role="alert" className="text-sm font-bold text-red-700">{error}</p>}
          {status && !matched && (
            <p className="text-center text-sm text-muted">
              {waiting ? "4명 모두가 같은 취향을 하나 이상 공유하는 그룹을 찾아요." : "성별 조건에 맞고 공통 취향이 있는 4인 그룹을 찾아드려요."}
            </p>
          )}
          {status?.state === "idle" && <button type="button" className="action" disabled={busy} onClick={() => run(requestMatch)}>내 거위 무리 찾기</button>}
          {waiting && <button type="button" className="action-outline" disabled={busy} onClick={() => run(cancelMatch)}>매칭 취소하기</button>}
          {roomId && <Link href={`/rooms/${roomId}`} className="action">채팅 참여하기</Link>}
          {!status && error && <button type="button" className="action-outline" onClick={refresh}>다시 시도</button>}
        </section>
        {waiting ? <BalanceGame /> : <section className="card grid min-h-[140px] content-center gap-1 bg-[#f0f5ff] md:min-h-[176px]">
          <h2 className="text-lg font-black">{matched ? "그룹 채팅에서 첫 약속을 잡아보세요" : "매칭 대기 중에 밸런스 게임에 참여할 수 있어요"}</h2>
          <p className="text-sm text-muted">{matched ? "약속 제안, 정산, 미니게임을 함께 이용할 수 있어요." : "5초 안에 투표하면 선택지별 인원수를 볼 수 있어요."}</p>
        </section>}
      </div>
      <div className="lg:col-start-1 lg:row-start-2">{profileCard(waiting)}</div>
      {noticeRoom && (
        <MatchNotice
          taste={taste}
          onEnter={() => {
            closeNotice(noticeRoom);
            router.push(`/rooms/${noticeRoom}`);
          }}
          onClose={() => closeNotice(noticeRoom)}
        />
      )}
    </main>
  );
}

const HERO_IMAGES = {
  idle: "/match-idle.svg",
  waiting: "/match-waiting.svg",
  matched: "/match-active.svg",
};
