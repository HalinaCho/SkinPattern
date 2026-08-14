# 피부 패턴 기록 서비스

생리주기 위에 피부 기록을 쌓고, 같은 시기의 과거 기록과 나란히 놓아보는 개인 기록 서비스.

본인과 지인 3~5명이 쓰는 비공개 MVP다. 공개 배포하지 않는다.

- 제품 정의: [`docs/prd.md`](docs/prd.md)
- 디자인 시스템: [`docs/design.md`](docs/design.md)
- 디자인 시안: [`docs/design-preview.html`](docs/design-preview.html) — 브라우저로 열면 된다

## 스택

| | |
|---|---|
| 프론트 | Vite + React 18 + TypeScript |
| 스타일 | CSS Modules + 커스텀 프로퍼티 토큰 |
| 백엔드 | Supabase (Postgres + Auth + Storage) |
| 테스트 | Vitest — 주기 계산 같은 순수 함수만 |

## 처음 한 번 설정

### 1. Supabase 프로젝트 만들기

[supabase.com](https://supabase.com)에서 프로젝트를 만든다. 리전은 가까운 곳으로.

### 2. 스키마와 RLS 적용

대시보드 **SQL Editor**에 [`supabase/migrations/20260814000001_init.sql`](supabase/migrations/20260814000001_init.sql) 전체를 붙여넣고 실행한다.

테이블 4개, RLS 정책 16개, Storage 버킷과 정책, 온보딩 함수가 한 번에 만들어진다.

### 3. 셀프 가입 끄기

**Authentication → Sign In / Providers → Email**에서 *Allow new users to sign up*을 **끈다.**

이게 지인만 쓰게 만드는 방법이다. 코드로 이메일 allowlist를 만들 필요가 없다.

### 4. 사용자 초대

**Authentication → Users → Invite user**로 본인과 지인의 이메일을 넣는다.

### 5. 환경 변수

```bash
cp .env.example .env.local
```

**Project Settings → API**에서 두 값을 복사해 채운다.

- `VITE_SUPABASE_URL` — Project URL
- `VITE_SUPABASE_ANON_KEY` — anon / public key

`anon key`는 브라우저에 노출되는 게 정상이다. 데이터를 막는 건 이 키가 아니라 RLS다. **`service_role` key는 절대 넣지 않는다.**

### 6. 실행

```bash
npm install
npm run dev
```

`npm run dev`는 LAN에도 열려 있어서, 같은 Wi-Fi의 폰에서 터미널에 찍힌 Network 주소로 접속하면 실제 기기에서 확인할 수 있다.

## 명령어

```bash
npm run dev        # 개발 서버 (LAN 노출)
npm run build      # 타입체크 + 프로덕션 빌드
npm run typecheck  # 타입만 확인
npm run test       # 단위 테스트 1회
npm run test:watch # 단위 테스트 watch
```

## 배포 (Vercel)

저장소를 Vercel에 연결하면 프리셋은 자동으로 잡힌다(Vite, `npm run build`, `dist`).
손으로 해야 하는 건 둘이다.

### 1. 환경 변수

Vercel 프로젝트 **Settings → Environment Variables**에 `.env.local`과 같은 두 값을 넣는다.
Production / Preview / Development 모두 체크한다.

```
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
```

빌드 시점에 번들로 들어가므로, 값을 바꾸면 재배포해야 반영된다.

### 2. Supabase에 배포 주소 등록 — 이걸 빼면 로그인이 안 된다

매직링크는 `window.location.origin`으로 돌아온다. Supabase가 그 주소를 모르면
링크를 눌러도 로그인되지 않는다.

Supabase 대시보드 **Authentication → URL Configuration**에서:

- **Site URL** — 운영 주소 (`https://<프로젝트>.vercel.app`)
- **Redirect URLs** — 아래 둘을 추가

```
https://<프로젝트>.vercel.app/**
http://localhost:5173/**
```

Vercel의 프리뷰 배포는 매번 주소가 달라진다. 프리뷰에서도 로그인을 확인하려면
`https://<프로젝트>-*.vercel.app/**` 형태를 함께 넣는다.

### SPA 라우팅

`vercel.json`의 rewrite가 모든 경로를 `index.html`로 보낸다. 이게 없으면
`/timeline`을 주소창에 직접 치거나 새로고침할 때 404가 난다.

## 폴더 구조

```
docs/                  PRD · 디자인 시스템 · 시안
supabase/migrations/   스키마 + RLS
src/
  app/                 라우팅 · 레이아웃 · 하단 네비
  features/
    auth/              매직링크 로그인, 세션
  shared/
    lib/               supabase 클라이언트, DB 타입, env
  styles/
    tokens.css         design.md §9와 1:1
    global.css         리셋 + 공통 규칙
```

기능이 늘면 `features/` 아래에 `cycle/`, `skin-log/`, `band/`가 붙는다.

## 진행 상황

PRD [§25 개발 단계](docs/prd.md) 기준.

- [x] **Phase 1 — Foundation** · 프로젝트, Supabase 연결, Auth, 스키마 + RLS, 3탭 레이아웃
- [ ] **Phase 2 — 주기** · 온보딩, 주기 계산 순수 함수, 생리 시작 기록
- [ ] **Phase 3 — 기록** · 기록 2단계, 수정/삭제, 사진 업로드
- [ ] **Phase 4 — 열람** · 주기 띠, Home, Timeline, 동일 시기 비교
- [ ] **Phase 5 — 실사용** · Empty/Error/Partial, 모바일 UX

Home은 지금 **연결 확인용 임시 화면**이다. Phase 4에서 진짜 Home으로 교체된다.

## 지켜야 하는 규칙

코드를 고칠 때 문서보다 먼저 깨지기 쉬운 것들.

- **색은 세 가지 일만 한다.** 파랑은 피부 데이터만, 모래색은 주기 시기만, 나머지는 무채색 잉크. 버튼을 파랑으로 만들지 않는다. (`docs/design.md` §2.1)
- **기록하지 않은 날을 좋았던 날로 그리지 않는다.** 결측은 색이 아니라 사선 해칭이다. (PRD 원칙 8)
- **화면은 판정하지 않는다.** 두 기록을 비교한 문장을 만들지 않는다. (PRD 원칙 10)
- **메모는 반드시 이스케이프한다.** `dangerouslySetInnerHTML`을 쓰지 않는다. (PRD §13)
- **가임기·피임·임신 관련 표현을 쓰지 않는다.** (PRD §2.2)
- **RLS 정책은 SELECT/INSERT/UPDATE/DELETE 넷을 다 정의한다.** 하나라도 빠지면 그 동작이 조용히 실패한다.
