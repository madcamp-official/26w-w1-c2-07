# 취향 매칭 웹 서비스 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 취향이 맞는 캠프 참가자 4명을 채팅방으로 묶어 실제 만남으로 이어주는 웹을 배포한다.

> **2027-01-01 매칭 방식 변경:** Task 2, 4, 5와 6의 취향별 매칭(3~6명)은 이전 방식의 기록이다. 새 방식은 Task 8을 따르고, 서로 다르면 Task 8과 README가 우선한다.

**Architecture:** 화면은 Next.js 클라이언트 컴포넌트로 만들고 Supabase를 직접 호출한다. 매칭은 동시에 신청해도 정원을 넘지 않도록 Postgres 함수 안에서 처리하고, 권한은 RLS로 검사한다. 별도 백엔드 서버는 없다.

**Tech Stack:** Next.js 16(App Router), TypeScript, Tailwind CSS, Supabase(Postgres, Auth, Realtime), Vitest, PGlite, Vercel

**Spec:** [README.md](../../../README.md)

## Global Constraints

- 방 인원은 4명 고정. 그룹 점수가 55점 이상일 때만 방을 만든다.
- 한 사람은 한 번에 그룹 하나에만 들어간다.
- 로그인은 아이디와 비밀번호로 한다. 아이디는 영문 소문자와 숫자 4~20자이며, Supabase에는 `<아이디>@taste-matching.invalid` 형태의 이메일로 저장한다. 이 주소는 화면에 표시하지 않고, 나중에 바꾸지 않는다.
- 참여 코드는 가입할 때 한 번만 받는다. 이후에는 브라우저에 저장된 로그인 정보로 자동 로그인한다.
- 매칭 점수는 `docs/matching-score.md`를 따르고 DB 함수에서 계산한다.
- 학번은 받지 않는다. 이름, 나이, 분반, MBTI는 같은 방 사람에게 보이고, 성별과 선호는 본인에게만 보인다. 저장소가 공개이므로 실제 개인정보와 참여 코드를 커밋하지 않는다.
- 환경 변수는 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` 두 개뿐이다. Supabase secret key는 쓰지 않는다.
- 화면 문구는 한국어, 기준 화면 너비는 375px이다.
- 작업은 `feat/<이름>` 브랜치에서 하고 PR로 `main`에 합친다.

## Review Focus

1. 여러 명이 거의 동시에 신청해도 한 사람이 두 그룹에 들어가지 않고 방은 항상 4명이다. (Task 8)
2. 매칭 버튼을 두 번 눌러도 대기나 방 참여가 중복되지 않는다. (Task 2)
3. 방 주소를 알아낸 비그룹원이 메시지를 읽거나 쓸 수 없다. (Task 2, Task 5)
4. 휴대폰이 잠겼다 켜져 실시간 연결이 끊겨도 그 사이의 메시지가 보인다. (Task 5)
5. 한글 입력 중 Enter를 눌러도 메시지가 중복되거나 글자가 잘리지 않는다. (Task 5)

## File Structure

```text
src/
  app/
    layout.tsx, page.tsx        공통 틀, 홈
    login/page.tsx              로그인·가입
    profile/page.tsx            프로필 작성·수정
    rooms/[id]/page.tsx         채팅방
  components/
    AuthGate.tsx                로그인·프로필 여부에 따라 이동
    ProfileForm.tsx, TasteCard.tsx, MessageList.tsx, MessageInput.tsx
  lib/
    supabase.ts                 Supabase 클라이언트
    types.ts                    공용 타입
    api.ts                      DB 호출 함수 (화면은 이 파일만 사용)
    messages.ts, errors.ts      메시지 병합, 오류 문구
supabase/
  migrations/0001_init.sql      테이블, 함수, 권한
  seed.sql                      취향 목록
tests/
  db.test.ts, messages.test.ts, errors.test.ts
