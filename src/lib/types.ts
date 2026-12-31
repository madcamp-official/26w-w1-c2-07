export type Taste = { id: number; category: "hobby" | "food"; name: string };

export type TasteStatus = {
  taste_id: number;
  name: string;
  category: "hobby" | "food";
  state: "idle" | "waiting" | "matched";
  waiting_count: number;
  room_id: string | null;
};

export type ProfileInput = {
  name: string;
  studentNo: string;
  age: number;
  classNo: number;
  mbti: string | null;
  tasteIds: number[];
};

export type Member = {
  id: string;
  name: string;
  class_no: number;
  mbti: string | null;
};

// user_id가 null이면 시스템 메시지
export type Message = {
  id: number;
  room_id: string;
  user_id: string | null;
  body: string;
  created_at: string;
};

export type Room = { id: string; tasteName: string; members: Member[] };
