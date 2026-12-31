"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { cancelTaste, getTasteStatus, joinTaste, onMatched } from "@/lib/api";
import { errorText } from "@/lib/errors";
import type { TasteStatus } from "@/lib/types";
import { TasteCard } from "./TasteCard";

// 다른 사람의 대기 여부는 실시간으로 받을 수 없어 주기적으로 다시 불러온다.
const REFRESH_MS = 15_000;

export function TasteList() {
  const router = useRouter();
  const [tastes, setTastes] = useState<TasteStatus[] | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const lastRequest = useRef(0);

  const refresh = useCallback(async () => {
    const request = ++lastRequest.current;
    try {
      const rows = await getTasteStatus();
      // 늦게 도착한 이전 응답이 최신 상태를 덮어쓰지 않게 한다.
      if (request !== lastRequest.current) return;
      setTastes(rows);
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

  async function run(tasteId: number, action: () => Promise<string | null | void>) {
    setBusyId(tasteId);
    setError("");
    try {
      const roomId = await action();
      if (roomId) router.push(`/rooms/${roomId}`);
      else await refresh();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-bold">내 취향으로 매칭하기</h2>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      {!tastes && !error && <p role="status">불러오는 중...</p>}
      <ul className="flex flex-col gap-3">
        {tastes?.map((taste) => (
          <TasteCard
            key={taste.taste_id}
            taste={taste}
            busy={busyId !== null}
            onJoin={() => run(taste.taste_id, () => joinTaste(taste.taste_id))}
            onCancel={() => run(taste.taste_id, () => cancelTaste(taste.taste_id))}
          />
        ))}
      </ul>
    </section>
  );
}