```

두 사람은 `types.ts`와 `api.ts`의 함수 모양을 기준으로 나눠 작업한다. Task 1이 끝나면 팀원 1은 Task 2~4, 팀원 2는 Task 5를 동시에 진행할 수 있다.

---

### Task 1: 프로젝트 생성과 시험 배포 (공통, Day 1)

**Files:**
- Create: Next.js 기본 파일, `src/lib/supabase.ts`, `src/lib/types.ts`, `.env.example`, `vitest.config.ts`
- Modify: `.gitignore`, `CLAUDE.md`, `README.md`(실행 방법의 환경 파일을 `.env.local`로)

**Interfaces:**
- Produces: `supabase` 클라이언트와 아래 타입

```ts
export type Taste = { id: number; category: 'hobby' | 'food'; name: string }
export type TasteStatus = {
  taste_id: number; name: string; category: 'hobby' | 'food'
  state: 'idle' | 'waiting' | 'matched'; waiting_count: number; room_id: string | null
}
export type ProfileInput = {
  name: string; age: number; class_no: number
  mbti: string | null; taste_ids: number[]
}
export type Member = { id: string; name: string; class_no: number; mbti: string | null }
export type Message = {
  id: number; room_id: string; user_id: string | null; body: string; created_at: string
}
export type Room = { id: string; tasteName: string; members: Member[] }
```

- [ ] **Step 1:** 저장소 밖 임시 폴더에서 `npx create-next-app@16 app --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm`을 실행한다. 결과물에서 `.git`, `node_modules`, `README.md`, `.gitignore`, `CLAUDE.md`를 제외하고 저장소로 복사한다.
- [ ] **Step 2:** `npm install @supabase/supabase-js`와 `npm install -D vitest @electric-sql/pglite`를 실행한다. `package.json`에 `"test": "vitest run"`을 추가하고, `vitest.config.ts`에 `@` → `src` 별칭을 설정한다.
- [ ] **Step 3:** `.gitignore`에 `.vercel`, `next-env.d.ts`, `*.tsbuildinfo`를 추가한다. `.env.example`에는 환경 변수 이름 두 개만 적는다.
- [ ] **Step 4:** Supabase 프로젝트를 만들고(지역: Seoul) Authentication에서 Email의 **Confirm email**을 끈다. 기본 메일 발송은 한도가 낮아 60명 가입에 맞지 않는다. URL과 publishable key를 `.env.local`에 넣는다.
- [ ] **Step 5:** `npm run build`가 성공하는지 확인하고 PR로 `main`에 합친다.
- [ ] **Step 6:** Vercel에 저장소를 연결하고 환경 변수 두 개를 등록한다. 조직 권한 때문에 연결할 수 없으면 `npx vercel --prod`로 배포한다. 휴대폰에서 배포 주소가 열리면 완료다. 주소를 README에 적는다.

---

### Task 2: DB, 매칭 함수, 권한 (팀원 1, Day 2)

**Files:**
- Create: `supabase/migrations/0001_init.sql`, `supabase/seed.sql`
- Test: `tests/db.test.ts`

**Interfaces:**
- 변경: 적용 후 `0002_profile_json.sql`에서 학번을 없애고 `save_profile(p_join_code, p_profile)`과 `get_my_profile()`을 JSON 방식으로 바꿨다. 아래 `0001` SQL은 최초 버전이다.
- 추가: `0003_check_join_code.sql`의 `check_join_code(p_join_code)`는 로그인 전에도 호출할 수 있고 `true` 또는 `false`를 돌려준다.
- 변경: `0004_age_in_profiles.sql`에서 나이를 `profiles`로 옮기고 `profile_private`을 없앴다.
- Produces: `save_profile`, `get_my_profile`, `check_join_code`, `join_taste`, `cancel_taste`, `my_taste_status` (인자와 응답은 README의 API 문서와 같다)
- 오류 메시지: `NOT_SIGNED_IN`, `BAD_JOIN_CODE`, `NO_TASTE`, `TASTE_NOT_IN_PROFILE`

- [ ] **Step 1: 테스트 준비.** PGlite에 Supabase 환경을 흉내 낸 뒤 마이그레이션과 seed를 실행한다. 사용자는 `request.jwt.claim.sub` 설정과 `set role authenticated`로 바꾼다.

```sql
create role anon; create role authenticated; create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
create publication supabase_realtime;
```

- [ ] **Step 2: 실패하는 테스트 작성.** 아래 경우를 각각 테스트로 만든다.

| 테스트 | 기대 결과 |
|---|---|
| 1, 2번째 신청 | `null` (대기) |
| 같은 사람이 두 번 신청 | `null`, 대기 인원은 그대로 1명 |
| 3번째 신청 | 방 id 반환, 첫 메시지가 `공통 취향: 운동!`으로 시작 |
| 4~6번째 신청 | 같은 방 id |
| 7, 8번째 신청 | `null` |
| 9번째 신청 | 새 방 id, 방 인원은 6명과 3명 |
| 대기 취소 후 다른 사람 신청 | 취소한 사람은 인원에 포함되지 않음 |
| 프로필에 없는 취향 신청 | `TASTE_NOT_IN_PROFILE` |
| 틀린 참여 코드로 최초 저장 | `BAD_JOIN_CODE` |
| 저장한 뒤 참여 코드 없이 수정 | 성공 |
| 비그룹원의 메시지 조회 / 전송 | 0건 / 권한 오류 |
| `user_id`를 지정해 메시지 전송 | 권한 오류 |
| 공백만 있는 메시지 | 오류 |
| `profiles`의 `age` 직접 조회 | 권한 오류 |
| `camp_settings` 조회, 로그인 없이 `profiles` 조회 | 권한 오류 |

- [ ] **Step 3:** `npx vitest run tests/db.test.ts`를 실행해 실패하는지 확인한다.
- [ ] **Step 4:** `0001_init.sql`에 README의 "주요 테이블 스키마" SQL을 넣고, 이어서 아래 SQL을 넣는다.

```sql
-- 권한 검사용 함수 (RLS 재귀를 피하려고 security definer 사용)
create function is_room_member(p_room_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.room_members
                 where room_id = p_room_id and user_id = auth.uid());
