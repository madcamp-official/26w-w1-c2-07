import { expect, test } from "vitest";
import { mergeMessages } from "@/lib/messages";
import type { Message } from "@/lib/types";

const m = (id: number): Message => ({ id, room_id: "r", user_id: null, body: `${id}`, created_at: "" });
const ids = (messages: Message[]) => messages.map((x) => x.id);

test("중복을 없애고 순서대로 합친다", () => {
  expect(ids(mergeMessages([m(1), m(3)], [m(2), m(3)]))).toEqual([1, 2, 3]);
});

test("늦게 도착한 메시지도 순서를 맞춘다", () => {
  expect(ids(mergeMessages([], [m(10), m(9), m(2)]))).toEqual([2, 9, 10]);
});

test("새 메시지가 없으면 같은 목록을 돌려줘 화면을 다시 그리지 않는다", () => {
  const current = [m(1), m(2)];
  expect(mergeMessages(current, [m(2)])).toBe(current);
});
