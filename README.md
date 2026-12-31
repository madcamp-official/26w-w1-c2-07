# 26w-w1-c2-07

## 공통과제 I : 웹 기반 프로젝트 (2인 1팀)

**목적:** 공통 과제를 함께 수행하며 웹 개발의 전체 흐름을 빠르게 익히고 협업에 적응하기

**결과물:** 기획부터 배포까지 완료된 웹 서비스와 관련 문서 일체

---

## 팀원

| 이름 | 학교 | GitHub | 역할 |
|---|---|---|---|
| 김한성 | 울산과학기술원 | [Hanseong-kim](https://github.com/Hanseong-kim) | 프로필, 매칭 로직, DB |
| 이다빈 | 숙명여자대학교 | [ninum12](https://github.com/ninum12) | 화면 디자인, 그룹 채팅, 장소 추천 |

---

## 기획안

- **주제:** 취향(취미, 음식)이 맞는 캠프 참가자를 3~6명 그룹으로 묶어주는 웹 서비스
- **목적:** 서로를 잘 모르는 약 60명의 참가자가 부담 없이 첫 만남을 갖도록 돕는다. 매칭된 그룹이 **한 끼를 같이 먹는 등 실제로 만나는 것**을 성공으로 본다.
- **핵심 기능:**
  - **프로필 작성 (필수):** 이름, 나이, 분반, MBTI, 취향(취미, 음식) 입력. 한 번 저장하면 다음 로그인부터 다시 입력하지 않음
  - **그룹 매칭 (필수):** 취향이 1가지 이상 겹치는 사람끼리 매칭해 그룹 채팅방 생성
  - **그룹 채팅 (필수):** 겹치는 취향을 매칭 이유로 표시하고, 그룹원끼리 대화하며 약속 잡기
  - **놀거리·먹을거리 추천 (선택):** 그룹의 공통 취향에 맞는 주변 장소 추천
- **예상 사용자:** 캠프 참가자 약 60명. 특히 다른 분반 사람과 만날 기회가 적거나 먼저 말을 걸기 어려운 참가자
- **팀원별 역할:** (초안, 팀 합의 필요)
  - 팀원 1: 프로필, 매칭 로직, DB
  - 팀원 2: 화면 디자인, 그룹 채팅, 장소 추천
  - 공통: 기획, 테스트, 배포, 문서 작성

### 매칭 방식

1. 참가자가 처음에 본인 프로필을 작성하며 취향을 고른다.
2. 홈에서 내 취향 중 하나를 골라 매칭을 신청하면, 같은 취향을 신청한 사람끼리 채팅방이 만들어진다.
3. 인원은 최소 3명, 최대 6명이다. 신청자가 3명이 안 되면 방을 만들지 않고 대기한다.
4. 3명이 모이면 방이 바로 열리고, 이후 신청자는 6명이 찰 때까지 그 방에 들어간다. 6명을 넘으면 새 방으로 나눈다. 새 방도 3명이 모여야 열린다.
5. 방이 열리면 공통 취향이 첫 메시지로 표시된다.

취향마다 방에 하나씩 들어갈 수 있어서, 한 사람이 여러 방에 참여할 수 있다. MBTI는 매칭에 쓰지 않고 그룹원 프로필에 대화 소재로 보여준다.

(선택 기능) 회차 개념: 매칭을 회차별로 나누어 진행한다.

### 개인정보 원칙

- 학번은 받지 않는다. 나이는 본인에게만 보인다.
- 이름, 분반, MBTI는 같은 방에 있는 사람에게만 보인다.
- 캠프 참가자만 이용할 수 있도록 가입할 때와 최초 프로필 저장 때 참여 코드를 확인한다.
- 채팅은 해당 그룹원만 읽고 쓸 수 있다.

### 이번에 만들지 않는 것

- 1:1 매칭과 이성 매칭
- 방 나가기, 강퇴, 메시지 삭제
- 채팅의 사진 전송과 푸시 알림
- 모바일 앱 (모바일 화면에 맞춘 웹으로 제공)

### 개발 일정

| 날짜 | 팀원 1 | 팀원 2 |
|---|---|---|
| Day 1 | 프로젝트 생성, Supabase 준비 | 화면 와이어프레임, Vercel 시험 배포 |
| Day 2 | DB 테이블, 매칭 함수, 권한 | 공통 UI, 채팅 화면(가짜 데이터) |
| Day 3 | 로그인, 프로필 작성 | 채팅 화면, 실시간 연결 |
| Day 4 | 홈 화면과 매칭 신청 | 채팅방 목록, 그룹원 표시 |
| Day 5 | 매칭과 채팅 연결 (함께) | 매칭과 채팅 연결 (함께) |
| Day 6 | 여러 명이 동시에 쓰는 테스트, 오류 수정 | 장소 추천(선택), 모바일 화면 점검 |
| Day 7 | 최종 배포, 문서 정리, 회고 | 최종 배포, 문서 정리, 회고 |

작업별 상세 내용: [개발 계획](docs/superpowers/plans/2026-12-31-taste-matching.md)

---

## 기능 명세서

### 기능 목록

| ID | 기능 | 설명 | 우선순위 |
|---|---|---|---|
| F1 | 로그인 | 아이디, 비밀번호, 참여 코드로 가입. 이후 자동 로그인. 다른 기기에서도 같은 계정과 채팅방 사용 | 필수 |
| F2 | 프로필 작성·수정 | 기본 정보와 취향(1개 이상) 저장 | 필수 |
| F3 | 매칭 신청·취소 | 내 취향별로 신청, 대기 인원 표시, 대기 중 취소 | 필수 |
| F4 | 방 자동 생성 | 같은 취향 신청자가 3명이 되면 생성, 최대 6명 | 필수 |
| F5 | 그룹 채팅 | 실시간 메시지, 공통 취향 안내, 그룹원 목록 | 필수 |
| F6 | 장소 추천 | 팀이 직접 등록한 주변 장소를 공통 취향에 맞춰 채팅방에 표시 | 선택 |
| F7 | 회차별 매칭 | 매칭을 회차별로 나누어 진행. 세부 규칙 미정 | 선택 |

### F1. 로그인

- 가입할 때 아이디, 비밀번호, 참여 코드를 받는다. 가입하면 바로 로그인된다.
- 아이디는 영문 소문자와 숫자 4~20자다. 다른 사람과 같은 아이디는 쓸 수 없다.
- 로그인할 때는 아이디와 비밀번호만 받는다. 참여 코드는 다시 묻지 않는다.
- 로그인하지 않은 사람은 어느 페이지를 열어도 `/login`으로 이동한다.
- 로그인했지만 프로필이 없으면 `/profile`로, 있으면 홈으로 이동한다.
- 같은 브라우저로 다시 접속하면 자동으로 로그인된다. 로그아웃하면 자동 로그인도 해제된다.
- 비밀번호를 잊으면 운영자가 직접 재설정한다. 재설정 메일은 보내지 않는다.

| 예외 상황 | 처리 |
|---|---|
| 아이디 또는 비밀번호가 틀림 | "아이디 또는 비밀번호가 맞지 않아요." |
| 이미 있는 아이디로 가입 | "이미 사용 중인 아이디예요." |
| 참여 코드가 틀림 | "참여 코드가 맞지 않아요." 계정을 만들지 않음 |

### F2. 프로필 작성·수정

| 입력 항목 | 규칙 | 공개 범위 |
|---|---|---|
| 이름 | 필수, 1~20자 | 같은 방 사람 |
| 나이 | 필수, 15~100 | 본인 |
| 분반 | 필수, 1~10 | 같은 방 사람 |
| MBTI | 16개 유형 또는 "모름" | 같은 방 사람 |
| 취향 | 취미 8개, 음식 8개 중 1개 이상. 직접 입력은 받지 않음 | 매칭된 취향만 같은 방 사람에게 표시 |

- 저장한 프로필은 계정에 남아, 다음에 로그인하거나 다른 기기를 써도 다시 입력하지 않는다.
- 최초 저장 때 DB가 참여 코드를 한 번 더 확인한다. 가입할 때 입력한 코드를 사용하고, 남아 있지 않으면 다시 받는다.
- 저장한 뒤에는 참여 코드 없이 수정할 수 있다.
- 대기 중인 취향을 프로필에서 빼면 매칭 신청도 취소된다.
- 이미 들어간 채팅방은 취향을 빼도 유지된다.

| 예외 상황 | 처리 |
|---|---|
| 참여 코드가 틀림 | "참여 코드가 맞지 않아요." 입력한 내용은 유지 |
| 취향을 고르지 않음 | "취향을 1개 이상 골라주세요." |

### F3. 매칭 신청·취소

홈에 내 취향이 카드로 표시되고, 카드마다 아래 상태 중 하나를 가진다.

| 상태 | 표시 | 가능한 행동 |
|---|---|---|
| 신청 전 | 대기 인원 (예: `대기 1/3명`) | 매칭 신청 |
| 대기 중 | `대기 2/3명 · 3명이 모이면 방이 열려요` | 취소 |
| 매칭 완료 | `매칭 완료` | 채팅방 가기 |

- 여러 취향을 동시에 신청할 수 있다. 취향마다 방 하나에만 들어간다.
- 신청 즉시 방에 들어가게 되면 채팅방으로 이동한다.
- 기다리는 동안 방이 열리면 새로고침하지 않아도 `매칭 완료`로 바뀐다.
- 버튼을 여러 번 눌러도 한 번만 신청된다.
- 내 프로필에 없는 취향은 신청할 수 없다.

### F4. 방 자동 생성

신청이 들어오면 아래 순서로 처리한다.

1. 이미 그 취향의 방에 있으면 그 방으로 안내한다.
2. 같은 취향의 방 중 6명 미만인 방이 있으면 먼저 만들어진 방에 들어간다.
3. 들어갈 방이 없고 대기자가 본인을 포함해 3명이면 새 방을 만든다.
4. 3명이 안 되면 대기한다. 대기 시간에는 제한이 없다.

| 신청 순서 | 결과 |
|---|---|
| 1~2번째 | 대기 |
| 3번째 | 첫 번째 방 생성 (3명) |
| 4~6번째 | 첫 번째 방에 참여 (최대 6명) |
| 7~8번째 | 대기 |
| 9번째 | 두 번째 방 생성 (3명) |

- 여러 명이 동시에 신청해도 한 방의 인원은 6명을 넘지 않는다.
- 이미 열린 방의 사람을 다른 방으로 옮기지 않는다.

### F5. 그룹 채팅

- 방이 열리면 첫 메시지로 공통 취향을 안내한다. (예: `공통 취향: 운동! 서로 인사하고 약속을 잡아보세요.`)
- 나중에 들어온 사람이 있으면 `OO님이 들어왔어요.`를 표시한다.
- 상단에 공통 취향과 그룹원의 이름, 분반, MBTI를 표시한다.
- 메시지는 1~500자이며, 공백만 있는 메시지는 보낼 수 없다.
- 새 메시지는 새로고침 없이 표시되고, 방에 들어가면 최근 메시지 200개를 불러온다.
- 나중에 들어온 사람도 이전 대화를 볼 수 있다.

| 예외 상황 | 처리 |
|---|---|
| 그룹원이 아닌 사람이 주소로 접속 | "들어갈 수 없는 방이에요."와 홈 버튼 표시 |
| 전송 실패 | 입력한 내용을 유지해 다시 보낼 수 있게 함 |
| 연결이 끊겼다가 복구됨 | 그 사이의 메시지를 불러옴 |

### F6. 장소 추천 (선택)

- 팀이 직접 확인한 장소를 취향마다 2~3곳 등록한다.
- 채팅방 상단에 이름, 한 줄 설명, 지도 링크를 접고 펼 수 있는 목록으로 표시한다.
- 등록된 장소가 없는 취향에는 목록을 표시하지 않는다.

### F7. 회차별 매칭 (선택)

필수 기능을 완료한 뒤 진행 여부를 정한다. 회차 기간, 신청 마감, 이전 회차 채팅방의 처리 방법을 먼저 정해야 한다.

### 공통 조건

- 휴대폰 화면(너비 375px)을 기준으로 만들고, 화면 문구는 한국어로 쓴다.
- 접근 권한은 화면이 아니라 DB에서 검사한다.
- 정해진 문구가 없는 오류에는 "문제가 생겼어요. 잠시 후 다시 시도해주세요."를 표시한다.

---

## IA 및 화면 설계서

### 서비스 구조 (IA)

```text
/login  로그인·가입
   └─ 프로필이 없으면 → /profile  프로필 작성
   └─ 프로필이 있으면 → /         홈 (내 취향, 매칭 신청)
                         ├─ /profile     프로필 수정
                         └─ /rooms/[id]  그룹 채팅
```

### 페이지별 화면 설계

| 페이지 | 주요 UI 요소 | 사용자 행동 | 비고 |
|---|---|---|---|
| 로그인 `/login` | 아이디, 비밀번호, 참여 코드(가입 때만), 로그인·가입 버튼 | 가입 또는 로그인 | 로그인하지 않으면 모든 페이지에서 여기로 이동 |
| 프로필 `/profile` | 기본 정보 입력, MBTI 선택, 취향 버튼 | 작성 후 저장 | 가입 때 입력한 참여 코드가 남아 있지 않으면 입력란 표시 |
| 홈 `/` | 취향 카드(대기 인원 `2/3명`, 상태) | 매칭 신청, 취소, 채팅방 입장 | 방이 열리면 자동으로 상태 변경 |
| 채팅 `/rooms/[id]` | 공통 취향, 그룹원(이름·분반·MBTI), 메시지, 입력창 | 대화하며 약속 잡기 | 장소 추천은 상단에 표시(선택) |

---

## DB 스키마

### ERD

```mermaid
erDiagram
  auth_users ||--o| profiles : "계정"
  profiles ||--|| profile_private : "비공개 정보"
  profiles ||--o{ profile_tastes : "고른 취향"
  tastes ||--o{ profile_tastes : ""
  tastes ||--o{ rooms : "방의 취향"
  rooms ||--o{ room_members : "참여자"
  profiles ||--o{ room_members : ""
  rooms ||--o{ messages : "대화"
  profiles |o--o{ messages : "보낸 사람"

  auth_users {
    uuid id PK
  }
  profiles {
    uuid id PK, FK
    text name
    int class_no
    text mbti
  }
  profile_private {
    uuid user_id PK, FK
    int age
  }
  tastes {
    int id PK
    text category
    text name UK
  }
  profile_tastes {
    uuid user_id PK, FK
    int taste_id PK, FK
    timestamptz requested_at
  }
  rooms {
    uuid id PK
    int taste_id FK
    timestamptz created_at
  }
  room_members {
    uuid room_id PK, FK
    uuid user_id PK, FK
    timestamptz joined_at
  }
  messages {
    bigint id PK
    uuid room_id FK
    uuid user_id FK
    text body
    timestamptz created_at
  }
  camp_settings {
    int id PK
    text join_code
  }
```

`auth_users`는 Supabase가 관리하는 계정 테이블 `auth.users`다. `camp_settings`는 다른 테이블과 연결되지 않는다.

### 테이블 목록

| 테이블명 | 설명 |
|---|---|
| `camp_settings` | 참여 코드. 사용자는 조회 불가 |
| `profiles` | 이름, 분반, MBTI. 본인과 같은 방 사람만 조회 |
| `profile_private` | 나이. 본인만 조회 |
| `tastes` | 취향 목록(취미, 음식) |
| `profile_tastes` | 내가 고른 취향과 매칭 대기 여부 |
| `rooms` | 취향별 채팅방 |
| `room_members` | 방 참여자 |
| `messages` | 채팅 메시지 |

### 주요 테이블 스키마

```sql
create table camp_settings (
  id        int primary key default 1 check (id = 1),
  join_code text not null
);

create table profiles (
  id       uuid primary key references auth.users(id) on delete cascade,
  name     text not null check (char_length(name) between 1 and 20),
  class_no int  not null check (class_no between 1 and 10),
  mbti     text check (mbti ~ '^[EI][NS][TF][JP]$')
);

-- 본인만 볼 수 있는 정보
create table profile_private (
  user_id    uuid primary key references profiles(id) on delete cascade,
  age        int  not null check (age between 15 and 100)
);

create table tastes (
  id       int generated always as identity primary key,
  category text not null check (category in ('hobby', 'food')),
  name     text not null unique
);

-- requested_at 이 있으면 매칭 대기 중
create table profile_tastes (
  user_id      uuid references profiles(id) on delete cascade,
  taste_id     int  references tastes(id),
  requested_at timestamptz,
  primary key (user_id, taste_id)
);

create table rooms (
  id         uuid primary key default gen_random_uuid(),
  taste_id   int not null references tastes(id),
  created_at timestamptz not null default now()
);

create table room_members (
  room_id   uuid references rooms(id) on delete cascade,
  user_id   uuid references profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

-- user_id 가 null 이면 시스템 메시지
create table messages (
  id         bigint generated always as identity primary key,
  room_id    uuid not null references rooms(id) on delete cascade,
  user_id    uuid default auth.uid() references profiles(id) on delete cascade,
  body       text not null check (char_length(btrim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);
create index on messages (room_id, id);
```

### 설계 규칙

- **아이디는 `auth.users`에 `<아이디>@taste-matching.invalid` 형태로 저장한다.** Supabase의 비밀번호 로그인이 이메일을 기준으로 하기 때문이다. 실제 메일 주소가 아니며 화면에 표시하지 않는다.
- **나이는 별도 테이블에 둔다.** 같은 방 사람에게 이름을 보여주면서 나이는 숨기기 위해서다.
- **프로필은 JSON으로 주고받고, 저장은 컬럼으로 나눠서 한다.** 값의 범위를 DB가 검사하고 취향으로 매칭할 수 있게 하기 위해서다.
- **대기 여부는 `profile_tastes.requested_at`으로 구분한다.** 값이 있으면 대기 중이고, 매칭되거나 취소하면 `null`이 된다.
- **방 하나에는 취향 하나만 연결한다.** 한 사람이 같은 취향의 방에 두 번 들어가지 않는 것과 최대 6명 제한은 `join_taste` 함수가 지킨다.
- **시스템 메시지는 `messages.user_id`가 `null`이다.** 공통 취향 안내와 입장 알림에 쓴다.
- **계정을 삭제하면** 프로필, 고른 취향, 방 참여 기록, 보낸 메시지가 함께 삭제된다.

### DB 함수

| 함수 | 역할 | 결과 |
|---|---|---|
| `check_join_code` | 가입 화면에서 참여 코드가 맞는지 확인. 로그인 전에도 호출 가능 | 참 또는 거짓 |
| `save_profile` | 참여 코드 확인(최초 1회), 프로필과 취향 저장 | 없음 |
| `get_my_profile` | 저장된 내 프로필 조회 | 프로필 JSON, 없으면 `null` |
| `my_taste_status` | 내 취향별 상태와 대기 인원 조회 | 취향 목록 |
| `join_taste` | 매칭 신청, 방 참여 또는 생성 | 방 id, 대기면 `null` |
| `cancel_taste` | 대기 취소 | 없음 |
| `is_room_member`, `shares_room` | 접근 권한 검사에 사용 | 참 또는 거짓 |

`join_taste`는 같은 취향의 신청을 한 번에 하나씩 처리한다(advisory lock). 동시에 신청해도 정원을 넘거나 방이 중복으로 만들어지지 않게 하기 위해서다.

| 오류 | 의미 |
|---|---|
| `NOT_SIGNED_IN` | 로그인하지 않음 |
| `BAD_JOIN_CODE` | 참여 코드가 틀림 |
| `NO_TASTE` | 취향을 고르지 않음 |
| `TASTE_NOT_IN_PROFILE` | 내 프로필에 없는 취향을 신청함 |

### 접근 권한 (RLS)

로그인하지 않으면 모든 테이블에 접근할 수 없다.

| 테이블 | 조회 | 추가·수정 |
|---|---|---|
| `camp_settings` | 불가 | 불가 (SQL Editor에서만 관리) |
| `profiles` | 본인, 같은 방 사람 | `save_profile`로만 |
| `profile_private` | 본인 | `save_profile`로만 |
| `tastes` | 로그인한 사람 | 불가 |
| `profile_tastes` | 본인 | `save_profile`, `join_taste`, `cancel_taste`로만 |
| `rooms`, `room_members` | 그룹원 | `join_taste`로만 |
| `messages` | 그룹원 | 그룹원이 본인 이름으로 추가만 가능. 수정·삭제 불가 |

`messages`와 `room_members`의 새 데이터는 Supabase Realtime으로 전달된다.

### 초기 데이터

| 종류 | 취향 |
|---|---|
| 취미 (`hobby`) | 운동, 게임, 음악, 영화·드라마, 보드게임, 사진, 독서, 산책·여행 |
| 음식 (`food`) | 한식, 중식, 일식, 양식, 고기, 매운 음식, 카페·디저트, 야식 |

전체 SQL은 `supabase/migrations/`의 파일을 번호 순서대로 적용한 결과이며, 초기 데이터는 `supabase/seed.sql`에 있다.

---

## API 문서

별도 서버 없이 Supabase가 제공하는 API를 사용한다. 참여 코드 확인을 제외한 모든 요청에 로그인이 필요하며, 권한은 DB의 RLS(행 단위 접근 제어)가 검사한다. 경로 앞에는 `https://<프로젝트>.supabase.co/rest/v1`이 붙는다.

| Method | Endpoint | 설명 | 요청 | 응답 | 인증 |
|---|---|---|---|---|---|
| POST | `/rpc/check_join_code` | 참여 코드 확인 | `p_join_code` | `true` 또는 `false` | 불필요 |
| POST | `/rpc/save_profile` | 프로필 저장·수정 | `p_join_code, p_profile`(프로필 JSON) | 없음 | 필요 |
| POST | `/rpc/get_my_profile` | 내 프로필 조회 | 없음 | 프로필 JSON, 없으면 `null` | 필요 |
| POST | `/rpc/my_taste_status` | 내 취향별 매칭 상태 | 없음 | `[{taste_id, name, category, state, waiting_count, room_id}]` | 필요 |
| POST | `/rpc/join_taste` | 매칭 신청 | `p_taste_id` | 방 id, 대기면 `null` | 필요 |
| POST | `/rpc/cancel_taste` | 매칭 신청 취소 | `p_taste_id` | 없음 | 필요 |
| GET | `/tastes` | 취향 목록 | 없음 | `[{id, category, name}]` | 필요 |
| GET | `/messages?room_id=eq.{id}` | 메시지 조회 | 없음 | `[{id, room_id, user_id, body, created_at}]` | 그룹원 |
| POST | `/messages` | 메시지 전송 | `room_id, body` | 없음 | 그룹원 |

프로필 JSON은 저장할 때와 조회할 때 모양이 같다. MBTI를 모르면 `null`이다.

```json
{ "name": "홍길동", "age": 20, "class_no": 1, "mbti": "ENFP", "taste_ids": [1, 9] }
```

가입, 로그인, 로그아웃은 Supabase Auth 라이브러리로 처리한다. 새 메시지와 방 생성은 Supabase Realtime으로 받는다.

---

## 배포 결과물

- **서비스 URL:**
- **시연 영상:** (선택)

### 실행 방법

```bash
# 환경 설정
cp .env.example .env.local   # Supabase URL과 publishable key 입력

# 의존성 설치
npm install

# 실행
npm run dev
```

### 기술 스택

| 분류 | 사용 기술 |
|---|---|
| Frontend | Next.js 16, TypeScript, Tailwind CSS |
| Backend | Supabase (Auth, Realtime, Postgres 함수) |
| Database | Supabase Postgres |
| Deployment | Vercel |
| 기타 | Vitest, PGlite (테스트) |

---

## 회고 문서

> [KPT 방법론 참고](https://velog.io/@habwa/%EB%8B%A8%EA%B8%B0-%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%ED%9A%8C%EA%B3%A0-KPT-%EB%B0%A9%EB%B2%95%EB%A1%A0)

### Keep — 잘 된 점, 다음에도 유지할 것

-
-
-

### Problem — 아쉬웠던 점, 개선이 필요한 것

-
-
-

### Try — 다음번에 시도해볼 것

-
-
-

### 팀원별 소감

**팀원 1:**

> 

**팀원 2:**

> 

---

## 참고 자료

- [SDD(스펙 주도 개발) 이해하기](https://news.hada.io/topic?id=21338)
- [Software Design Document Best Practices](https://www.atlassian.com/work-management/project-management/design-document)
- [IA 정보구조도 작성 방법](https://brunch.co.kr/@nyonyo/7)
- [기획자 화면설계서 작성법](https://brunch.co.kr/@soup/10)
- [Figma 와이어프레임 가이드](https://www.figma.com/ko-kr/resource-library/what-is-wireframing/)
- [무료 Figma 와이어프레임 키트](https://www.figma.com/ko-kr/templates/wireframe-kits/)
- [와이어프레임 실전](https://www.elancer.co.kr/blog/view?seq=164)
- [ERD/DB 설계 총정리](https://inpa.tistory.com/entry/DB-%F0%9F%93%9A-%EB%8D%B0%EC%9D%B4%ED%84%B0-%EB%AA%A8%EB%8D%B8%EB%A7%81-%EA%B0%9C%EB%85%90-ERD-%EB%8B%A4%EC%9D%B4%EC%96%B4%EA%B7%B8%EB%9E%A8)
- [API 명세서 작성 가이드라인](https://velog.io/@sebinChu/BackEnd-API-%EB%AA%85%EC%84%B8%EC%84%9C-%EC%9E%91%EC%84%B1-%EA%B0%80%EC%9D%B4%EB%93%9C-%EB%9D%BC%EC%9D%B8)
- [좋은 README 작성하는 방법](https://velog.io/@sabo/good-readme)
- [단기 프로젝트 회고 KPT 방법론](https://velog.io/@habwa/%EB%8B%A8%EA%B8%B0-%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%ED%9A%8C%EA%B3%A0-KPT-%EB%B0%A9%EB%B2%95%EB%A1%A0)
