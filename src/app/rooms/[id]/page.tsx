"use client";

import { useParams } from "next/navigation";
import { AuthGate } from "@/components/AuthGate";
import { ChatRoom } from "@/components/ChatRoom";

export default function RoomPage() {
  return <AuthGate>{() => <CurrentRoom />}</AuthGate>;
}

// AuthGate가 확인을 마친 뒤 브라우저에서만 그려지므로 주소를 여기서 읽는다.
function CurrentRoom() {
  const { id } = useParams<{ id: string }>();
  return <ChatRoom key={id} roomId={id} />;
}
