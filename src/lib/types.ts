export type TasteCategory = "sports" | "culture" | "indoor" | "fandom" | "growth" | "food";
export const TASTE_COUNT = 5; // 프로필에서 골라야 하는 취향 수. DB도 같은 수를 검사한다.
export type Taste = { id: number; category: TasteCategory; name: string };

// 프로필에서 고를 수 있는 학교. DB도 같은 목록을 검사한다.
export const SCHOOLS = [
  "KAIST", "DGIST", "숙명여대", "이화여대", "한양대", "고려대", "연세대", "전남대",
  "UNIST", "GIST", "포항공대", "전북대", "성균관대", "부산대", "서울대",
];

export type MatchStatus = {
  state: "idle" | "waiting" | "matched";
  waiting_count: number;
  room_id: string | null; // 진행 중인 방
  last_room_id: string | null; // 해제된 최근 방
};

// save_profile에 보내고 get_my_profile에서 받는 JSON과 같은 모양
export type ProfileInput = {
  name: string;
  age: number;
  class_no: number;
  school: string | null; // 학교를 받기 전에 저장한 프로필은 null이다. 저장할 때는 반드시 값이 있어야 한다.
  mbti: string | null;
  // 성별을 받기 전에 저장한 프로필은 null이다. 저장할 때는 반드시 값이 있어야 한다.
  gender: "male" | "female" | null;
  gender_preference: "same" | "any" | null;
  preferred_mbti: string; // 상관없는 자리는 "_" (예: "E__P")
  taste_ids: number[];
};

export type Member = {
  id: string;
  name: string;
  age: number;
  class_no: number;
  school: string | null; // 학교를 받기 전에 저장한 프로필은 null
  mbti: string | null;
  met: boolean; // 모임 확인을 눌렀는지
};

// user_id가 null이면 시스템 메시지
export type Message = {
  id: number;
  room_id: string;
  user_id: string | null;
  body: string;
  created_at: string;
};

export type Room = { id: string; closed: boolean; commonTastes: string[]; members: Member[] };
