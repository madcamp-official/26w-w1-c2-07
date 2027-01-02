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
};

// 매칭을 기다리는 동안 하는 밸런스 게임
export type BalanceQuestion = { id: number; question: string; option_a: string; option_b: string };
// 지금까지 투표한 모든 사람의 수. 이미 투표한 질문이면 my_choice는 처음 고른 값이다.
export type BalanceResult = { my_choice: "A" | "B"; count_a: number; count_b: number };

// save_profile에 보내고 get_my_profile에서 받는 JSON과 같은 모양
export type ProfileInput = {
  name: string; // 1~5자
  age: number; // 15~30
  class_no: number;
  school: string | null; // 학교를 받기 전에 저장한 프로필은 null이다. 저장할 때는 반드시 값이 있어야 한다.
  mbti: string | null; // "모름"으로 저장한 이전 프로필은 null이다. 저장할 때는 반드시 값이 있어야 한다.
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

export type Room = { id: string; commonTastes: string[]; members: Member[] };

export type Settlement = {
  id: number;
  payer_id: string; // 결제자이자 요청자. 이 사람만 입금을 확인할 수 있다.
  title: string;
  total: number;
  member_count: number; // 결제자를 포함한 참여 인원
  per_person: number; // 1인 부담액. 결제자가 받을 돈은 per_person × (member_count - 1)
  created_at: string;
  done: boolean; // 모두 입금했는지
  shares: { user_id: string; paid: boolean }[]; // 결제자를 뺀 사람들. 이름은 Room.members에서 찾는다.
};

// 방마다 하나뿐인 약속
export type Appointment = {
  id: number;
  proposer_id: string | null; // 제안자가 계정을 삭제하면 null
  meet_at: string;
  place: string;
  memo: string | null;
  // 동의를 기다리는 중, 확정, 확정되지 않은 채 시각이 지나 끝남. 끝났으면 새로 제안할 수 있다.
  state: "pending" | "confirmed" | "expired";
  agreed: string[]; // 동의한 사람들의 id. 이름은 Room.members에서 찾는다.
};

// date와 time은 <input type="date">와 <input type="time">의 값 그대로다. 예: "2027-01-05", "18:30"
export type AppointmentInput = { date: string; time: string; place: string; memo: string };

// 사다리 타기 한 판. 그룹원 모두 같은 값을 받는다. 누가 어떤 항목에 걸렸는지는 ladderPath로 구한다.
export type LadderGame = {
  id: number;
  starter_id: string | null; // 시작한 사람이 계정을 삭제하면 null
  players: string[]; // 세로줄 위쪽의 참여자 id. 왼쪽부터. 이름은 Room.members에서 찾는다.
  missions: string[]; // 세로줄 아래쪽의 항목. 왼쪽부터. 적지 않은 칸은 "통과"
  rungs: number[]; // 가로줄. 위부터, 값 n은 n번과 n+1번 세로줄(0부터)을 잇는다.
};
