"use client";

import { useEffect, useRef } from "react";

type Props = { taste?: string; onEnter: () => void; onClose: () => void };

// 화면 이동만 묻는다. 무엇을 눌러도 매칭과 채팅방은 유지된다.
export function MatchNotice({ taste, onEnter, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="match-notice-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="card m-auto w-[calc(100%-3rem)] max-w-md text-center text-ink backdrop:bg-ink/40"
    >
      <h2 id="match-notice-title" className="text-xl font-bold">
        매칭 성공!
      </h2>
      {taste && <p className="tag mt-2">공통 취향 · {taste}</p>}
      <p className="mt-2">채팅으로 넘어가시겠습니까?</p>
      <div className="mt-6 grid grid-cols-2 gap-2">
        <button type="button" className="action" onClick={onEnter}>
          채팅하기
        </button>
        <button type="button" className="action-outline" onClick={onClose}>
          나중에
        </button>
      </div>
    </dialog>
  );
}
