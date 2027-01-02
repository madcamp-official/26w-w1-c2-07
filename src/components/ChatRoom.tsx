"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { confirmMeeting, getAppointment, getMessages, getMyId, getRoom, getSettlements, onAppointmentChange, onMessage, onSettlementChange, sendMessage } from "@/lib/api";
import { errorText } from "@/lib/errors";
import { mergeMessages } from "@/lib/messages";
import type { Message, Room } from "@/lib/types";
import { AppointmentPanel } from "./AppointmentPanel";
import { LadderPanel } from "./LadderPanel";
import { MeetingPanel } from "./MeetingPanel";
import { MessageInput } from "./MessageInput";
import { MessageList } from "./MessageList";
import { RoomNotices, type NoticeKey } from "./RoomNotices";
import { SettlementPanel } from "./SettlementPanel";
import { SiteFrame } from "./SiteFrame";
import { useLadder } from "./useLadder";
import { useRoomResource } from "./useRoomResource";

// 실시간 연결이 안 될 때도 대화가 이어지도록 주기적으로 확인한다.
const REFRESH_MS = 15_000;
const MENU = [
  { id: "members", label: "그룹원 정보", width: 22.3, height: 19.8 },
  { id: "appointment", label: "약속 제안", width: 21.8195, height: 22.3317 },
  { id: "settlement", label: "N분의 1 정산", width: 22.2409, height: 17.9455 },
  { id: "notice", label: "공지사항 확인", width: 22.3236, height: 21.1782 },
  { id: "ladder", label: "미니게임", width: 22.2294, height: 15.4254 },
  { id: "meeting", label: "만남 완료", width: 22.3, height: 22.3 },
] as const;
type Panel = (typeof MENU)[number]["id"];

