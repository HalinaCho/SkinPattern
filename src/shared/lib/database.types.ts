/**
 * DB 스키마 타입. supabase/migrations 와 손으로 맞춘다.
 * 스키마를 바꾸면 이 파일도 같이 고친다.
 *
 * 나중에 Supabase CLI 를 붙이면 `supabase gen types typescript` 로 대체할 수 있다.
 * MVP 규모에서는 테이블 4개라 생성기를 도입할 이유가 없다.
 */

export type SkinStatus = "good" | "normal" | "bad";

export type BreakoutArea = "forehead" | "brow" | "temple" | "nose" | "cheek" | "chin";

export interface Profile {
  id: string;
  avg_cycle_length: number;
  period_length: number;
  created_at: string;
  updated_at: string;
}

export interface CyclePeriod {
  id: string;
  user_id: string;
  start_date: string;
  created_at: string;
  updated_at: string;
}

export interface DailySkinLog {
  id: string;
  user_id: string;
  log_date: string;
  skin_status: SkinStatus;
  breakout: boolean;
  breakout_areas: BreakoutArea[];
  memo: string | null;
  created_at: string;
  updated_at: string;
}

export interface SkinPhoto {
  id: string;
  user_id: string;
  skin_log_id: string;
  storage_path: string;
  created_at: string;
}

type Insert<T, Generated extends keyof T> = Omit<T, Generated> & Partial<Pick<T, Generated>>;
type Update<T, Immutable extends keyof T> = Partial<Omit<T, Immutable>>;

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Insert<Profile, "created_at" | "updated_at">;
        Update: Update<Profile, "id" | "created_at">;
      };
      cycle_periods: {
        Row: CyclePeriod;
        Insert: Insert<CyclePeriod, "id" | "created_at" | "updated_at">;
        Update: Update<CyclePeriod, "id" | "user_id" | "created_at">;
      };
      daily_skin_logs: {
        Row: DailySkinLog;
        Insert: Insert<DailySkinLog, "id" | "created_at" | "updated_at">;
        Update: Update<DailySkinLog, "id" | "user_id" | "created_at">;
      };
      skin_photos: {
        Row: SkinPhoto;
        Insert: Insert<SkinPhoto, "id" | "created_at">;
        Update: Update<SkinPhoto, "id" | "user_id" | "created_at">;
      };
    };
  };
}

/** 트러블 위치 키 → 화면 표시 (design.md / prd.md §13) */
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
