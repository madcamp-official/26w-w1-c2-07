"use client";

import { useEffect, useRef, useState } from "react";
import { getCommonTastes } from "@/lib/api";

type Props = { roomId: string; onEnter: () => void; onClose: () => void };

// 화면 이동만 묻는다. 무엇을 눌러도 매칭과 채팅방은 유지된다.
export function MatchNotice({ roomId, onEnter, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tastes, setTastes] = useState<string[]>([]);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  useEffect(() => {
    let active = true;
    getCommonTastes(roomId).then(
      (names) => active && setTastes(names),
      () => {}, // 불러오지 못해도 안내는 그대로 보여준다
    );
    return () => {
      active = false;
    };
  }, [roomId]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="match-notice-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto w-[calc(100%-3rem)] max-w-sm rounded-2xl p-6 text-center backdrop:bg-black/50"
    >
      <h2 id="match-notice-title" className="text-xl font-bold">
        매칭 성공!
      </h2>
      {tastes.length > 0 && <p className="mt-2 text-gray-600">공통 취향: {tastes.join(", ")}</p>}
      <p className="mt-2">채팅으로 넘어가시겠습니까?</p>
      <div className="mt-6 flex flex-col gap-2">
        <button type="button" className="btn" onClick={onEnter}>
          채팅으로 가기
        </button>
        <button type="button" className="p-3 underline" onClick={onClose}>
          나중에
        </button>
      </div>
    </dialog>
  );
}
