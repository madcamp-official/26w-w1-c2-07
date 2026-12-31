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
  - **프로필 작성 (필수):** 이름, 학번, 나이, 분반, MBTI, 취향(취미, 음식) 입력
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

- 학번과 나이는 본인에게만 보인다.
- 이름, 분반, MBTI는 같은 방에 있는 사람에게만 보인다.
- 캠프 참가자만 이용할 수 있도록 최초 프로필 저장 때 참여 코드를 확인한다.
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

| 기능 | 설명 | 우선순위 |
|---|---|---|
| 로그인 | 이메일과 비밀번호로 가입·로그인. 다른 기기에서도 같은 계정과 채팅방 사용 | 필수 |
| 프로필 작성·수정 | 기본 정보와 취향(1개 이상) 저장. 최초 1회 참여 코드 확인 | 필수 |
| 매칭 신청·취소 | 내 취향별로 신청, 대기 인원 표시, 대기 중 취소 | 필수 |
| 방 자동 생성 | 같은 취향 신청자가 3명이 되면 생성, 최대 6명 | 필수 |
| 그룹 채팅 | 실시간 메시지, 공통 취향 안내, 그룹원 목록 | 필수 |
| 장소 추천 | 팀이 직접 등록한 주변 장소를 공통 취향에 맞춰 채팅방에 표시 | 선택 |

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
| 로그인 `/login` | 이메일, 비밀번호, 로그인·가입 버튼 | 가입 또는 로그인 | 로그인하지 않으면 모든 페이지에서 여기로 이동 |
| 프로필 `/profile` | 기본 정보 입력, MBTI 선택, 취향 버튼, 참여 코드 | 작성 후 저장 | 참여 코드는 최초 작성 때만 표시 |
| 홈 `/` | 취향 카드(대기 인원 `2/3명`, 상태) | 매칭 신청, 취소, 채팅방 입장 | 방이 열리면 자동으로 상태 변경 |
| 채팅 `/rooms/[id]` | 공통 취향, 그룹원(이름·분반·MBTI), 메시지, 입력창 | 대화하며 약속 잡기 | 장소 추천은 상단에 표시(선택) |

---

## DB 스키마

### 테이블 목록

| 테이블명 | 설명 |
|---|---|
| `camp_settings` | 참여 코드. 사용자는 조회 불가 |
| `profiles` | 이름, 분반, MBTI. 본인과 같은 방 사람만 조회 |
| `profile_private` | 학번, 나이. 본인만 조회 |
| `tastes` | 취향 목록(취미, 음식) |
| `profile_tastes` | 내가 고른 취향과 매칭 대기 여부 |
| `rooms` | 취향별 채팅방 |
| `room_members` | 방 참여자 |
| `messages` | 채팅 메시지 |

### 주요 테이블 스키마

`auth.users`는 Supabase가 관리하는 계정 테이블이다.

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
  student_no text not null,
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

---

## API 문서

별도 서버 없이 Supabase가 제공하는 API를 사용한다. 모든 요청에 로그인이 필요하며, 권한은 DB의 RLS(행 단위 접근 제어)가 검사한다. 경로 앞에는 `https://<프로젝트>.supabase.co/rest/v1`이 붙는다.

| Method | Endpoint | 설명 | 요청 | 응답 | 인증 |
|---|---|---|---|---|---|
| POST | `/rpc/save_profile` | 프로필 저장·수정 | `p_join_code, p_name, p_student_no, p_age, p_class_no, p_mbti, p_taste_ids` | 없음 | 필요 |
| POST | `/rpc/my_taste_status` | 내 취향별 매칭 상태 | 없음 | `[{taste_id, name, category, state, waiting_count, room_id}]` | 필요 |
| POST | `/rpc/join_taste` | 매칭 신청 | `p_taste_id` | 방 id, 대기면 `null` | 필요 |
| POST | `/rpc/cancel_taste` | 매칭 신청 취소 | `p_taste_id` | 없음 | 필요 |
| GET | `/tastes` | 취향 목록 | 없음 | `[{id, category, name}]` | 필요 |
| GET | `/messages?room_id=eq.{id}` | 메시지 조회 | 없음 | `[{id, room_id, user_id, body, created_at}]` | 그룹원 |
| POST | `/messages` | 메시지 전송 | `room_id, body` | 없음 | 그룹원 |

새 메시지와 방 생성은 Supabase Realtime으로 받는다.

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
