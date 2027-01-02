"use client";

import { useLayoutEffect, useRef } from "react";
import type { Member, Message } from "@/lib/types";

const NEAR_BOTTOM_PX = 80;
const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" });

type Props = { messages: Message[]; members: Member[]; myId: string | null };

export function MessageList({ messages, members, myId }: Props) {
  const listRef = useRef<HTMLDivElement>(null);
  const nearBottom = useRef(true);
  const names = new Map(members.map((member) => [member.id, member.name]));

  // 이전 대화를 읽는 중이면 화면을 움직이지 않고, 맨 아래를 보고 있을 때만 따라간다.
  useLayoutEffect(() => {
    const list = listRef.current;
    const isMine = messages.at(-1)?.user_id === myId;
    if (list && (nearBottom.current || isMine)) list.scrollTop = list.scrollHeight;
  }, [messages, myId]);

  function handleScroll() {
    const list = listRef.current;
    if (list) nearBottom.current = list.scrollHeight - list.scrollTop - list.clientHeight < NEAR_BOTTOM_PX;
  }

  return (
    <div
      ref={listRef}
      onScroll={handleScroll}
      role="log"
      aria-label="대화"
      tabIndex={0}
      className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4"
    >
      {messages.map((message) => {
        if (message.user_id === null) {
          return (
            <p key={message.id} className="self-center text-center text-sm text-gray-600">
              {message.body}
            </p>
          );
        }
        const mine = message.user_id === myId;
        return (
          <div key={message.id} className={`flex max-w-[80%] flex-col gap-1 ${mine ? "items-end self-end" : "self-start"}`}>
            {!mine && <span className="text-sm font-medium">{names.get(message.user_id) ?? "그룹원"}</span>}
            <p
              className={`w-fit rounded-2xl px-4 py-2 whitespace-pre-wrap [overflow-wrap:anywhere] ${
                mine ? "bg-gray-900 text-white" : "bg-gray-100"
              }`}
            >
              {message.body}
            </p>
            <time dateTime={message.created_at} className="text-xs text-gray-600">
              {formatTime(message.created_at)}
            </time>
          </div>
        );
      })}
    </div>
  );
}
