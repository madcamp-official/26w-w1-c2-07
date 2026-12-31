export type Taste = { id: number; category: "hobby" | "food"; name: string };

export type TasteStatus = {
  taste_id: number;
  name: string;
  category: "hobby" | "food";
  state: "idle" | "waiting" | "matched";
  waiting_count: number;
  room_id: string | null;
};

// save_profile에 보내고 get_my_profile에서 받는 JSON과 같은 모양
export type ProfileInput = {
  name: string;
  age: number;
  class_no: number;
  mbti: string | null;
  taste_ids: number[];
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