export function ChatRoom({ roomId }: { roomId: string }) {
  const [room, setRoom] = useState<Room | null | undefined>(undefined); // undefined: 불러오는 중
  const [ended, setEnded] = useState(false); // 들어와 있는 동안 그룹이 해제됨
  const [myId, setMyId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [selectedNotice, setSelectedNotice] = useState<NoticeKey>();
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
  const appointment = useRoomResource(roomId, canEnter, getAppointment, onAppointmentChange);
  const settlements = useRoomResource(roomId, canEnter, getSettlements, onSettlementChange);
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
    if (confirming) return;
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
      <SiteFrame>
        <main className="site-width grid min-h-[55dvh] flex-1 place-items-center py-10 text-center">
          <div className="card grid w-full max-w-lg gap-4 p-8">
            {error ? (
              <>
                <p role="alert">{error}</p>
                <button type="button" className="action" onClick={load}>다시 시도</button>
              </>
            ) : ended ? (
              <>
                <p className="tag justify-self-center">확인 2/2명</p>
                <h1 className="text-2xl font-black">만남이 완료됐어요</h1>
                <p className="text-sm text-muted">그룹이 해제되었어요. 홈에서 새 매칭을 신청할 수 있어요.</p>
                <Link href="/" className="action">홈으로 돌아가기</Link>
              </>
            ) : room === null ? (
              <>
                <h1 className="text-2xl font-black">들어갈 수 없는 방이에요.</h1>
                <Link href="/" className="action">홈으로 돌아가기</Link>
              </>
            ) : (
              <p role="status">불러오는 중...</p>
            )}
          </div>
        </main>
      </SiteFrame>
    );
  }

  const taste = room.commonTastes[0];
  const activePanel = ladder.open ? "ladder" : panel;

  function openPanel(next: Panel | null, notice?: NoticeKey) {
    if (ladder.open) ladder.close();
    setPanel(next);
    setSelectedNotice(notice);
    if (next === "ladder") ladder.show();
  }

  return (
    <SiteFrame>
      <main className="site-width grid gap-5 py-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:pb-7 lg:pt-7">
        <div className="min-w-0">
          {activePanel && activePanel !== "settlement" ? (
            <button type="button" className="action-outline min-h-9 px-6 text-xs" onClick={() => openPanel(null)}>← 그룹 채팅</button>
          ) : (
            <Link href="/" className="action-outline min-h-9 px-6 text-xs">← 홈</Link>
          )}
          <h1 className="mt-1 text-3xl font-black md:text-[38px]">거위넷 모임</h1>
          {taste && <p className="mt-3 text-sm text-muted">공통 취향 <span className="tag ml-2">{taste}</span></p>}

          <section className="card mt-6 flex h-[min(55dvh,548px)] min-h-72 flex-col lg:h-[548px]" aria-label="그룹 채팅">
            <h2 className="text-lg font-black">그룹 채팅</h2>
            {error && <p role="alert" className="py-2 text-center text-sm text-red-700">{error}</p>}
            <MessageList messages={messages} members={room.members} myId={myId} />
            <MessageInput onSend={(body) => sendMessage(roomId, body).finally(refresh)} />
          </section>
        </div>

        <aside className="card lg:mt-2 lg:p-6" aria-label="채팅 메뉴">
          <h2 className="mb-2 text-lg font-black">채팅 메뉴</h2>
          <div className="grid grid-cols-3 gap-2">
            {MENU.map(({ id, label, width, height }) => (
              <button
                type="button"
                key={id}
                aria-pressed={activePanel === id}
                aria-controls="room-panel"
                className="grid min-h-16 place-content-center justify-items-center gap-1 rounded-[15px] border border-line bg-surface p-1.5 text-xs font-bold aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-white"
                onClick={() => openPanel(activePanel === id ? null : id)}
              >
                <Image src={`/${id}${activePanel === id ? "-on" : ""}.svg`} width={Math.round(width)} height={Math.round(height)} className="h-auto w-auto" alt="" />
                {label}
              </button>
            ))}
          </div>
          <div id="room-panel" className="mt-5 border-t border-line pt-5">
            {activePanel === "ladder" && (
              <LadderPanel
                roomId={roomId}
                members={room.members}
                myId={myId}
                game={ladder.game}
                playId={ladder.playId}
                onStarted={ladder.refresh}
                onClose={() => openPanel(null)}
              />
            )}
            {activePanel === "settlement" && (
              <SettlementPanel
                room={room}
                me={myId}
                settlements={settlements.data}
                loadError={settlements.error}
                refresh={settlements.refresh}
              />
            )}
            {activePanel === "appointment" && (
              <AppointmentPanel
                room={room}
                me={myId}
                appointment={appointment.data}
                loadError={appointment.error}
                refresh={appointment.refresh}
                onNotice={() => openPanel("notice", "appointment")}
              />
            )}
            {activePanel === "members" && (
              <>
                <h3 className="text-lg font-black">그룹원 정보</h3>
                <ul className="mt-3 grid gap-2">
                  {room.members.filter((member) => member.id !== myId).map((member) => (
                    <li key={member.id} className="flex items-center gap-3 rounded-xl bg-surface p-3">
                      <span aria-hidden="true" className="grid size-9 flex-none place-items-center rounded-full bg-brand-soft font-black text-brand">{Array.from(member.name)[0]}</span>
                      <div className="flex min-w-0 items-center gap-2 overflow-x-auto whitespace-nowrap">
                        <p className="shrink-0 font-bold">{member.name}</p>
                        <p className="shrink-0 text-xs text-muted">{member.age}세 · {member.class_no}분반 · {member.mbti ?? "MBTI 미입력"} · {member.school ?? "학교 미입력"}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {activePanel === "meeting" && (
              <MeetingPanel
                members={room.members}
                me={myId}
                settlements={settlements.data}
                settlementError={settlements.error}
                confirming={confirming}
                onConfirm={handleConfirm}
                onBack={() => openPanel(null)}
              />
            )}
            {(activePanel === null || activePanel === "notice") && (
              <RoomNotices
                appointment={appointment.data}
                settlements={settlements.data}
                error={appointment.error || settlements.error}
                expanded={selectedNotice}
                onOpen={activePanel === null ? (notice) => openPanel("notice", notice) : undefined}
              />
            )}
          </div>
        </aside>
      </main>
    </SiteFrame>
  );
}
