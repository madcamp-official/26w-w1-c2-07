"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { getMessages, getMyId, getRoom, onMessage, sendMessage } from "@/lib/api";
import { errorText } from "@/lib/errors";
import { mergeMessages } from "@/lib/messages";
import type { Message, Room } from "@/lib/types";
import { MessageInput } from "./MessageInput";
import { MessageList } from "./MessageList";

// 실시간 연결이 안 될 때도 대화가 이어지도록 주기적으로 확인한다.
const REFRESH_MS = 15_000;

export function ChatRoom({ roomId }: { roomId: string }) {
  const [room, setRoom] = useState<Room | null | undefined>(undefined); // undefined: 불러오는 중
  const [myId, setMyId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState("");
  const lastId = useRef<number | undefined>(undefined);

  const addMessages = useCallback(
    (incoming: Message[]) => {
      if (incoming.length === 0) return;
      setMessages((current) => mergeMessages(current, incoming));
      // 새 그룹원이 들어오면 시스템 메시지가 온다.
      if (incoming.some((message) => message.user_id === null)) {
        getRoom(roomId).then(setRoom, () => {}); // 실패해도 대화는 계속한다
      }
    },
    [roomId],
  );

  // 마지막으로 불러온 메시지 이후를 가져온다. 연결이 끊긴 동안의 메시지도 여기서 채워진다.
  const refresh = useCallback(async () => {
    try {
      const incoming = await getMessages(roomId, lastId.current);
      lastId.current = Math.max(lastId.current ?? 0, ...incoming.map((message) => message.id));
      addMessages(incoming);
      setError("");
    } catch (e) {
      setError(errorText(e));
    }
  }, [roomId, addMessages]);

  const load = useCallback(async () => {
    try {
      const [id, found] = await Promise.all([getMyId(), getRoom(roomId)]);
      setMyId(id);
      setRoom(found);
      setError("");
    } catch (e) {
      setError(errorText(e));
    }
  }, [roomId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 상태는 응답을 받은 뒤에만 바뀐다
    load();
  }, [load]);

  const canEnter = Boolean(room);
  useEffect(() => {
    if (!canEnter) return;
    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const unsubscribe = onMessage(roomId, (message) => addMessages([message]), refresh);
    refreshIfVisible();
    const timer = setInterval(refreshIfVisible, REFRESH_MS);
    document.addEventListener("visibilitychange", refreshIfVisible);
    return () => {
      unsubscribe();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, [canEnter, roomId, addMessages, refresh]);

  if (!room) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button type="button" className="btn" onClick={load}>
              다시 시도
            </button>
          </>
        ) : room === null ? (
          <>
            <h1 className="text-xl font-bold">들어갈 수 없는 방이에요.</h1>
            <Link href="/" className="btn">
              홈으로
            </Link>
          </>
        ) : (
          <p role="status">불러오는 중...</p>
        )}
      </main>
    );
  }

  return (
    <main className="mx-auto flex h-dvh w-full max-w-md flex-col">
      <header className="border-b border-gray-300 p-4">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-lg font-bold">공통 취향: {room.tasteName}</h1>
          <Link href="/" className="p-2 text-sm underline">
            홈으로
          </Link>
        </div>
        <details>
          <summary className="cursor-pointer py-1 text-sm text-gray-600">그룹원 {room.members.length}명</summary>
          <ul className="mt-2 flex flex-col gap-1 text-sm">
            {room.members.map((member) => (
              <li key={member.id}>
                {member.name}
                {member.id === myId && " (나)"} · {member.class_no}분반 · {member.mbti ?? "MBTI 모름"}
              </li>
            ))}
          </ul>
        </details>
      </header>
      {error && (
        <p role="alert" className="p-3 text-center text-sm text-red-700">
          {error}
        </p>
      )}
      <MessageList messages={messages} members={room.members} myId={myId} />
      <MessageInput
        onSend={async (body) => {
          await sendMessage(roomId, body);
          await refresh();
        }}
      />
    </main>
  );
}
