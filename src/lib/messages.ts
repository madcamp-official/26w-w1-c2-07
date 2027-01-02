import type { Message } from "./types";

// 실시간으로 받은 메시지와 다시 불러온 메시지를 중복 없이 순서대로 합친다.
export function mergeMessages(current: Message[], incoming: Message[]): Message[] {
  const known = new Set(current.map((message) => message.id));
  const added = incoming.filter((message) => !known.has(message.id));
  if (added.length === 0) return current;
  return [...current, ...added].sort((a, b) => a.id - b.id);
}
