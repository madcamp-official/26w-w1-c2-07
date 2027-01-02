const MESSAGES: Record<string, string> = {
  BAD_JOIN_CODE: "참여 코드가 맞지 않아요.",
  JOIN_CODE_NOT_VERIFIED: "참여 코드가 확인되지 않은 계정이에요. 운영자에게 문의해주세요.",
  BAD_TASTE_COUNT: "취향 5개를 골라주세요.",
  BAD_NAME: "이름은 5자까지 입력할 수 있어요.",
  BAD_AGE: "나이는 15세부터 30세까지 입력할 수 있어요.",
  NO_MBTI: "프로필에서 MBTI를 선택해주세요.",
  NO_SCHOOL: "프로필에서 학교를 선택해주세요.",
  ROOM_CLOSED: "해제된 그룹에서는 할 수 없어요.",
  APPOINTMENT_EXISTS: "이미 제안했거나 확정된 약속이 있어요.",
  APPOINTMENT_EXPIRED: "약속 시각이 지나 끝난 제안이에요. 새로 제안해주세요.",
  PAST_MEET_AT: "지난 시각으로는 약속을 잡을 수 없어요.",
  SETTLEMENT_EXISTS: "진행 중인 정산이 끝나면 새로 만들 수 있어요.",
  NOT_PAYER: "결제자만 입금을 확인할 수 있어요.",
  NO_LADDER_ITEM: "걸릴 항목을 한 칸 이상 적어주세요.",
  BAD_LADDER_ITEMS: "항목 수나 길이가 맞지 않아요. 새로고침한 뒤 10자 이내로 적어주세요.",
  NOT_WAITING: "매칭을 기다리는 동안에만 참여할 수 있어요.",
  NO_PROFILE: "프로필을 먼저 작성해주세요.",
  BAD_LOGIN_ID: "아이디는 영문 소문자와 숫자 4~20자로 입력해주세요.",
  "Invalid login credentials": "아이디 또는 비밀번호가 맞지 않아요.",
  "User already registered": "이미 사용 중인 아이디예요.",
};

export function toKoreanError(message: string): string {
  if (MESSAGES[message]) return MESSAGES[message];
  if (message.startsWith("Password should be")) return "비밀번호는 6자 이상으로 입력해주세요.";
  if (message.includes("rate limit")) return "요청이 많아요. 잠시 후 다시 시도해주세요.";
  if (message.includes("Failed to fetch")) return "인터넷 연결을 확인해주세요.";
  return "문제가 생겼어요. 잠시 후 다시 시도해주세요.";
}

export function errorText(error: unknown): string {
  return toKoreanError(error instanceof Error ? error.message : "");
}
