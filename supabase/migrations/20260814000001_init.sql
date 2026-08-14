-- 피부 패턴 기록 서비스 — 초기 스키마
-- docs/prd.md §13 (데이터 모델), §19 (보안과 접근 제어)
--
-- 실행: Supabase 대시보드 > SQL Editor 에 이 파일 전체를 붙여넣고 Run.

-- ---------------------------------------------------------------------------
-- 공통: updated_at 자동 갱신
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
-- profile 행의 존재가 곧 "온보딩 완료"를 뜻한다. 별도 플래그를 두지 않는다.
-- PRD §12.2: 세 값 없이는 Home 에 진입하지 않는다.
create table if not exists public.profiles (
  id               uuid primary key references auth.users (id) on delete cascade,
  avg_cycle_length int  not null default 28,
  period_length    int  not null default 5,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),

  constraint profiles_avg_cycle_length_range check (avg_cycle_length between 21 and 40),
  constraint profiles_period_length_range    check (period_length    between  3 and  8)
);

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- cycle_periods
-- ---------------------------------------------------------------------------
-- end_date 는 두지 않는다. MVP 에 생리 종료일을 입력받는 화면이 없고
-- 월경기 길이는 profiles.period_length 로 계산한다. (PRD §13)
create table if not exists public.cycle_periods (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  start_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint cycle_periods_user_start_unique unique (user_id, start_date),
  constraint cycle_periods_start_not_future  check (start_date <= current_date)
);

create index if not exists cycle_periods_user_start_idx
  on public.cycle_periods (user_id, start_date desc);

create trigger cycle_periods_touch_updated_at
  before update on public.cycle_periods
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- daily_skin_logs
-- ---------------------------------------------------------------------------
create table if not exists public.daily_skin_logs (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  log_date       date not null,
  skin_status    text not null,
  breakout       boolean not null,
  breakout_areas text[] not null default '{}',
  memo           text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),

  constraint daily_skin_logs_user_date_unique unique (user_id, log_date),
  constraint daily_skin_logs_status_valid
    check (skin_status in ('good', 'normal', 'bad')),
  constraint daily_skin_logs_date_not_future
    check (log_date <= current_date),
  constraint daily_skin_logs_memo_length
    check (memo is null or char_length(memo) <= 500),

  -- 위치 값은 정해진 6개만. (PRD §13)
  constraint daily_skin_logs_areas_valid
    check (breakout_areas <@ array['forehead','brow','temple','nose','cheek','chin']::text[]),

  -- 정합성 규칙 (PRD §13):
  --   breakout = false → breakout_areas = []
  --   breakout = true  → 최소 1개
  constraint daily_skin_logs_areas_match_breakout
    check (
      (breakout = false and cardinality(breakout_areas) = 0)
      or
      (breakout = true  and cardinality(breakout_areas) >= 1)
    )
);

create index if not exists daily_skin_logs_user_date_idx
  on public.daily_skin_logs (user_id, log_date desc);

create trigger daily_skin_logs_touch_updated_at
  before update on public.daily_skin_logs
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- skin_photos
-- ---------------------------------------------------------------------------
-- MVP 에서는 하루 한 장. (PRD §13)
create table if not exists public.skin_photos (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  skin_log_id  uuid not null references public.daily_skin_logs (id) on delete cascade,
  storage_path text not null,
  created_at   timestamptz not null default now(),

  constraint skin_photos_one_per_log unique (skin_log_id)
);

create index if not exists skin_photos_user_idx on public.skin_photos (user_id);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
-- 정책이 없는 동작은 거부된다. 넷(SELECT/INSERT/UPDATE/DELETE) 중 하나라도
-- 빠뜨리면 그 동작이 조용히 실패한다. (docs/design 기준, PRD §19)

alter table public.profiles        enable row level security;
alter table public.cycle_periods   enable row level security;
alter table public.daily_skin_logs enable row level security;
alter table public.skin_photos     enable row level security;

-- profiles: 키가 id 그 자체다
create policy profiles_select on public.profiles
  for select using (id = (select auth.uid()));
create policy profiles_insert on public.profiles
  for insert with check (id = (select auth.uid()));
create policy profiles_update on public.profiles
  for update using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy profiles_delete on public.profiles
  for delete using (id = (select auth.uid()));

-- cycle_periods
create policy cycle_periods_select on public.cycle_periods
  for select using (user_id = (select auth.uid()));
create policy cycle_periods_insert on public.cycle_periods
  for insert with check (user_id = (select auth.uid()));
create policy cycle_periods_update on public.cycle_periods
  for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy cycle_periods_delete on public.cycle_periods
  for delete using (user_id = (select auth.uid()));

-- daily_skin_logs
create policy daily_skin_logs_select on public.daily_skin_logs
  for select using (user_id = (select auth.uid()));
create policy daily_skin_logs_insert on public.daily_skin_logs
  for insert with check (user_id = (select auth.uid()));
create policy daily_skin_logs_update on public.daily_skin_logs
  for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy daily_skin_logs_delete on public.daily_skin_logs
  for delete using (user_id = (select auth.uid()));

-- skin_photos
create policy skin_photos_select on public.skin_photos
  for select using (user_id = (select auth.uid()));
create policy skin_photos_insert on public.skin_photos
  for insert with check (user_id = (select auth.uid()));
create policy skin_photos_update on public.skin_photos
  for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy skin_photos_delete on public.skin_photos
  for delete using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Storage: 얼굴 사진
-- ---------------------------------------------------------------------------
-- Private bucket. 경로는 skin-photos/{user_id}/{skin_log_id}/{uuid}.jpg 이고
-- 첫 세그먼트가 본인 uid 일 때만 허용한다.
-- 테이블 RLS 만 걸고 bucket 을 열어두면 경로를 아는 사람이 남의 사진을 본다.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('skin-photos', 'skin-photos', false, 5242880, array['image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy skin_photos_storage_select on storage.objects
  for select using (
    bucket_id = 'skin-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy skin_photos_storage_insert on storage.objects
  for insert with check (
    bucket_id = 'skin-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy skin_photos_storage_update on storage.objects
  for update using (
    bucket_id = 'skin-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy skin_photos_storage_delete on storage.objects
  for delete using (
    bucket_id = 'skin-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- ---------------------------------------------------------------------------
-- 온보딩 — profile 과 첫 주기를 한 트랜잭션에서 만든다
-- ---------------------------------------------------------------------------
-- 둘을 따로 INSERT 하면 중간에 실패했을 때 "프로필은 있는데 주기가 없는"
-- 상태가 남는다. 그 상태는 어느 화면도 처리할 수 없다.
-- SECURITY INVOKER 이므로 위의 RLS 정책이 그대로 적용된다.
create or replace function public.complete_onboarding(
  p_start_date       date,
  p_avg_cycle_length int,
  p_period_length    int
)
returns public.profiles
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_profile public.profiles;
begin
  insert into public.profiles (id, avg_cycle_length, period_length)
  values ((select auth.uid()), p_avg_cycle_length, p_period_length)
  on conflict (id) do update
    set avg_cycle_length = excluded.avg_cycle_length,
        period_length    = excluded.period_length
  returning * into v_profile;

  insert into public.cycle_periods (user_id, start_date)
  values ((select auth.uid()), p_start_date)
  on conflict (user_id, start_date) do nothing;

  return v_profile;
end;
$$;