$$;

create function shares_room(p_user_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.room_members a
                 join public.room_members b using (room_id)
                 where a.user_id = auth.uid() and b.user_id = p_user_id);
$$;

-- 프로필 저장. 참여 코드는 최초 저장 때만 확인한다.
create function save_profile(p_join_code text, p_name text, p_student_no text, p_age int,
                             p_class_no int, p_mbti text, p_taste_ids int[]) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'NOT_SIGNED_IN'; end if;
  if not exists (select 1 from public.profiles where id = v_uid)
     and not exists (select 1 from public.camp_settings where join_code = p_join_code) then
    raise exception 'BAD_JOIN_CODE';
  end if;
  if coalesce(cardinality(p_taste_ids), 0) = 0 then raise exception 'NO_TASTE'; end if;

  insert into public.profiles (id, name, class_no, mbti)
  values (v_uid, btrim(p_name), p_class_no, p_mbti)
  on conflict (id) do update
    set name = excluded.name, class_no = excluded.class_no, mbti = excluded.mbti;
  insert into public.profile_private (user_id, student_no, age)
  values (v_uid, p_student_no, p_age)
  on conflict (user_id) do update
    set student_no = excluded.student_no, age = excluded.age;
  delete from public.profile_tastes where user_id = v_uid and taste_id <> all (p_taste_ids);
  insert into public.profile_tastes (user_id, taste_id)
  select distinct v_uid, t from unnest(p_taste_ids) t on conflict do nothing;
end $$;

-- 매칭. 방에 들어가면 방 id, 대기 상태면 null 을 돌려준다.
create function join_taste(p_taste_id int) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_room uuid;
begin
  -- 같은 취향의 요청을 한 줄로 세워 정원 초과와 중복 방을 막는다.
  perform pg_advisory_xact_lock(p_taste_id);

  select r.id into v_room from public.rooms r join public.room_members m on m.room_id = r.id
  where r.taste_id = p_taste_id and m.user_id = v_uid;
  if found then return v_room; end if;

  update public.profile_tastes set requested_at = coalesce(requested_at, clock_timestamp())
  where user_id = v_uid and taste_id = p_taste_id;
  if not found then raise exception 'TASTE_NOT_IN_PROFILE'; end if;

  -- 1) 자리가 남은 방이 있으면 들어간다 (최대 6명)
  select r.id into v_room from public.rooms r
  where r.taste_id = p_taste_id
    and (select count(*) from public.room_members m where m.room_id = r.id) < 6
  order by r.created_at limit 1;
  if found then
    insert into public.room_members (room_id, user_id) values (v_room, v_uid);
    insert into public.messages (room_id, user_id, body)
    select v_room, null, name || '님이 들어왔어요.' from public.profiles where id = v_uid;
    update public.profile_tastes set requested_at = null
    where user_id = v_uid and taste_id = p_taste_id;
    return v_room;
  end if;

  -- 2) 대기자가 3명이 안 되면 방을 만들지 않는다
  if (select count(*) from public.profile_tastes
      where taste_id = p_taste_id and requested_at is not null) < 3 then
    return null;
  end if;

  -- 3) 대기자로 새 방을 만든다
  insert into public.rooms (taste_id) values (p_taste_id) returning id into v_room;
  insert into public.messages (room_id, user_id, body)
  select v_room, null, '공통 취향: ' || name || '! 서로 인사하고 약속을 잡아보세요.'
  from public.tastes where id = p_taste_id;
  with picked as (
    update public.profile_tastes set requested_at = null
    where taste_id = p_taste_id and requested_at is not null returning user_id
  )
  insert into public.room_members (room_id, user_id) select v_room, user_id from picked;
  return v_room;
