"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { confirmMeeting, getMessages, getMyId, getRoom, onMessage, sendMessage } from "@/lib/api";
import { errorText } from "@/lib/errors";
import { mergeMessages } from "@/lib/messages";
import type { Message, Room } from "@/lib/types";
import { LadderPanel } from "./LadderPanel";
import { MessageInput } from "./MessageInput";
import { MessageList } from "./MessageList";
import { useLadder } from "./useLadder";

// 실시간 연결이 안 될 때도 대화가 이어지도록 주기적으로 확인한다.
const REFRESH_MS = 15_000;

export function ChatRoom({ roomId }: { roomId: string }) {
  const [room, setRoom] = useState<Room | null | undefined>(undefined); // undefined: 불러오는 중
  const [ended, setEnded] = useState(false); // 들어와 있는 동안 그룹이 해제됨
  const [myId, setMyId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const lastId = useRef<number | undefined>(undefined);
  const entered = useRef(false);

  // 그룹이 해제되면 그룹원도 방을 볼 수 없어 null이 온다. 늦게 도착한 이전 응답이 방을 되살리지 않게 한다.
  const showRoom = useCallback((found: Room | null) => {
    setRoom((current) => (current === null ? null : found));
    if (found) {
      entered.current = true;
    } else if (entered.current) {
      setEnded(true);
      setMessages([]);
    }
  }, []);

  const addMessages = useCallback((incoming: Message[]) => {
    if (incoming.length > 0) setMessages((current) => mergeMessages(current, incoming));
  }, []);

  // 마지막으로 불러온 메시지 이후를 가져온다. 연결이 끊긴 동안의 메시지도 여기서 채워진다.
  // 해제 소식은 메시지로 받을 수 없어 방도 함께 확인한다.
  const refresh = useCallback(async () => {
    try {
      const [incoming, found] = await Promise.all([getMessages(roomId, lastId.current), getRoom(roomId)]);
      lastId.current = Math.max(lastId.current ?? 0, ...incoming.map((message) => message.id));
      addMessages(incoming);
      showRoom(found);
      setError("");
    } catch (e) {
      setError(errorText(e));
    }
  }, [roomId, addMessages, showRoom]);

  const load = useCallback(async () => {
    try {
      const [id, found] = await Promise.all([getMyId(), getRoom(roomId)]);
      setMyId(id);
      showRoom(found);
      setError("");
    } catch (e) {
      setError(errorText(e));
    }
  }, [roomId, showRoom]);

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
    const handleMessage = (message: Message) => {
      addMessages([message]);
      // 누군가 모임을 확인하면 시스템 메시지가 온다.
      if (message.user_id === null) getRoom(roomId).then(showRoom, () => {}); // 실패해도 대화는 계속한다
    };
    const unsubscribe = onMessage(roomId, handleMessage, refresh);
    refreshIfVisible();
    const timer = setInterval(refreshIfVisible, REFRESH_MS);
    document.addEventListener("visibilitychange", refreshIfVisible);
    return () => {
      unsubscribe();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, [canEnter, roomId, addMessages, showRoom, refresh]);

  const ladder = useLadder(roomId, {
    enabled: canEnter,
    noticeId: messages.findLast((message) => message.user_id === null)?.id,
  });

  async function handleConfirm() {
    setConfirming(true);
    try {
      await confirmMeeting(roomId);
      await refresh();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setConfirming(false);
    }
  }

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
        ) : ended ? (
          <>
            <h1 className="text-xl font-bold">만남이 완료됐어요</h1>
            <p className="text-gray-600">그룹이 해제되었어요. 홈에서 새 매칭을 신청할 수 있어요.</p>
            <Link href="/" className="btn">
              홈으로 돌아가기
            </Link>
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

  const met = room.members.some((member) => member.id === myId && member.met);

  return (
    <div className="mx-auto flex h-[calc(100dvh-var(--site-header-height))] w-full justify-center">
      <main className="flex h-full w-full max-w-md flex-col">
        <header className="border-b border-gray-300 p-4">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-lg font-bold">
              {/* 매칭된 뒤 취향을 바꾸면 모두가 고른 취향이 없을 수 있다 */}
              {room.commonTastes.length > 0 ? `공통 취향: ${room.commonTastes.join(", ")}` : "그룹 채팅"}
            </h1>
            <Link href="/" className="shrink-0 p-2 text-sm underline">
              홈으로
            </Link>
          </div>
          <details open>
            <summary className="cursor-pointer py-1 text-sm text-gray-600">그룹원 {room.members.length}명</summary>
            <ul className="mt-2 flex flex-col gap-1 text-sm">
              {room.members.map((member) => (
                <li key={member.id}>
                  {member.name}
                  {member.id === myId && " (나)"} · {member.age}세 · {member.class_no}분반 · {member.school ?? "학교 미입력"} · {member.mbti ?? "MBTI 모름"}
                </li>
              ))}
            </ul>
          </details>
          <button
            type="button"
            className="mt-2 w-full rounded-lg border border-gray-400 p-3 text-sm font-medium disabled:opacity-50"
            disabled={met || confirming}
            onClick={handleConfirm}
          >
            {met ? "모임을 확인했어요" : "실제로 만났나요? 만났어요"}
          </button>
          <button
            type="button"
            className="mt-2 w-full rounded-lg border border-gray-400 p-3 text-sm font-medium"
            onClick={ladder.show}
          >
            미니게임
          </button>
        </header>
        {error && (
          <p role="alert" className="p-3 text-center text-sm text-red-700">
            {error}
          </p>
        )}
        <MessageList messages={messages} members={room.members} myId={myId} />
        <MessageInput
          onSend={(body) => sendMessage(roomId, body).finally(refresh)} // 실패하면 그룹이 해제된 것일 수도 있다
        />
      </main>
      {ladder.open && (
        <LadderPanel
          roomId={roomId}
          members={room.members}
          myId={myId}
          game={ladder.game}
          playId={ladder.playId}
          onStarted={ladder.refresh}
          onClose={ladder.close}
        />
      )}
    </div>
  );
}
