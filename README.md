# 26w-w1-c2-07

## 공통과제 I : 웹 기반 프로젝트 (2인 1팀)

**목적:** 공통 과제를 함께 수행하며 웹 개발의 전체 흐름을 빠르게 익히고 협업에 적응하기

**결과물:** 기획부터 배포까지 완료된 웹 서비스와 관련 문서 일체

---

## 팀원

| 이름   | 학교           | GitHub                                          | 역할                              |
| ------ | -------------- | ----------------------------------------------- | --------------------------------- |
| 김한성 | 울산과학기술원 | [Hanseong-kim](https://github.com/Hanseong-kim) | 프로필, 매칭 로직, DB             |
| 이다빈 | 숙명여자대학교 | [ninum12](https://github.com/ninum12)           | 화면 디자인, 그룹 채팅, 장소 추천 |

---

## 기획안

- **주제:** 취향이 맞는 캠프 참가자를 4명 그룹으로 묶어주는 웹 서비스
- **목적:** 서로를 잘 모르는 약 60명의 참가자가 부담 없이 첫 만남을 갖도록 돕는다. 매칭된 그룹이 **한 끼를 같이 먹는 등 실제로 만나는 것**을 성공으로 본다.
- **핵심 기능:**
  - **프로필 작성 (필수):** 이름, 성별, 나이, 분반, 학교, MBTI, 취향과 상대 선호(성별, MBTI) 입력. 한 번 저장하면 다음 로그인부터 다시 입력하지 않음
  - **그룹 매칭 (필수):** 공통 취향이 있는 4명을 매칭하고 채팅방 생성
  - **그룹 채팅 (필수):** 겹치는 취향과 그룹원 정보를 보며 대화하고 약속 잡기. 만난 뒤 모임 확인
  - **놀거리·먹을거리 추천 (선택):** 그룹의 공통 취향에 맞는 주변 장소 추천
- **예상 사용자:** 캠프 참가자 약 60명. 특히 다른 분반 사람과 만날 기회가 적거나 먼저 말을 걸기 어려운 참가자
- **팀원별 역할:** (초안, 팀 합의 필요)
  - 팀원 1: 프로필, 매칭 로직, DB
  - 팀원 2: 화면 디자인, 그룹 채팅, 장소 추천
  - 공통: 기획, 테스트, 배포, 문서 작성

### 매칭 방식

> 2027-01-02에 확정한 방식이다. 그룹 점수 55점을 기준으로 묶던 이전 방식을 대신한다.

1. 참가자가 프로필에 본인 정보, 취향, 상대 선호를 입력한다.
2. 홈에서 매칭을 신청하면 대기자가 된다.
3. 신청이 들어올 때마다 새 신청자를 포함한 4명 조합을 검사한다. 성별 조건에 맞고 **4명 모두의 공통 취향이 1개 이상**인 조합만 남긴다.
4. 남은 조합이 있으면 우선순위가 가장 높은 4명을 매칭하고 채팅방을 바로 만든다. 없으면 모두 계속 기다린다.
5. 매칭된 4명에게 "매칭 성공! 채팅으로 넘어가시겠습니까?"를 띄운다.
6. 실제로 만난 뒤 4명 중 2명이 모임 확인을 누르면 그룹이 해제되고, 신규 사용자처럼 다시 매칭을 신청할 수 있다.

| 우선순위 | 기준                              |
| -------: | --------------------------------- |
|        1 | 4명 모두의 공통 취향이 많은 조합  |
|        2 | 두 사람씩 겹치는 취향이 많은 조합 |
|        3 | 분반이 서로 다른 사람이 많은 조합 |
|        4 | 학교가 서로 다른 사람이 많은 조합 |
|        5 | 서로 바라는 MBTI에 잘 맞는 조합   |

앞 순위가 같을 때만 다음 순위를 비교한다. 자세한 기준: [매칭 기준](docs/matching-score.md)

### 개인정보 원칙

- 학번은 받지 않는다.
- 이름, 나이, 분반, 학교, MBTI는 같은 채팅방에 있는 사람에게만 보인다. 프로필을 입력할 때 이 사실을 안내한다.
- 성별, 성별 선호, 선호 MBTI는 매칭에만 쓰고 본인에게만 보인다.
- 캠프 참가자만 이용할 수 있도록 가입할 때 참여 코드를 확인한다.
- 채팅은 해당 그룹원만 읽고 쓸 수 있다.

### 이번에 만들지 않는 것

- 1:1 매칭과 이성 매칭
- 방 나가기, 강퇴, 모임 취소, 메시지 삭제
- 채팅의 사진 전송과 푸시 알림
- 모바일 앱 (모바일 화면에 맞춘 웹으로 제공)

### 개발 일정

| 날짜  | 팀원 1                                  | 팀원 2                                               |
| ----- | --------------------------------------- | ---------------------------------------------------- |
| Day 1 | 프로젝트 생성, Supabase 준비            | 화면 와이어프레임, Vercel 시험 배포                  |
| Day 2 | DB 테이블, 매칭 함수, 권한              | 공통 UI, 채팅 화면(가짜 데이터)                      |
| Day 3 | 로그인, 프로필 작성                     | 채팅 화면, 실시간 연결                               |
| Day 4 | 홈 화면과 매칭 신청                     | 채팅방 목록, 그룹원 표시                             |
| Day 5 | 새 매칭 방식: DB 함수, 프로필 입력      | 새 매칭 방식: 매칭 성공 안내, 그룹원 정보, 모임 확인 |
| Day 6 | 여러 명이 동시에 쓰는 테스트, 오류 수정 | 장소 추천(선택), 모바일 화면 점검                    |
| Day 7 | 최종 배포, 문서 정리, 회고              | 최종 배포, 문서 정리, 회고                           |

작업별 상세 내용: [개발 계획](docs/superpowers/plans/2026-12-31-taste-matching.md)

---

## 기능 명세서

### 기능 목록

| ID  | 기능             | 설명                                                                                                        | 우선순위 |
| --- | ---------------- | ----------------------------------------------------------------------------------------------------------- | -------- |
| F1  | 로그인           | 아이디, 비밀번호, 참여 코드로 가입. 이후 자동 로그인. 다른 기기에서도 같은 계정과 채팅방 사용               | 필수     |
| F2  | 프로필 작성·수정 | 기본 정보, 취향 5개, 상대 선호 저장                                                                         | 필수     |
| F3  | 매칭 신청·취소   | 한 번 신청, 대기 인원 표시, 대기 중 취소                                                                    | 필수     |
| F4  | 그룹 매칭        | 4명 모두의 공통 취향이 1개 이상인 4명을 묶어 채팅방 생성, 매칭 성공 안내                                    | 필수     |
| F5  | 그룹 채팅        | 실시간 메시지, 공통 취향 안내, 그룹원 정보                                                                  | 필수     |
| F6  | 장소 추천        | 팀이 직접 등록한 주변 장소를 공통 취향에 맞춰 채팅방에 표시                                                 | 선택     |
| F7  | 모임 확인        | 만난 뒤 확인하면 그룹을 해제하고 다시 신청 가능                                                             | 필수     |
| F8  | 밸런스 게임      | 매칭을 기다리는 동안 A/B 질문에 투표하고, 지금까지 투표한 모든 사람의 결과를 봄 (DB만 작성, 화면 추가 예정) | 선택     |
| F9  | 약속 잡기        | 채팅방에서 날짜, 시간, 장소를 제안하고 4명이 모두 동의하면 확정 (DB와 API만 작성, 화면 추가 예정)           | 필수     |
| F10 | N분의 1 정산     | 결제한 사람이 총액을 올리면 4명이 똑같이 나누고, 결제자가 입금을 확인 (DB와 API만 작성, 화면 추가 예정)     | 필수     |
| F11 | 미니게임         | 채팅방에서 사다리 타기로 직접 적은 벌칙에 걸릴 사람을 정하고, 그룹원 모두 같은 결과를 봄                    | 선택     |

### F1. 로그인

- 가입할 때 아이디, 비밀번호, 참여 코드를 받는다. 가입하면 바로 로그인된다.
- 아이디는 영문 소문자와 숫자 4~20자다. 다른 사람과 같은 아이디는 쓸 수 없다.
- 로그인할 때는 아이디와 비밀번호만 받는다. 참여 코드는 다시 묻지 않는다.
- 참여 코드는 가입할 때만 입력한다. 입력한 코드는 계정 정보에 저장되고, 가입 화면을 건너뛴 사람을 막기 위해 처음 프로필을 저장할 때 DB가 그 값을 확인한다.
- 로그인하지 않은 사람은 어느 페이지를 열어도 `/login`으로 이동한다.
- 로그인했지만 프로필이 없거나 학교가 비어 있거나 저장된 취향이 5개가 아니면 `/profile`로, 아니면 홈으로 이동한다.
- 같은 브라우저로 다시 접속하면 자동으로 로그인된다. 로그아웃하면 자동 로그인도 해제된다.
- 비밀번호를 잊으면 운영자가 직접 재설정한다. 재설정 메일은 보내지 않는다.

| 예외 상황                   | 처리                                          |
| --------------------------- | --------------------------------------------- |
| 아이디 또는 비밀번호가 틀림 | "아이디 또는 비밀번호가 맞지 않아요."         |
| 이미 있는 아이디로 가입     | "이미 사용 중인 아이디예요."                  |
| 참여 코드가 틀림            | "참여 코드가 맞지 않아요." 계정을 만들지 않음 |

### F2. 프로필 작성·수정

| 입력 항목 | 규칙                                                      | 공개 범위                                    |
| --------- | --------------------------------------------------------- | -------------------------------------------- |
| 이름      | 필수, 1~20자                                              | 같은 방 사람                                 |
| 나이      | 필수, 15~100                                              | 같은 방 사람                                 |
| 분반      | 필수, 1~3                                                 | 같은 방 사람                                 |
| 학교      | 필수, 15개 학교 중 하나                                   | 같은 방 사람                                 |
| MBTI      | 16개 유형 또는 "모름"                                     | 같은 방 사람                                 |
| 취향      | 6개 분야의 항목 중 정확히 5개. 직접 입력은 받지 않음      | 4명이 모두 고른 취향만 같은 방 사람에게 표시 |
| 성별      | 필수, 남 또는 여                                          | 본인                                         |
| 성별 선호 | 필수, "동성끼리만 만나고 싶어요" 또는 "성별은 상관없어요" | 본인                                         |
| 선호 MBTI | E/I, S/N, F/T, J/P마다 한쪽 또는 "상관없음"               | 본인                                         |

- 저장한 프로필은 계정에 남아, 다음에 로그인하거나 다른 기기를 써도 다시 입력하지 않는다.
- 입력 화면에 "이름, 나이, 분반, 학교, MBTI는 매칭된 그룹원에게 보여요."를 표시한다.
- 대기 중에 수정하면 대기는 유지되고, 바뀐 정보로 매칭을 다시 검사한다.
- 매칭된 뒤에 수정해도 그룹은 바뀌지 않는다.

| 예외 상황         | 처리                     |
| ----------------- | ------------------------ |
| 취향이 5개가 아님 | "취향 5개를 골라주세요." |

### F3. 매칭 신청·취소

한 사람은 한 번에 그룹 하나에만 참여한다. 홈에는 아래 상태 중 하나를 표시한다.

| 상태    | 표시                                    | 가능한 행동 |
| ------- | --------------------------------------- | ----------- |
| 신청 전 | 현재 대기 인원                          | 매칭 신청   |
| 대기 중 | 대기 인원과 `잘 맞는 4명을 찾고 있어요` | 취소        |
| 매칭됨  | `매칭 완료`                             | 채팅방 가기 |

- 취향이 정확히 5개인 사람만 신청할 수 있다. 취향 목록이 바뀌어 5개보다 적어진 사람은 프로필에서 다시 고른다.
- 대기 인원은 조건이 맞는 4명을 아직 만나지 못해 기다리는 **전체 인원**이다. 본인이 대기 중이면 본인도 포함하며, 특정 채팅방에 모인 인원이 아니다.
- 버튼을 여러 번 눌러도 한 번만 신청된다.
- 대기 시간에는 제한이 없다.
- 그룹이 해제되면 "신청 전"으로 돌아간다. 자동으로 다시 대기하지 않고 직접 신청한다.

### F4. 그룹 매칭

신청이 들어오면 아래 순서로 처리한다.

1. 이미 그룹이 있으면 그 채팅방으로 안내한다.
2. 새 신청자를 포함한 모든 4명 조합에서 성별 조건에 맞지 않는 조합과, 직전 그룹과 똑같은 4명을 제외한다.
3. 4명 모두의 공통 취향이 1개 이상인 조합만 남기고, 그중 우선순위가 가장 높은 조합을 고른다.
4. 고른 조합이 있으면 **채팅방을 바로 만들고** 4명의 대기를 끝낸다. 없으면 모두 계속 기다린다.

| 상황                                               | 결과                                             |
| -------------------------------------------------- | ------------------------------------------------ |
| 대기자가 4명보다 적음                              | 대기                                             |
| 7명이 대기 중이고 4명 공통 취향이 있는 조합이 없음 | 모두 대기                                        |
| 1명이 신청해 공통 취향이 있는 조합이 생김          | 신규 참가자를 포함한 4명 매칭, 나머지 4명은 대기 |

**매칭 성공 안내**

- 매칭된 4명에게 "매칭 성공! 채팅으로 넘어가시겠습니까?"와 그룹의 공통 취향을 띄운다. 새로고침하지 않아도 표시된다.
- "채팅으로 가기"를 누르면 채팅방으로 이동한다. "나중에"를 누르면 홈에 남는다.
- 이 안내는 **화면 이동만 묻는다.** 수락이나 거절이 아니며, 무엇을 눌러도 매칭과 채팅방은 유지된다.
- 접속하지 않은 사람에게는 다음에 홈에 들어올 때 표시한다.

여러 명이 동시에 신청해도 한 사람이 두 그룹에 들어가지 않는다.

### F5. 그룹 채팅

- 방이 열리면 첫 메시지로 공통 취향을 안내한다. 공통 취향은 그룹원 4명이 모두 고른 취향이다. (예: `공통 취향: 러닝, 한식! 서로 인사하고 약속을 잡아보세요.`)
- 상단에 공통 취향과 그룹원의 **이름, 나이, 분반, 학교, MBTI**를 표시한다.
- 인원은 4명으로 고정되며 중간에 들어오는 사람은 없다.
- 메시지는 1~500자이며, 공백만 있는 메시지는 보낼 수 없다.
- 새 메시지는 새로고침 없이 표시되고, 방에 들어가면 최근 메시지 200개를 불러온다.

| 예외 상황                        | 처리                                      |
| -------------------------------- | ----------------------------------------- |
| 그룹원이 아닌 사람이 주소로 접속 | "들어갈 수 없는 방이에요."와 홈 버튼 표시 |
| 전송 실패                        | 입력한 내용을 유지해 다시 보낼 수 있게 함 |
| 연결이 끊겼다가 복구됨           | 그 사이의 메시지를 불러옴                 |

### F6. 장소 추천 (선택)

- 팀이 직접 확인한 장소를 취향마다 2~3곳 등록한다.
- 그룹의 공통 취향에 맞는 장소를 채팅방 상단에 이름, 한 줄 설명, 지도 링크로 표시한다. 목록은 접고 펼 수 있다.
- 등록된 장소가 없는 취향에는 목록을 표시하지 않는다.

### F7. 모임 확인

- 실제로 만난 뒤 채팅방에서 "만났어요"를 누른다. 한 사람은 한 번만 확인할 수 있다.
- 첫 번째 확인은 채팅방에 시스템 메시지로 알린다.
- 4명 중 2명이 누르면 모임이 완료되고 그룹이 해제된다.
- 해제되면 그룹원 모두 그 채팅방을 다시 볼 수 없다. 대화, 약속, 정산, 미니게임 기록과 그룹원 정보도 함께 사라진다. 채팅방을 보고 있던 사람에게는 만남 완료 화면을 보여준다.
- 데이터는 DB에 남기고 접근만 막는다. 잘못 누른 경우 운영자가 복구할 수 있다. 캠프가 끝나면 한꺼번에 삭제한다.
- 해제된 뒤에는 신규 사용자처럼 다시 매칭을 신청할 수 있다.
- 모임을 취소하거나 거절하는 기능은 없다.

### F9. 약속 잡기

- 그룹원 누구나 날짜, 시간, 장소, 메모(선택)로 약속을 제안한다. 장소는 1~50자, 메모는 200자까지이며 지난 시각은 제안할 수 없다.
- 제안한 사람은 바로 동의한 것으로 본다. 나머지 그룹원이 모두 동의하면 약속이 확정되고 채팅방의 공지로 표시된다.
- 약속은 방마다 하나다. 약속 시각까지 동의를 기다리며, 거절, 취소, 수정 기능은 없다.
- 모두 동의하기 전에 약속 시각이 지나면 그 제안은 끝난다. 끝난 제안에는 동의할 수 없고, 누구나 새로 제안할 수 있다.
- 확정된 약속은 시각이 지나도 공지에 남으며, 새로 제안할 수 없다.
- 제안과 확정은 채팅방에 시스템 메시지로 알린다.
- 해제된 방에서는 제안하거나 동의할 수 없고, 기존 약속도 볼 수 없다.

### F10. N분의 1 정산

- 결제한 사람이 제목과 총액을 입력해 정산을 확정한다. 요청한 사람이 결제자가 되며, 다른 그룹원의 동의는 받지 않는다.
- 항상 그룹원 전원이 똑같이 나눈다. 나누어떨어지지 않는 몇 원은 결제자가 부담한다.
- 제목은 1~30자, 총액은 1인 부담액이 1원 이상이 되는 금액부터 1,000만 원까지다.
- 확정하면 바로 채팅방의 공지로 표시된다.
- 결제자만 나머지 그룹원의 입금을 한 명씩 확인한다. 모두 확인하면 정산이 완료된다.
- 한 방에서 진행 중인 정산은 하나다. 완료되면 누구나 새로 만들 수 있다.
- 정산 수정, 취소, 입금 확인 취소 기능은 없다. 실제 송금은 서비스 밖에서 한다.
- 정산 요청과 완료는 채팅방에 시스템 메시지로 알린다.
- 정산이 끝나지 않아도 그룹을 해제할 수 있다. 해제된 방에서는 정산을 만들거나 입금을 확인할 수 없고, 기존 정산도 볼 수 없다.

### F11. 미니게임 (사다리 타기)

- 그룹원 누구나 시작할 수 있고, 다른 그룹원의 동의는 받지 않는다. 항상 그룹원 전원이 참여한다.
- 이름은 자동으로 채워지고, 시작하는 사람이 아래 칸에 걸릴 항목을 직접 적는다. 항목은 칸마다 10자까지이고 한 칸 이상 적어야 한다. 빈칸은 "통과"가 된다.
- 한 칸만 적으면 한 명만 걸린다. 여러 칸을 적으면 그 수만큼 걸린다.
- 시작하면 DB가 이름 자리와 가로줄을 무작위로 정한다. 이름 자리를 섞어야 모두 같은 확률로 걸린다. 그룹원 모두 같은 사다리와 결과를 본다.
- 여러 명이 동시에 시작하면 먼저 시작한 게임 하나를 같이 본다. 횟수 제한 없이 다시 할 수 있다.
- 누가 시작하면 채팅방에 있는 그룹원 모두에게 사다리 창이 자동으로 열리고 내려가는 모습이 재생된다. 그때 없던 사람은 다음에 채팅방에 들어올 때 한 번 열린다. 공지로 등록되는 약속·정산과 달리 공지에는 남기지 않는다.
- 나중에 창을 직접 열면 마지막 결과가 보이고, "다시 하기"로 새로 시작할 수 있다.
- 시작하면 채팅방에 시스템 메시지로 알린다. 벌칙을 했는지는 확인하지 않는다.
- 해제된 방에서는 시작할 수 없고, 지난 결과도 볼 수 없다.

### 공통 조건

- 접근 권한은 화면이 아니라 DB에서 검사한다.
- 정해진 문구가 없는 오류에는 "문제가 생겼어요. 잠시 후 다시 시도해주세요."를 표시한다.

---

## IA 및 화면 설계서

### 서비스 구조 (IA)

```text
/login  S01 로그인 · S02 회원가입
    ├─ 프로필이 없거나 학교가 비어 있거나 취향이 5개가 아니면 → /profile  S03 프로필 작성 → 홈
    └─ 프로필이 있으면 → /         S04 홈
                          ├─ /profile  S05 프로필 수정
                          ├─ S04-A 매칭 신청 전
                          │   └─ S04-B 매칭 대기 중
                          │       └─ 조건 충족 → S06 매칭 완료 안내
                          │                       └─ 채팅으로 가기 → S07 그룹 채팅방
                          └─ /rooms/[id]  S07 그룹 채팅방 (활성 그룹)
                                           ├─ 그룹원 정보
                                           ├─ S08 약속 제안 및 확정 (추가 예정)
                                           ├─ S09 N분의 1 정산 (추가 예정)
                                           ├─ S10 공지사항 (추가 예정)
                                           ├─ S11 미니게임
                                           └─ S12 만남 완료 확인
                                                └─ 2명 확인 → 그룹 해제 → 홈
```

### 페이지별 화면 설계

"(추가 예정)"으로 표시한 항목은 아직 만들지 않았다.

| 페이지                            | 주요 UI 요소                                                                                                                              | 사용자 행동                                     | 비고                                                                                                                                                                              |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S01 로그인 `/login`               | 아이디, 비밀번호, 로그인 버튼, 회원가입 링크                                                                                              | 로그인, 회원가입 화면 이동                      | 미로그인 상태에서 로그인 화면으로 이동. 프로필 미작성 시 S03, 작성 완료 시 S04로 이동                                                                                             |
| S02 회원가입 `/login`             | 아이디, 비밀번호, 비밀번호 확인(추가 예정), 참여 코드, 가입 버튼                                                                          | 가입, 로그인 화면 이동                          | 가입 성공 시 S03으로 이동                                                                                                                                                         |
| S03 프로필 작성 `/profile`        | 이름, 나이, 분반, 학교, 성별, 본인 MBTI, 상대 성별·MBTI 선호, 분야별 취향 버튼 및 선택 수                                                 | 프로필 작성 후 저장                             | 취향 정확히 5개 선택. 학교는 15개 중 선택. 본인 MBTI는 16개 유형 또는 "모름". 상대 성별 선호는 동성/상관없음, 상대 MBTI 선호는 지표별 최대 1개 또는 미선택. 참여 코드는 묻지 않음 |
| S04 홈 `/`                        | 내 프로필 요약, 프로필 수정·로그아웃 메뉴, 매칭 상태, 실시간 전체 대기 인원, 밸런스 게임(추가 예정), 매칭 신청·매칭 취소·채팅방 가기 버튼 | 매칭 신청·취소, 프로필 수정, 채팅방 입장        | 신청 전(S04-A)·대기 중(S04-B) 상태를 같은 화면에 표시. 대기 중에도 취소하거나 다른 화면으로 이동할 수 있음. 매칭 성사 시 S06 자동 표시. 활성 그룹이 있으면 새 매칭 불가           |
| S05 프로필 수정 `/profile`        | 기존 프로필 정보, 취향 및 선호 선택, 저장 버튼                                                                                            | 정보 수정 후 저장                               | S03과 동일한 입력 규칙. 대기 중에 수정하면 대기는 유지되고, 바뀐 정보로 매칭을 다시 검사                                                                                          |
| S06 매칭 완료 `/`                 | 매칭 완료 안내, 공통 취향, "채팅으로 가기"·"나중에" 버튼                                                                                  | 그룹 채팅방 입장                                | 성별 선호 조건을 충족하고 4명 모두의 공통 취향이 1개 이상인 4인 그룹 자동 생성·참여. 별도 수락·거절 없음. "나중에"를 누르면 홈에 남고 매칭은 유지                                 |
| S07 그룹 채팅방 `/rooms/[id]`     | 상단 그룹원 정보 메뉴, 공통 취향, 공지사항 영역, 메시지, 입력창, 약속·정산·공지·미니게임·만남 완료 메뉴                                   | 채팅, 그룹원 프로필 확인, 각 기능 이용          | 공지사항 영역과 약속·정산·공지 메뉴는 추가 예정. 공지 미등록 시 공지 영역은 빈칸. 그룹원 정보는 이름·나이·분반·학교·MBTI. 중도 탈퇴 기능 미제공                                   |
| S08 약속 제안 및 확정 (추가 예정) | 날짜, 시간, 장소, 메모, 그룹원별 동의 상태, 제안·동의 버튼                                                                                | 약속 제안, 동의                                 | 약속은 방마다 1개. 약속 시각까지 동의 대기, 지나면 종료 후 새로 제안 가능. 전원 동의 시 약속 확정 및 공지 자동 등록                                                               |
| S09 N분의 1 정산 (추가 예정)      | 정산 제목, 총액, 결제자, 참여 인원, 1인 부담액, 그룹원별 입금 상태                                                                        | 정산 요청·확정, 요청자의 입금 확인 및 완료 처리 | 균등 분배만 허용. 그룹원 별도 동의 없이 요청자 확정 시 공지 자동 등록                                                                                                             |
| S10 공지사항 (추가 예정)          | 등록된 약속·정산 공지 목록 및 상세                                                                                                        | 공지 및 관련 약속·정산 확인                     | 약속·정산 확정 시 자동 등록. 직접 공지 작성 불가                                                                                                                                  |
| S11 미니게임                      | 사다리, 그룹원 이름, 항목 입력 칸, 시작 버튼, 진행 화면, 걸린 사람, 다시 하기 버튼                                                        | 미니게임 진행, 채팅방 복귀                      | 누가 시작하면 그룹원 모두에게 자동으로 열림. 매칭·정산·그룹 해제에 영향 없음                                                                                                      |
| S12 만남 완료 확인                | 완료 확인 버튼, 확인 인원, 미완료 정산 경고(추가 예정)                                                                                    | 만남 완료 확인                                  | 서로 다른 2명 확인 시 그룹 해제. 미완료 정산이 있어도 경고 후 해제 허용. 그룹 해제 후 채팅방은 읽기만 가능. 홈으로 복귀하여 재매칭 가능                                           |

### 주요 상태 및 정책

| 기능      | 상태 전이                                                                                               |
| --------- | ------------------------------------------------------------------------------------------------------- |
| 매칭      | 미매칭 → 대기 → 조건 충족 시 자동 매칭 → 활성 그룹                                                      |
| 약속      | 제안 없음 → 제안 및 동의 대기 → 전원 동의 → 확정 및 공지 등록. 확정 전에 약속 시각이 지나면 → 제안 없음 |
| 정산      | 작성 → 요청자 확정 및 공지 등록 → 그룹원별 입금 확인 → 완료                                             |
| 공지      | 미등록(채팅방 공지 영역 빈칸) → 약속 또는 정산 확정 시 자동 등록                                        |
| 만남 완료 | 확인 전 → 1명 확인 → 2명 확인 → 그룹 해제 → 미매칭                                                      |

약속과 정산은 DB와 API만 작성했고 화면은 추가 예정이다. 공지 화면도 추가 예정이다. 매칭 대기 상태는 새로고침 및 재접속 시에도 복구한다. 약속·정산의 진행 순서는 강제하지 않으며 그룹 해제 전까지 사용할 수 있다.

### 취향 목록

6개 대분류, 36개 중분류 중 정확히 5개를 선택한다.

| 대분류            | 중분류                                                                                                                          |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 운동/액티비티 (6) | 헬스, 러닝, 구기종목(축구·농구·야구 등), 등산/클라이밍, 격투기, 배드민턴/테니스                                                 |
| 문화/예술 (5)     | 영화/드라마, 음악/콘서트, 전시회, 독서, 사진                                                                                    |
| 실내/여가 (6)     | 게임, 보드게임, 맛집탐방, 카페투어, 여행, 요리                                                                                  |
| 관람/덕질 (5)     | 스포츠 직관·중계, 애니메이션/웹툰, 유튜브/예능, 아이돌/밴드, 패션/쇼핑                                                          |
| 자기계발/캠프 (4) | AI/테크, 외국어 회화, 재테크/주식, 진로/대학원                                                                                  |
| 음식 (10)         | 한식, 중식, 일식, 양식, 아시안(쌀국수·마라 등), 분식, 패스트푸드(버거·피자·치킨), 디저트/빵지순례, 술(맥주·소주·위스키), 논알콜 |

---

## DB 스키마

### ERD

```mermaid
erDiagram
  auth_users ||--o| profiles : "계정"
  profiles ||--o{ profile_tastes : "고른 취향"
  tastes ||--o{ profile_tastes : ""
  rooms ||--o{ room_members : "참여자"
  profiles ||--o{ room_members : ""
  rooms ||--o{ messages : "대화"
  profiles |o--o{ messages : "보낸 사람"
  balance_questions ||--o{ balance_votes : "투표"
  profiles ||--o{ balance_votes : ""
  rooms ||--o| appointments : "약속"
  profiles |o--o{ appointments : "제안자"
  appointments ||--o{ appointment_agreements : "동의"
  profiles ||--o{ appointment_agreements : ""
  rooms ||--o{ settlements : "정산"
  profiles ||--o{ settlements : "결제자"
  settlements ||--o{ settlement_shares : "입금"
  profiles ||--o{ settlement_shares : ""
  rooms ||--o{ ladder_games : "미니게임"
  profiles |o--o{ ladder_games : "시작한 사람"

  auth_users {
    uuid id PK
  }
  profiles {
    uuid id PK, FK
    text name
    int age
    int class_no
    text school
    text mbti
    text gender
    text gender_preference
    text preferred_mbti
    timestamptz requested_at
  }
  tastes {
    int id PK
    text category
    text name UK
  }
  profile_tastes {
    uuid user_id PK, FK
    int taste_id PK, FK
  }
  rooms {
    uuid id PK
    numeric score
    timestamptz created_at
    timestamptz closed_at
  }
  room_members {
    uuid room_id PK, FK
    uuid user_id PK, FK
    timestamptz joined_at
    timestamptz met_at
  }
  messages {
    bigint id PK
    uuid room_id FK
    uuid user_id FK
    text body
    timestamptz created_at
  }
  balance_questions {
    int id PK
    text question UK
    text option_a
    text option_b
  }
  balance_votes {
    int question_id PK, FK
    uuid user_id PK, FK
    text choice
    timestamptz created_at
  }
  appointments {
    int id PK
    uuid room_id FK, UK
    uuid proposer_id FK
    timestamptz meet_at
    text place
    text memo
    timestamptz created_at
    timestamptz confirmed_at
  }
  appointment_agreements {
    int appointment_id PK, FK
    uuid user_id PK, FK
    timestamptz agreed_at
  }
  settlements {
    int id PK
    uuid room_id FK
    uuid payer_id FK
    text title
    int total
    int member_count
    int per_person
    timestamptz created_at
  }
  settlement_shares {
    int settlement_id PK, FK
    uuid user_id PK, FK
    timestamptz paid_at
  }
  ladder_games {
    int id PK
    uuid room_id FK
    uuid starter_id FK
    uuid[] players
    text[] missions
    int[] rungs
    timestamptz created_at
  }
  camp_settings {
    int id PK
    text join_code
  }
```

`auth_users`는 Supabase가 관리하는 계정 테이블 `auth.users`다. `camp_settings`는 다른 테이블과 연결되지 않는다.

### 테이블 목록

| 테이블명                 | 설명                                   |
| ------------------------ | -------------------------------------- |
| `camp_settings`          | 참여 코드. 사용자는 조회 불가          |
| `profiles`               | 참가자 정보, 상대 선호, 매칭 대기 여부 |
| `tastes`                 | 취향 목록(6개 분야)                    |
| `profile_tastes`         | 내가 고른 취향                         |
| `rooms`                  | 매칭된 그룹의 채팅방                   |
| `room_members`           | 방 참여자                              |
| `messages`               | 채팅 메시지                            |
| `appointments`           | 방에서 잡은 약속                       |
| `appointment_agreements` | 약속에 동의한 사람                     |
| `settlements`            | 방에서 요청한 정산                     |
| `settlement_shares`      | 정산에서 돈을 보낼 사람과 입금 여부    |
| `ladder_games`           | 방에서 한 사다리 타기                  |

### 컬럼 설명

#### `profiles` — 참가자 프로필 (한 사람당 한 줄)

| 컬럼                | 나타내는 것                             | 값과 규칙                                                    |
| ------------------- | --------------------------------------- | ------------------------------------------------------------ |
| `id`                | 사용자. 계정(`auth.users.id`)과 같은 값 | 계정을 삭제하면 프로필도 삭제                                |
| `name`              | 이름                                    | 필수, 1~20자                                                 |
| `age`               | 나이                                    | 필수, 15~100                                                 |
| `class_no`          | 분반                                    | 필수, 1~3                                                    |
| `school`            | 학교                                    | 정해진 15개 중 하나. 학교를 받기 전에 저장한 프로필은 `null` |
| `mbti`              | 본인의 MBTI                             | 16가지 중 하나, 모르면 `null`                                |
| `gender`            | 성별. 본인만 조회                       | 필수, `male` 또는 `female`                                   |
| `gender_preference` | 성별 선호. 본인만 조회                  | 필수, `same`(동성만) 또는 `any`(상관없음)                    |
| `preferred_mbti`    | 상대에게 바라는 MBTI. 본인만 조회       | 4글자. 상관없는 자리는 `_` (예: `E__P`)                      |
| `requested_at`      | 매칭을 신청한 시각                      | 값이 있으면 대기 중. 신청 전이거나 취소·매칭된 뒤에는 `null` |

#### `tastes` — 고를 수 있는 취향 목록

| 컬럼       | 나타내는 것                                        | 값과 규칙                                                         |
| ---------- | -------------------------------------------------- | ----------------------------------------------------------------- |
| `id`       | 취향 번호. 프로필 JSON의 `taste_ids`에 들어가는 값 | 자동 증가                                                         |
| `category` | 취향의 대분류. 화면에서 묶을 때 사용               | `sports`, `culture`, `indoor`, `fandom`, `growth`, `food` 중 하나 |
| `name`     | 화면에 보이는 취향 이름 (예: 러닝, 한식)           | 필수, 중복 불가                                                   |

#### `profile_tastes` — 누가 어떤 취향을 골랐는지 (한 사람이 고른 취향마다 한 줄)

| 컬럼       | 나타내는 것      | 값과 규칙                        |
| ---------- | ---------------- | -------------------------------- |
| `user_id`  | 취향을 고른 사람 | `profiles.id`                    |
| `taste_id` | 고른 취향        | `tastes.id`. 같은 취향은 한 번만 |

#### `rooms` — 매칭으로 만들어진 채팅방

| 컬럼         | 나타내는 것                                             | 값과 규칙          |
| ------------ | ------------------------------------------------------- | ------------------ |
| `id`         | 방 번호. 채팅방 주소 `/rooms/[id]`에 사용               | 자동 생성(uuid)    |
| `score`      | 점수 기준으로 매칭하던 때의 그룹 점수. 지금은 쓰지 않음 | 새 방은 `null`     |
| `created_at` | 방이 만들어진 시각                                      | 자동 기록          |
| `closed_at`  | 모임이 완료되어 그룹이 해제된 시각                      | 진행 중이면 `null` |

#### `room_members` — 어느 방에 누가 있는지 (참여자마다 한 줄)

| 컬럼        | 나타내는 것                                          | 값과 규칙                        |
| ----------- | ---------------------------------------------------- | -------------------------------- |
| `room_id`   | 참여한 방                                            | `rooms.id`                       |
| `user_id`   | 참여한 사람                                          | `profiles.id`. 같은 방에 한 번만 |
| `joined_at` | 방에 들어온 시각. 기록용이며 아직 화면에는 쓰지 않음 | 자동 기록                        |
| `met_at`    | "만났어요"를 누른 시각                               | 누르기 전에는 `null`             |

#### `messages` — 채팅 메시지 (메시지마다 한 줄)

| 컬럼         | 나타내는 것                   | 값과 규칙                                                   |
| ------------ | ----------------------------- | ----------------------------------------------------------- |
| `id`         | 메시지 번호. 대화 순서를 정함 | 자동 증가                                                   |
| `room_id`    | 메시지가 속한 방              | `rooms.id`                                                  |
| `user_id`    | 보낸 사람                     | `profiles.id`. `null`이면 시스템 안내(공통 취향, 모임 완료) |
| `body`       | 메시지 내용                   | 앞뒤 공백을 빼고 1~500자                                    |
| `created_at` | 보낸 시각. 메시지 옆에 표시   | 자동 기록                                                   |

#### `balance_questions` — 밸런스 게임 질문 (질문마다 한 줄)

| 컬럼                   | 나타내는 것                   | 값과 규칙       |
| ---------------------- | ----------------------------- | --------------- |
| `id`                   | 질문 번호. 이 순서대로 보여줌 | 자동 증가       |
| `question`             | 질문                          | 필수, 중복 불가 |
| `option_a`, `option_b` | 두 선택지                     | 필수            |

#### `balance_votes` — 밸런스 게임 투표 (한 사람이 투표한 질문마다 한 줄)

| 컬럼          | 나타내는 것 | 값과 규칙                     |
| ------------- | ----------- | ----------------------------- |
| `question_id` | 투표한 질문 | `balance_questions.id`        |
| `user_id`     | 투표한 사람 | `profiles.id`. 질문마다 한 표 |
| `choice`      | 고른 선택지 | `A` 또는 `B`                  |
| `created_at`  | 투표한 시각 | 자동 기록                     |

#### `appointments` — 약속 (방마다 최대 한 줄)

| 컬럼           | 나타내는 것             | 값과 규칙                                          |
| -------------- | ----------------------- | -------------------------------------------------- |
| `id`           | 약속 번호               | 자동 증가                                          |
| `room_id`      | 약속을 잡은 방          | `rooms.id`. 방마다 하나                            |
| `proposer_id`  | 제안한 사람             | `profiles.id`. 계정을 삭제하면 `null`              |
| `meet_at`      | 만나는 날짜와 시각      | 필수. 제안할 때 이후 시각이어야 함                 |
| `place`        | 장소                    | 필수, 1~50자                                       |
| `memo`         | 메모                    | 200자까지, 없으면 `null`                           |
| `created_at`   | 제안한 시각             | 자동 기록                                          |
| `confirmed_at` | 모두 동의해 확정된 시각 | 확정 전이면 `null`. `meet_at`도 지났으면 끝난 제안 |

#### `appointment_agreements` — 약속 동의 (동의한 사람마다 한 줄)

| 컬럼             | 나타내는 것 | 값과 규칙                                   |
| ---------------- | ----------- | ------------------------------------------- |
| `appointment_id` | 동의한 약속 | `appointments.id`                           |
| `user_id`        | 동의한 사람 | `profiles.id`. 줄이 없는 그룹원은 동의 대기 |
| `agreed_at`      | 동의한 시각 | 자동 기록                                   |

#### `settlements` — 정산 (요청마다 한 줄)

| 컬럼           | 나타내는 것               | 값과 규칙                                              |
| -------------- | ------------------------- | ------------------------------------------------------ |
| `id`           | 정산 번호                 | 자동 증가                                              |
| `room_id`      | 정산하는 방               | `rooms.id`                                             |
| `payer_id`     | 결제자이자 요청자         | `profiles.id`                                          |
| `title`        | 정산 제목                 | 필수, 1~30자                                           |
| `total`        | 결제 총액(원)             | `member_count` 이상, 1,000만 이하                      |
| `member_count` | 결제자를 포함한 참여 인원 | 요청할 때의 그룹원 수                                  |
| `per_person`   | 1인 부담액(원)            | `total ÷ member_count`에서 소수점을 버린 값. 자동 계산 |
| `created_at`   | 확정한 시각               | 자동 기록                                              |

#### `settlement_shares` — 입금 상태 (돈을 보낼 사람마다 한 줄, 결제자 제외)

| 컬럼            | 나타내는 것                 | 값과 규칙                                             |
| --------------- | --------------------------- | ----------------------------------------------------- |
| `settlement_id` | 정산                        | `settlements.id`                                      |
| `user_id`       | 돈을 보낼 사람              | `profiles.id`                                         |
| `paid_at`       | 결제자가 입금을 확인한 시각 | 입금 미완료면 `null`. 모든 줄에 값이 있으면 정산 완료 |

#### `ladder_games` — 사다리 타기 (한 판마다 한 줄)

| 컬럼         | 나타내는 것          | 값과 규칙                                               |
| ------------ | -------------------- | ------------------------------------------------------- |
| `id`         | 게임 번호            | 자동 증가                                               |
| `room_id`    | 게임을 한 방         | `rooms.id`                                              |
| `starter_id` | 시작한 사람          | `profiles.id`. 계정을 삭제하면 `null`                   |
| `players`    | 세로줄 위쪽의 참여자 | 왼쪽부터 `profiles.id` 목록                             |
| `missions`   | 세로줄 아래쪽의 항목 | 왼쪽부터. 참여자 수와 같은 개수. 빈칸은 `통과`          |
| `rungs`      | 가로줄               | 위부터. 값 `n`은 `n`번과 `n+1`번 세로줄(0부터)을 잇는다 |
| `created_at` | 시작한 시각          | 자동 기록                                               |

#### `camp_settings` — 캠프 설정 (전체에서 한 줄만)

| 컬럼        | 나타내는 것                    | 값과 규칙                |
| ----------- | ------------------------------ | ------------------------ |
| `id`        | 줄을 하나로 제한하기 위한 번호 | 항상 1                   |
| `join_code` | 가입할 때 확인하는 참여 코드   | 필수. 앱에서는 조회 불가 |

#### `auth.users` — 로그인 계정 (Supabase가 관리, 이 서비스에서 쓰는 컬럼만)

| 컬럼                 | 나타내는 것                     | 값과 규칙                         |
| -------------------- | ------------------------------- | --------------------------------- |
| `id`                 | 계정 번호. `profiles.id`와 연결 | 자동 생성(uuid)                   |
| `email`              | 로그인 아이디                   | `<아이디>@taste-matching.invalid` |
| `encrypted_password` | 비밀번호                        | 해시로 저장되어 원문은 볼 수 없음 |

### 주요 테이블 스키마

```sql
create table camp_settings (
  id        int primary key default 1 check (id = 1),
  join_code text not null
);

create table profiles (
  id       uuid primary key references auth.users(id) on delete cascade,
  name     text not null check (char_length(name) between 1 and 20),
  age      int  not null check (age between 15 and 100),
  class_no int  not null check (class_no between 1 and 3),
  mbti     text check (mbti ~ '^[EI][NS][TF][JP]$'),
  school   text check (school in (
    'KAIST', 'DGIST', '숙명여대', '이화여대', '한양대', '고려대', '연세대', '전남대',
    'UNIST', 'GIST', '포항공대', '전북대', '성균관대', '부산대', '서울대')), -- 저장할 때 필수
  -- 아래는 본인만 조회
  gender            text not null check (gender in ('male', 'female')),
  gender_preference text not null check (gender_preference in ('same', 'any')),
  preferred_mbti    text not null default '____' check (preferred_mbti ~ '^[EI_][NS_][TF_][JP_]$'),
  requested_at      timestamptz -- 값이 있으면 매칭 대기 중
);

create table tastes (
  id       int generated always as identity primary key,
  category text not null check (category in ('sports', 'culture', 'indoor', 'fandom', 'growth', 'food')),
  name     text not null unique
);

create table profile_tastes (
  user_id  uuid references profiles(id) on delete cascade,
  taste_id int  references tastes(id),
  primary key (user_id, taste_id)
);

create table rooms (
  id         uuid primary key default gen_random_uuid(),
  score      numeric, -- 점수 매칭을 쓰던 때의 기록. 새 방은 null
  created_at timestamptz not null default now(),
  closed_at  timestamptz -- 값이 있으면 모임이 끝나 해제된 그룹
);

create table room_members (
  room_id   uuid references rooms(id) on delete cascade,
  user_id   uuid references profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  met_at    timestamptz, -- 모임 확인을 누른 시각
  primary key (room_id, user_id)
);

create table balance_questions (
  id       int generated always as identity primary key,
  question text not null unique,
  option_a text not null,
  option_b text not null
);

-- 한 사람이 질문마다 한 표. 매칭되어 대기가 끝나도 표는 남는다.
create table balance_votes (
  question_id int  references balance_questions(id) on delete cascade,
  user_id     uuid references profiles(id) on delete cascade,
  choice      text not null check (choice in ('A', 'B')),
  created_at  timestamptz not null default now(),
  primary key (question_id, user_id)
);

-- 약속은 방마다 하나
create table appointments (
  id           int generated always as identity primary key,
  room_id      uuid not null unique references rooms(id) on delete cascade,
  proposer_id  uuid references profiles(id) on delete set null,
  meet_at      timestamptz not null,
  place        text not null check (char_length(place) between 1 and 50),
  memo         text check (char_length(memo) between 1 and 200),
  created_at   timestamptz not null default now(),
  confirmed_at timestamptz -- 값이 있으면 확정된 약속
);

create table appointment_agreements (
  appointment_id int  references appointments(id) on delete cascade,
  user_id        uuid references profiles(id) on delete cascade,
  agreed_at      timestamptz not null default now(),
  primary key (appointment_id, user_id)
);

create table settlements (
  id           int generated always as identity primary key,
  room_id      uuid not null references rooms(id) on delete cascade,
  payer_id     uuid not null references profiles(id) on delete cascade, -- 결제자이자 요청자
  title        text not null check (char_length(title) between 1 and 30),
  total        int  not null check (total <= 10000000),
  member_count int  not null, -- 결제자를 포함한 참여 인원
  per_person   int  generated always as (total / member_count) stored, -- 나누어떨어지지 않는 몇 원은 결제자가 부담한다
  created_at   timestamptz not null default now(),
  check (total >= member_count) -- 1인 부담액은 1원 이상
);
create index on settlements (room_id, id);

-- 돈을 보낼 사람마다 한 줄. 결제자는 넣지 않는다.
create table settlement_shares (
  settlement_id int  references settlements(id) on delete cascade,
  user_id       uuid references profiles(id) on delete cascade,
  paid_at       timestamptz, -- 결제자가 입금을 확인한 시각. null이면 입금 미완료
  primary key (settlement_id, user_id)
);

create table ladder_games (
  id         int generated always as identity primary key,
  room_id    uuid not null references rooms(id) on delete cascade,
  starter_id uuid references profiles(id) on delete set null, -- 시작한 사람이 계정을 삭제하면 null
  players    uuid[] not null, -- 세로줄 위쪽의 참여자. 왼쪽부터
  missions   text[] not null, -- 세로줄 아래쪽의 항목. 왼쪽부터. 빈칸은 '통과'
  rungs      int[]  not null, -- 가로줄. 위부터, 값 n은 n번과 n+1번 세로줄(0부터)을 잇는다
  created_at timestamptz not null default now(),
  check (cardinality(players) = cardinality(missions))
);
create index on ladder_games (room_id, id);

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
- **성별과 선호는 `profiles`에 두되 컬럼 권한으로 숨긴다.** 같은 방 사람은 이름, 나이, 분반, 학교, MBTI만 조회할 수 있고, 본인은 `get_my_profile`로 모든 항목을 확인한다.
- **프로필은 JSON으로 주고받고, 저장은 컬럼으로 나눠서 한다.** 값의 범위를 DB가 검사하고 취향으로 매칭할 수 있게 하기 위해서다.
- **대기 여부는 `profiles.requested_at`으로 구분한다.** 값이 있으면 대기 중이고, 매칭되거나 취소하면 `null`이 된다.
- **진행 중인 그룹은 한 사람당 하나다.** 4명 고정과 중복 참여 방지는 매칭 함수가 지킨다.
- **매칭 조합은 DB에서 고른다.** 다른 사람의 성별과 선호를 화면으로 보내지 않기 위해서다.
- **해제된 방의 데이터는 지우지 않지만 그룹원도 볼 수 없다.** `is_room_member`와 `shares_room`이 진행 중인 방만 인정한다. 참여 기록은 직전 그룹과 똑같은 4명이 다시 매칭되는 것을 막는 데 쓴다.
- **시스템 메시지는 `messages.user_id`가 `null`이다.** 공통 취향, 약속 제안과 확정, 정산 요청과 완료, 사다리 타기 시작, 모임 완료 안내에 쓴다.
- **확정된 약속과 정산이 곧 공지다.** 같은 내용을 공지 테이블에 따로 저장하지 않는다.
- **계정을 삭제하면** 프로필, 고른 취향, 방 참여 기록, 약속 동의, 보낸 메시지가 함께 삭제된다. 제안한 약속은 제안자만 비운 채 남고, 결제자로 요청한 정산은 함께 삭제된다. 지난 사다리 타기 결과는 남는다.

### DB 함수

| 함수                            | 역할                                                                        | 결과                            |
| ------------------------------- | --------------------------------------------------------------------------- | ------------------------------- |
| `check_join_code`               | 가입 화면에서 참여 코드가 맞는지 확인. 로그인 전에도 호출 가능              | 참 또는 거짓                    |
| `save_profile`                  | 프로필과 취향 저장. 최초 저장 때 가입할 때 입력한 참여 코드를 확인          | 없음                            |
| `get_my_profile`                | 저장된 내 프로필 조회                                                       | 프로필 JSON, 없으면 `null`      |
| `my_match_status`               | 내 매칭 상태, 대기 인원, 진행 중인 방 조회                                  | 상태 JSON                       |
| `request_match`                 | 학교가 있고 취향이 5개인지 확인하고 매칭 신청, 조건에 맞으면 그룹과 방 생성 | 방 id, 대기면 `null`            |
| `cancel_match`                  | 대기 취소                                                                   | 없음                            |
| `confirm_meeting`               | 모임 확인. 2명째에 그룹 해제                                                | 해제되었으면 참                 |
| `common_tastes`                 | 그룹원이 모두 고른 취향 조회                                                | 취향 목록                       |
| `try_match`                     | 조건에 맞는 4명을 골라 방 생성. 화면에서는 호출 불가                        | 방 id, 없으면 `null`            |
| `next_balance_question`         | 대기 중에 아직 투표하지 않은 다음 밸런스 게임 질문 조회                     | 질문 JSON, 모두 답했으면 `null` |
| `vote_balance`                  | 밸런스 게임 투표. 이미 투표했으면 처음 고른 값을 유지                       | 내 선택과 선택지별 인원수       |
| `propose_appointment`           | 약속 제안. 제안한 사람은 자동으로 동의                                      | 약속 id                         |
| `agree_appointment`             | 약속 동의. 그룹원이 모두 동의하면 확정                                      | 확정되었으면 참                 |
| `create_settlement`             | 정산 확정. 부른 사람이 결제자가 됨                                          | 정산 id                         |
| `confirm_payment`               | 결제자가 한 사람의 입금을 확인                                              | 모두 입금해 완료되었으면 참     |
| `start_ladder`                  | 사다리 타기 시작. 아직 못 본 게임이 있으면 새로 만들지 않음                 | 게임 id                         |
| `is_room_member`, `shares_room` | 접근 권한 검사에 사용                                                       | 참 또는 거짓                    |

매칭은 한 번에 하나씩 처리한다(advisory lock). 동시에 신청해도 한 사람이 두 그룹에 들어가지 않게 하기 위해서다.

| 오류                     | 의미                                                               |
| ------------------------ | ------------------------------------------------------------------ |
| `NOT_SIGNED_IN`          | 로그인하지 않음                                                    |
| `JOIN_CODE_NOT_VERIFIED` | 가입할 때 맞는 참여 코드를 입력하지 않은 계정임                    |
| `BAD_TASTE_COUNT`        | 프로필을 저장하거나 매칭을 신청할 때 취향이 5개가 아님             |
| `NO_SCHOOL`              | 프로필을 저장하거나 매칭을 신청할 때 학교가 없음                   |
| `NO_PROFILE`             | 프로필 없이 매칭을 신청함                                          |
| `NOT_WAITING`            | 대기 중이 아닌 사람이 밸런스 게임에 참여함                         |
| `NOT_ROOM_MEMBER`        | 그룹원이 아닌 사람이 모임을 확인하거나 약속·정산·미니게임을 이용함 |
| `ROOM_CLOSED`            | 약속·정산·미니게임을 이용하는 순간 방이 해제됨                     |
| `APPOINTMENT_EXISTS`     | 동의를 기다리거나 확정된 약속이 있는 방에서 다시 제안함            |
| `APPOINTMENT_EXPIRED`    | 약속 시각이 지나 끝난 제안에 동의함                                |
| `PAST_MEET_AT`           | 지난 시각으로 약속을 제안함                                        |
| `SETTLEMENT_EXISTS`      | 진행 중인 정산이 있는 방에서 새로 만듦                             |
| `NOT_PAYER`              | 결제자가 아닌 사람이 입금을 확인함                                 |
| `NOT_IN_SETTLEMENT`      | 돈을 보낼 사람이 아닌 사람의 입금을 확인함                         |
| `NO_LADDER_ITEM`         | 걸릴 항목을 하나도 적지 않고 사다리 타기를 시작함                  |
| `BAD_LADDER_ITEMS`       | 사다리 타기 항목이 10자를 넘거나 그룹원 수와 개수가 다름           |

### 접근 권한 (RLS)

로그인하지 않으면 모든 테이블에 접근할 수 없다.

| 테이블                                   | 조회                                                | 추가·수정                                                             |
| ---------------------------------------- | --------------------------------------------------- | --------------------------------------------------------------------- |
| `camp_settings`                          | 불가                                                | 불가 (SQL Editor에서만 관리)                                          |
| `profiles`                               | 본인, 같은 방 사람 (이름, 나이, 분반, 학교, MBTI만) | `save_profile`, 매칭 함수로만                                         |
| `tastes`                                 | 로그인한 사람                                       | 불가                                                                  |
| `profile_tastes`                         | 본인                                                | `save_profile`로만                                                    |
| `rooms`, `room_members`                  | 그룹원                                              | 매칭 함수, `confirm_meeting`으로만                                    |
| `balance_questions`, `balance_votes`     | 불가 (`next_balance_question`, `vote_balance`로만)  | `vote_balance`로만                                                    |
| `appointments`, `appointment_agreements` | 그룹원                                              | `propose_appointment`, `agree_appointment`로만                        |
| `settlements`, `settlement_shares`       | 그룹원                                              | `create_settlement`, `confirm_payment`로만                            |
| `ladder_games`                           | 그룹원                                              | `start_ladder`로만                                                    |
| `messages`                               | 그룹원                                              | 해제되지 않은 방에 그룹원이 본인 이름으로 추가만 가능. 수정·삭제 불가 |

`messages`, `room_members`, `appointments`, `appointment_agreements`, `settlements`, `settlement_shares`, `ladder_games`의 변경은 Supabase Realtime으로 전달된다.

### 초기 데이터

| 대분류                   | 취향                                                                                                                            |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| 운동/액티비티 (`sports`) | 헬스, 러닝, 구기종목(축구·농구·야구 등), 등산/클라이밍, 격투기, 배드민턴/테니스                                                 |
| 문화/예술 (`culture`)    | 영화/드라마, 음악/콘서트, 전시회, 독서, 사진                                                                                    |
| 실내/여가 (`indoor`)     | 게임, 보드게임, 맛집탐방, 카페투어, 여행, 요리                                                                                  |
| 관람/덕질 (`fandom`)     | 스포츠 직관·중계, 애니메이션/웹툰, 유튜브/예능, 아이돌/밴드, 패션/쇼핑                                                          |
| 자기계발/캠프 (`growth`) | AI/테크, 외국어 회화, 재테크/주식, 진로/대학원                                                                                  |
| 음식 (`food`)            | 한식, 중식, 일식, 양식, 아시안(쌀국수·마라 등), 분식, 패스트푸드(버거·피자·치킨), 디저트/빵지순례, 술(맥주·소주·위스키), 논알콜 |

전체 SQL은 `supabase/migrations/`의 파일을 번호 순서대로 적용한 결과이며, 초기 데이터는 `supabase/seed.sql`에 있다.

---

## API 문서

별도 서버 없이 Supabase가 제공하는 API를 사용한다. 참여 코드 확인을 제외한 모든 요청에 로그인이 필요하며, 권한은 DB의 RLS(행 단위 접근 제어)가 검사한다. 경로 앞에는 `https://<프로젝트>.supabase.co/rest/v1`이 붙는다.

| Method | Endpoint                                                                   | 설명                    | 요청                                                                               | 응답                                                                               | 인증    |
| ------ | -------------------------------------------------------------------------- | ----------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------- |
| POST   | `/rpc/check_join_code`                                                     | 참여 코드 확인          | `p_join_code`                                                                      | `true` 또는 `false`                                                                | 불필요  |
| POST   | `/rpc/save_profile`                                                        | 프로필 저장·수정        | `p_profile`(프로필 JSON)                                                           | 없음                                                                               | 필요    |
| POST   | `/rpc/get_my_profile`                                                      | 내 프로필 조회          | 없음                                                                               | 프로필 JSON, 없으면 `null`                                                         | 필요    |
| POST   | `/rpc/my_match_status`                                                     | 내 매칭 상태            | 없음                                                                               | `{state, waiting_count, room_id}`                                                  | 필요    |
| POST   | `/rpc/request_match`                                                       | 매칭 신청               | 없음                                                                               | 방 id, 대기면 `null`                                                               | 필요    |
| POST   | `/rpc/cancel_match`                                                        | 매칭 신청 취소          | 없음                                                                               | 없음                                                                               | 필요    |
| POST   | `/rpc/confirm_meeting`                                                     | 모임 확인               | `p_room_id`                                                                        | 그룹이 해제되었으면 `true`                                                         | 그룹원  |
| POST   | `/rpc/common_tastes`                                                       | 그룹의 공통 취향        | `p_room_id`                                                                        | `[{id, category, name}]`                                                           | 그룹원  |
| POST   | `/rpc/next_balance_question`                                               | 다음 밸런스 게임 질문   | `p_after_id`(넘긴 질문, 생략 가능)                                                 | `{id, question, option_a, option_b}`, 없으면 `null`                                | 대기 중 |
| POST   | `/rpc/vote_balance`                                                        | 밸런스 게임 투표        | `p_question_id, p_choice`(`A` 또는 `B`)                                            | `{my_choice, count_a, count_b}`                                                    | 대기 중 |
| POST   | `/rpc/propose_appointment`                                                 | 약속 제안               | `p_room_id, p_meet_at, p_place, p_memo`(생략 가능)                                 | 약속 id                                                                            | 그룹원  |
| POST   | `/rpc/agree_appointment`                                                   | 약속 동의               | `p_appointment_id`                                                                 | 확정되었으면 `true`                                                                | 그룹원  |
| POST   | `/rpc/create_settlement`                                                   | 정산 확정               | `p_room_id, p_title, p_total`                                                      | 정산 id                                                                            | 그룹원  |
| POST   | `/rpc/confirm_payment`                                                     | 입금 확인               | `p_settlement_id, p_user_id`                                                       | 정산이 완료되었으면 `true`                                                         | 결제자  |
| POST   | `/rpc/start_ladder`                                                        | 사다리 타기 시작        | `p_room_id, p_items`(칸마다 적은 항목), `p_seen_id`(마지막으로 본 게임, 생략 가능) | 게임 id                                                                            | 그룹원  |
| GET    | `/tastes`                                                                  | 취향 목록               | 없음                                                                               | `[{id, category, name}]`                                                           | 필요    |
| GET    | `/messages?room_id=eq.{id}`                                                | 메시지 조회             | 없음                                                                               | `[{id, room_id, user_id, body, created_at}]`                                       | 그룹원  |
| GET    | `/appointments?room_id=eq.{id}&select=*,appointment_agreements(user_id)`   | 약속과 동의한 사람 조회 | 없음                                                                               | `[{id, meet_at, place, memo, confirmed_at, ..., appointment_agreements}]`          | 그룹원  |
| GET    | `/settlements?room_id=eq.{id}&select=*,settlement_shares(user_id,paid_at)` | 정산과 입금 상태 조회   | 없음                                                                               | `[{id, payer_id, title, total, member_count, per_person, ..., settlement_shares}]` | 그룹원  |
| GET    | `/ladder_games?room_id=eq.{id}&order=id.desc&limit=1`                      | 최근 사다리 타기 조회   | 없음                                                                               | `[{id, room_id, starter_id, players, missions, rungs, created_at}]`                | 그룹원  |
| POST   | `/messages`                                                                | 메시지 전송             | `room_id, body`                                                                    | 없음                                                                               | 그룹원  |

프로필 JSON은 저장할 때와 조회할 때 모양이 같다. MBTI를 모르면 `null`이고, `preferred_mbti`에서 상관없는 자리는 `_`다. `state`는 `idle`, `waiting`, `matched` 중 하나다.

```json
{
  "name": "홍길동",
  "age": 20,
  "class_no": 1,
  "school": "KAIST",
  "mbti": "ENFP",
  "gender": "male",
  "gender_preference": "any",
  "preferred_mbti": "E__P",
  "taste_ids": [1, 9, 12, 29, 30]
}
```

가입, 로그인, 로그아웃은 Supabase Auth 라이브러리로 처리한다. 새 메시지, 방 생성, 약속과 동의, 정산과 입금 확인, 사다리 타기 시작은 Supabase Realtime으로 받는다.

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

| 분류       | 사용 기술                                |
| ---------- | ---------------------------------------- |
| Frontend   | Next.js 16, TypeScript, Tailwind CSS     |
| Backend    | Supabase (Auth, Realtime, Postgres 함수) |
| Database   | Supabase Postgres                        |
| Deployment | Vercel                                   |
| 기타       | Vitest, PGlite (테스트)                  |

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
