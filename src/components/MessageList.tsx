"use client";

import { useLayoutEffect, useRef } from "react";
import type { Member, Message } from "@/lib/types";

const NEAR_BOTTOM_PX = 80;
const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Seoul" });

const formatDate = new Intl.DateTimeFormat("ko-KR", { dateStyle: "long", timeZone: "Asia/Seoul" });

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
      className="mt-3 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto rounded-lg py-2 focus-visible:outline-brand"
    >
      {messages.length === 0 && <p className="text-center text-sm text-muted">첫 메시지를 보내 보세요.</p>}
      {messages.map((message, index) => {
        const date = formatDate.format(new Date(message.created_at));
        const previous = messages[index - 1];
        const dateChanged = !previous || date !== formatDate.format(new Date(previous.created_at));
        const dateLabel = date === formatDate.format(new Date()) ? "오늘" : date;
        const mine = message.user_id !== null && message.user_id === myId;
        const name = message.user_id ? names.get(message.user_id) ?? "그룹원" : "";
        if (message.user_id === null) {
          return (
            <div key={message.id} className="grid justify-items-center gap-3 text-center">
              {dateChanged && <span className="tag">{dateLabel}</span>}
              <p className="text-xs text-muted">{message.body}</p>
            </div>
          );
        }
        return (
          <div key={message.id} className="flex flex-col gap-2">
            {dateChanged && <span className="tag self-center">{dateLabel}</span>}
            <div className={`flex max-w-[82%] flex-col gap-1 ${mine ? "items-end self-end" : "self-start"}`}>
              <p className="text-xs font-medium text-muted">
                {name} · <time dateTime={message.created_at}>{formatTime(message.created_at)}</time>
              </p>
              <p className={`w-fit rounded-xl px-4 py-3 text-sm whitespace-pre-wrap [overflow-wrap:anywhere] ${mine ? "bg-brand text-white" : "bg-brand-soft"}`}>
                {message.body}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
