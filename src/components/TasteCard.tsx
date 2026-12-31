import Link from "next/link";
import type { TasteStatus } from "@/lib/types";

const DESCRIPTIONS = {
  idle: (count: number) => `대기 ${count}/3명`,
  waiting: (count: number) => `대기 ${count}/3명 · 3명이 모이면 방이 열려요`,
  matched: () => "매칭 완료",
};

type Props = { taste: TasteStatus; busy: boolean; onJoin: () => void; onCancel: () => void };

export function TasteCard({ taste, busy, onJoin, onCancel }: Props) {
  return (
    <li className="flex items-center justify-between gap-3 rounded-xl border border-gray-300 p-4">
      <div>
        <h3 className="font-bold">{taste.name}</h3>
        <p className="text-sm text-gray-600">{DESCRIPTIONS[taste.state](taste.waiting_count)}</p>
      </div>
      {taste.state === "matched" ? (
        <Link href={`/rooms/${taste.room_id}`} className="btn shrink-0" aria-label={`${taste.name} 채팅방 가기`}>
          채팅방 가기
        </Link>
      ) : taste.state === "waiting" ? (
        <button
          type="button"
          className="shrink-0 p-3 underline disabled:opacity-50"
          disabled={busy}
          onClick={onCancel}
          aria-label={`${taste.name} 매칭 취소`}
        >
          취소
        </button>
      ) : (
        <button
          type="button"
          className="btn shrink-0"
          disabled={busy}
          onClick={onJoin}
          aria-label={`${taste.name} 매칭 신청`}
        >
          매칭 신청
        </button>
      )}
    </li>
  );
}