end $$;

create function cancel_taste(p_taste_id int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(p_taste_id);
  update public.profile_tastes set requested_at = null
  where user_id = auth.uid() and taste_id = p_taste_id;
end $$;

-- 홈 화면용: 내 취향별 상태와 대기 인원
create function my_taste_status()
returns table (taste_id int, name text, category text, state text, waiting_count int, room_id uuid)
language sql stable security definer set search_path = '' as $$
  select t.id, t.name, t.category,
         case when r.id is not null then 'matched'
              when pt.requested_at is not null then 'waiting' else 'idle' end,
         (select count(*)::int from public.profile_tastes w
          where w.taste_id = t.id and w.requested_at is not null),
         r.id
  from public.profile_tastes pt
  join public.tastes t on t.id = pt.taste_id
  left join (public.rooms r join public.room_members m
             on m.room_id = r.id and m.user_id = auth.uid()) on r.taste_id = t.id
  where pt.user_id = auth.uid()
  order by t.category, t.id;
$$;

-- 테이블 권한: 전부 막고 필요한 것만 연다
alter table camp_settings   enable row level security;
alter table profiles        enable row level security;
alter table profile_private enable row level security;
alter table tastes          enable row level security;
alter table profile_tastes  enable row level security;
alter table rooms           enable row level security;
alter table room_members    enable row level security;
alter table messages        enable row level security;

revoke all on camp_settings, profiles, profile_private, tastes, profile_tastes,
              rooms, room_members, messages from anon, authenticated;
grant select on profiles, profile_private, tastes, profile_tastes,
                rooms, room_members, messages to authenticated;
grant insert (room_id, body) on messages to authenticated;

create policy "self or roommate" on profiles for select to authenticated
  using (id = auth.uid() or shares_room(id));
create policy "self" on profile_private for select to authenticated using (user_id = auth.uid());
create policy "all"  on tastes          for select to authenticated using (true);
create policy "self" on profile_tastes  for select to authenticated using (user_id = auth.uid());
create policy "member" on rooms         for select to authenticated using (is_room_member(id));
create policy "member" on room_members  for select to authenticated using (is_room_member(room_id));
create policy "member read"  on messages for select to authenticated using (is_room_member(room_id));
create policy "member write" on messages for insert to authenticated
  with check (user_id = auth.uid() and is_room_member(room_id));

revoke execute on function is_room_member(uuid), shares_room(uuid),
  save_profile(text, text, text, int, int, text, int[]), join_taste(int),
  cancel_taste(int), my_taste_status() from public, anon;
grant execute on function is_room_member(uuid), shares_room(uuid),
  save_profile(text, text, text, int, int, text, int[]), join_taste(int),
  cancel_taste(int), my_taste_status() to authenticated;

alter publication supabase_realtime add table messages, room_members;
```

- [ ] **Step 5:** `seed.sql`을 만든다. 60명이 고르게 겹치도록 목록은 16개로 제한하고 자유 입력은 받지 않는다.

```sql
insert into tastes (category, name) values
  ('hobby', '운동'), ('hobby', '게임'), ('hobby', '음악'), ('hobby', '영화·드라마'),
  ('hobby', '보드게임'), ('hobby', '사진'), ('hobby', '독서'), ('hobby', '산책·여행'),
  ('food', '한식'), ('food', '중식'), ('food', '일식'), ('food', '양식'),
  ('food', '고기'), ('food', '매운 음식'), ('food', '카페·디저트'), ('food', '야식');
```

- [ ] **Step 6:** 테스트가 모두 통과하는지 확인한다. PGlite는 연결이 하나라서 동시 신청은 Task 6에서 따로 확인한다.
- [ ] **Step 7:** Supabase SQL Editor에서 두 파일을 차례로 실행한다. 참여 코드는 SQL Editor에서만 `insert into camp_settings (join_code) values ('<8자 이상>')`로 넣고 파일에는 남기지 않는다.
- [ ] **Step 8:** 커밋한다. `feat: add matching schema and policies`

---

### Task 3: 로그인과 프로필 (팀원 1, Day 3)

**Files:**
- Create: `src/lib/api.ts`, `src/lib/errors.ts`, `src/lib/login-id.ts`, `src/components/AuthGate.tsx`, `src/components/ProfileForm.tsx`, `src/app/login/page.tsx`, `src/app/profile/page.tsx`
- Modify: `src/app/layout.tsx`
- Test: `tests/errors.test.ts`, `tests/login-id.test.ts`

**Interfaces:**
- Consumes: Task 1의 타입, Task 2의 `save_profile`과 `get_my_profile`
- Produces:

```ts
// api.ts (실패하면 Error를 던진다)
getTastes(): Promise<Taste[]>
signUp(loginId: string, password: string, joinCode: string): Promise<void>  // 참여 코드부터 확인
signIn(loginId: string, password: string): Promise<void>
signOut(): Promise<void>
getMyProfile(): Promise<ProfileInput | null>
saveProfile(input: ProfileInput, joinCode: string | null): Promise<void>
// errors.ts
toKoreanError(message: string): string
// login-id.ts (형식이 틀리면 Error를 던진다)
toLoginEmail(loginId: string): string  // 'hansung' → 'hansung@taste-matching.invalid'
```

- [ ] **Step 1:** `toKoreanError` 테스트를 작성하고 실패를 확인한다.

```ts
expect(toKoreanError('BAD_JOIN_CODE')).toBe('참여 코드가 맞지 않아요.')
expect(toKoreanError('NO_TASTE')).toBe('취향을 1개 이상 골라주세요.')
expect(toKoreanError('Invalid login credentials')).toBe('아이디 또는 비밀번호가 맞지 않아요.')
expect(toKoreanError('User already registered')).toBe('이미 사용 중인 아이디예요.')
expect(toKoreanError('anything else')).toBe('문제가 생겼어요. 잠시 후 다시 시도해주세요.')
```

- [ ] **Step 2:** `errors.ts`를 구현하고 통과를 확인한다.
- [ ] **Step 3:** `toLoginEmail`을 테스트부터 작성해 구현하고, `api.ts`의 함수를 구현한다. 가입 때 확인한 참여 코드는 최초 `saveProfile`에도 보내야 하므로 프로필 저장 전까지 `sessionStorage`에 보관하고 저장 후 지운다. 값이 없으면 프로필 화면에서 다시 받는다.
- [ ] **Step 4:** `AuthGate`를 구현한다. 로그인하지 않았으면 `/login`으로, 프로필이 없으면 `/profile`로 보낸다. 확인하는 동안 화면 내용을 보여주지 않는다.
- [ ] **Step 5:** 로그인과 프로필 화면을 만든다. MBTI는 16개와 "모름"(`null`) 중에서 고른다. 분반은 1~3(`0006`에서 변경), 나이는 15~100만 받는다. 저장 중에는 버튼을 비활성화한다.
- [ ] **Step 6:** 직접 확인한다. 가입 화면에서 틀린 코드 → 오류 문구, 계정이 만들어지지 않음 → 맞는 코드 → 프로필 작성 → 홈 → 브라우저를 껐다 켜도 자동 로그인 → 로그아웃 후 다시 로그인.
- [ ] **Step 7:** 커밋한다. `feat: add sign-in and profile`

---

### Task 4: 홈과 매칭 신청 (팀원 1, Day 4)

**Files:**
- Create: `src/components/TasteCard.tsx`
- Modify: `src/app/page.tsx`, `src/lib/api.ts`

**Interfaces:**
- Consumes: `my_taste_status`, `join_taste`, `cancel_taste`
- Produces:

```ts
getTasteStatus(): Promise<TasteStatus[]>
joinTaste(tasteId: number): Promise<string | null>
cancelTaste(tasteId: number): Promise<void>
onMatched(userId: string, callback: () => void): () => void  // 반환값은 구독 해제
```

- [ ] **Step 1:** API 함수를 구현한다. `onMatched`는 `room_members`의 INSERT를 `user_id=eq.<내 id>`로 구독한다.
- [ ] **Step 2:** `TasteCard`를 만든다.

| 상태 | 표시 | 버튼 |
|---|---|---|
| `idle` | `대기 1/3명` | 매칭 신청 |
| `waiting` | `대기 2/3명 · 3명이 모이면 방이 열려요` | 취소 |
| `matched` | `매칭 완료` | 채팅방 가기 |

- [ ] **Step 3:** 홈을 연결한다. `joinTaste`가 방 id를 돌려주면 `/rooms/<id>`로 이동한다. `onMatched`가 호출되거나 화면이 다시 보이면(`visibilitychange`) 상태를 새로 불러온다.
- [ ] **Step 4:** 브라우저 프로필 3개로 확인한다. 세 번째 사람이 신청하면 앞의 두 사람 화면도 새로고침 없이 `매칭 완료`로 바뀐다.
- [ ] **Step 5:** 커밋한다. `feat: add taste matching home`

---

### Task 5: 그룹 채팅 (팀원 2, Day 2~4)

Day 2에는 가짜 데이터로 화면을 만들고, Task 2가 합쳐지면 실제 DB에 연결한다.

**Files:**
- Create: `src/lib/messages.ts`, `src/components/MessageList.tsx`, `src/components/MessageInput.tsx`, `src/app/rooms/[id]/page.tsx`
- Modify: `src/lib/api.ts`
- Test: `tests/messages.test.ts`

**Interfaces:**
- Produces:

```ts
mergeMessages(current: Message[], incoming: Message[]): Message[]  // id 중복 제거, id 오름차순
getRoom(roomId: string): Promise<Room | null>                      // 그룹원이 아니면 null
getMessages(roomId: string, afterId?: number): Promise<Message[]>
sendMessage(roomId: string, body: string): Promise<void>
onMessage(roomId: string, onInsert: (m: Message) => void, onReady: () => void): () => void
```

- [ ] **Step 1:** `mergeMessages` 테스트를 작성하고 실패를 확인한다.

```ts
expect(mergeMessages([m(1), m(3)], [m(2), m(3)]).map((x) => x.id)).toEqual([1, 2, 3])
expect(mergeMessages([], [m(2), m(1)]).map((x) => x.id)).toEqual([1, 2])
```

- [ ] **Step 2:** 구현하고 통과를 확인한다.
- [ ] **Step 3:** API 함수를 구현한다. `getMessages`는 `afterId`가 없으면 최근 200개를 가져온다. `onReady`는 구독 상태가 `SUBSCRIBED`가 될 때마다 호출한다.
- [ ] **Step 4:** 채팅 화면을 만든다. 시스템 메시지(`user_id`가 `null`)는 가운데에 표시한다. 상단에는 공통 취향과 그룹원의 이름·분반·MBTI를 보여준다. 새 그룹원의 메시지가 오면 `getRoom`을 다시 불러온다.
- [ ] **Step 5:** `onReady`와 `visibilitychange` 때 마지막 id 이후의 메시지를 불러와 `mergeMessages`로 합친다.
- [ ] **Step 6:** 입력창에서 `event.nativeEvent.isComposing`이 `true`면 Enter 전송을 막는다. 최대 500자이며, 전송에 실패하면 입력한 내용을 유지한다.
- [ ] **Step 7:** `getRoom`이 `null`이면 "들어갈 수 없는 방이에요."와 홈 버튼을 보여준다.
- [ ] **Step 8:** 두 브라우저로 확인한다. 실시간 수신, 네트워크를 30초 끊었다 연결했을 때 메시지 복구, 한글 입력 후 Enter, 비그룹원의 주소 직접 접속.
- [ ] **Step 9:** 커밋한다. `feat: add group chat`

---

### Task 6: 통합 테스트와 배포 (공통, Day 5~7)

**Files:**
- Create: `scripts/concurrency-check.mjs`
- Modify: `README.md`, `CLAUDE.md`

- [ ] **Step 1:** 테스트용 Supabase 프로젝트를 따로 만들어 같은 SQL을 적용한다.
- [ ] **Step 2:** `concurrency-check.mjs`를 작성한다. 가상 계정 14개로 로그인해 같은 취향을 `Promise.all`로 동시에 신청한다. 접속 정보는 환경 변수로 받는다. SQL Editor에서 방 인원이 정확히 6, 6명이고 대기가 2명인지 확인한다.
- [ ] **Step 3:** 배포 주소에서 휴대폰 3대 이상으로 가입부터 채팅까지 진행한다.
- [ ] **Step 4:** `npm test`, `npm run lint`, `npm run build`가 모두 성공하는지 확인한다.
- [ ] **Step 5:** 운영 DB의 테스트 계정을 지우고, README의 배포 주소와 회고를 채운다.

---

### Task 7: 장소 추천 (선택, 팀원 2, Day 6)

Task 6의 Step 3까지 끝났을 때만 시작한다.

**Files:**
- Create: `supabase/migrations/0002_places.sql`, `src/components/PlaceList.tsx`
- Modify: `src/lib/api.ts`, `src/app/rooms/[id]/page.tsx`, `README.md`(DB 스키마)
- Test: `tests/db.test.ts`

**Interfaces:**
- Produces: `getPlaces(tasteId: number): Promise<{ id: number; name: string; note: string; map_url: string }[]>`
- `Room` 타입에 `tasteId: number`를 추가한다.

- [ ] **Step 1:** 로그인한 사용자는 `places`를 조회할 수 있고 추가할 수 없다는 테스트를 작성한다.
- [ ] **Step 2:** `places(id, taste_id, name, note, map_url)` 테이블과 조회 전용 RLS를 만든다.
- [ ] **Step 3:** 팀이 직접 확인한 장소를 취향당 2~3곳 등록한다. 외부 지도 API는 쓰지 않고 지도 링크만 연결한다.
- [ ] **Step 4:** 채팅방 상단에 접고 펼 수 있는 목록으로 보여준다. 등록된 장소가 없으면 표시하지 않는다.
- [ ] **Step 5:** 테스트를 통과시키고 커밋한다. `feat: add place recommendations`

---

### Task 8: 새 매칭 방식 적용 (Day 5)

기준은 README의 F2~F5, F7과 `docs/matching-score.md`다. 0001~0004는 수정하지 않는다.

- [x] **Step 1:** DB 테스트를 먼저 쓴다. 점수 예시(65.75점, 59.75점), 성별 조건, 55점 경계, 7명 대기 후 1명 추가, 동시 신청, 직전 그룹 제외, 2명째 모임 확인에 해제, 해제된 방 쓰기 금지, 같은 방 사람에게 나이는 보이고 성별과 선호는 보이지 않는 것을 확인한다.
- [ ] **Step 2:** `supabase/migrations/0005_score_matching.sql`을 만든다. 컬럼, 취향 분류, 함수, 권한을 바꾸고 이전 매칭 함수를 지운다. 적용하기 전에 Supabase에 이미 저장된 프로필과 방이 있는지 확인하고 처리 방법을 정한다.
- [x] **Step 3:** `seed.sql`을 새 취향 목록으로 바꾼다.
- [x] **Step 4:** `types.ts`, `api.ts`, `errors.ts`와 `api.test.ts`를 새 함수에 맞춘다. 이전 배점으로 만든 `match-score.ts`와 테스트는 지운다.
- [x] **Step 5:** `ProfileForm.tsx`에 성별, 성별 선호, 선호 MBTI, 취향 5개 선택을 넣는다. "나이는 다른 사람에게 보이지 않아요." 문구를 새 공개 범위 안내로 바꾼다.
- [x] **Step 6:** 홈의 취향 카드를 매칭 상태 하나로 바꾸고 매칭 성공 안내 창을 만든다.
- [x] **Step 7:** `ChatRoom.tsx`에 공통 취향, 그룹원 나이, "만났어요" 버튼, 해제된 방의 읽기 전용 상태를 넣는다.
- [ ] **Step 8:** 테스트, 린트, 빌드를 실행하고 계정 8개로 7명 대기 → 1명 추가 시연을 확인한다.
