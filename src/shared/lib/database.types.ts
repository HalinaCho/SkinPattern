/**
 * DB 스키마 타입. supabase/migrations 와 손으로 맞춘다.
 * 스키마를 바꾸면 이 파일도 같이 고친다.
 *
 * 나중에 Supabase CLI 를 붙이면 `supabase gen types typescript` 로 대체할 수 있다.
 * MVP 규모에서는 테이블 4개라 생성기를 도입할 이유가 없다.
 *
 * 행 타입을 interface 가 아니라 type 으로 쓴다. supabase-js 의 GenericTable 이
 * `Record<string, unknown>` 을 요구하는데, interface 는 암묵적 인덱스 시그니처가
 * 없어서 대입되지 않는다. interface 로 두면 스키마 제네릭이 통째로 never 로
 * 떨어져서 insert/update 인자가 전부 타입 오류가 난다.
 */

export type SkinStatus = "good" | "normal" | "bad";

export type BreakoutArea = "forehead" | "brow" | "temple" | "nose" | "cheek" | "chin";

export type Profile = {
  id: string;
  avg_cycle_length: number;
  period_length: number;
  created_at: string;
  updated_at: string;
};

export type CyclePeriod = {
  id: string;
  user_id: string;
  start_date: string;
  created_at: string;
  updated_at: string;
};

export type DailySkinLog = {
  id: string;
  user_id: string;
  log_date: string;
  skin_status: SkinStatus;
  breakout: boolean;
  breakout_areas: BreakoutArea[];
  memo: string | null;
  created_at: string;
  updated_at: string;
};

export type SkinPhoto = {
  id: string;
  user_id: string;
  skin_log_id: string;
  storage_path: string;
  created_at: string;
};

type Insert<T, Generated extends keyof T> = Omit<T, Generated> & Partial<Pick<T, Generated>>;
type Update<T, Immutable extends keyof T> = Partial<Omit<T, Immutable>>;

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Insert<Profile, "created_at" | "updated_at">;
        Update: Update<Profile, "id" | "created_at">;
        Relationships: [];
      };
      cycle_periods: {
        Row: CyclePeriod;
        Insert: Insert<CyclePeriod, "id" | "created_at" | "updated_at">;
        Update: Update<CyclePeriod, "id" | "user_id" | "created_at">;
        Relationships: [];
      };
      daily_skin_logs: {
        Row: DailySkinLog;
        Insert: Insert<DailySkinLog, "id" | "created_at" | "updated_at">;
        Update: Update<DailySkinLog, "id" | "user_id" | "created_at">;
        Relationships: [];
      };
      skin_photos: {
        Row: SkinPhoto;
        Insert: Insert<SkinPhoto, "id" | "created_at">;
        Update: Update<SkinPhoto, "id" | "user_id" | "created_at">;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      complete_onboarding: {
        Args: {
          p_start_date: string;
          p_avg_cycle_length: number;
          p_period_length: number;
        };
        Returns: Profile;
      };
    };
  };
};

/** 트러블 위치 키 → 화면 표시 (PRD §13) */
export const BREAKOUT_AREA_LABEL: Record<BreakoutArea, string> = {
  forehead: "이마",
  brow: "눈썹",
  temple: "관자",
  nose: "코",
  cheek: "볼",
  chin: "턱",
};

/** 선택 화면에 그리는 순서 — 3열 × 2행 (design.md §5.2) */
export const BREAKOUT_AREA_ORDER: readonly BreakoutArea[] = [
  "forehead",
  "brow",
  "temple",
  "nose",
  "cheek",
  "chin",
];

export const SKIN_STATUS_LABEL: Record<SkinStatus, string> = {
  good: "좋음",
  normal: "보통",
  bad: "나쁨",
};
