import { supabase } from "@/shared/lib/supabase";
import type { CyclePeriod, Profile } from "@/shared/lib/database.types";
import type { IsoDate } from "./dates";

/**
 * 온보딩 완료 여부는 별도 플래그가 아니라 profile 행의 존재로 판단한다.
 * (PRD §12.2 — 세 값 없이는 Home 에 진입하지 않는다)
 */
export async function getProfile(): Promise<Profile | null> {
  const { data, error } = await supabase.from("profiles").select("*").maybeSingle();
  if (error) throw error;
  return data;
}

/** 최신 주기가 앞. 띠는 최대 3개만 그리지만 여기서 자르지 않는다. */
export async function getCycles(): Promise<CyclePeriod[]> {
  const { data, error } = await supabase
    .from("cycle_periods")
    .select("*")
    .order("start_date", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export interface OnboardingInput {
  startDate: IsoDate;
  avgCycleLength: number;
  periodLength: number;
}

/**
 * 프로필과 첫 주기를 한 트랜잭션에 만든다.
 *
 * 따로 INSERT 하면 중간에 실패했을 때 프로필만 있고 주기가 없는 상태가
 * 남는데, 그 상태는 어느 화면도 처리할 수 없다. (PRD §13)
 */
export async function completeOnboarding(input: OnboardingInput): Promise<Profile> {
  const { data, error } = await supabase
    .rpc("complete_onboarding", {
      p_start_date: input.startDate,
      p_avg_cycle_length: input.avgCycleLength,
      p_period_length: input.periodLength,
    })
    .single<Profile>();

  if (error) throw error;
  return data;
}

/** 주기 정보 수정. 주기 기준과 시기 구간이 다시 계산된다. (PRD §12.3) */
export async function updateCycleSettings(input: {
  avgCycleLength: number;
  periodLength: number;
}): Promise<Profile> {
  const { data, error } = await supabase
    .from("profiles")
    .update({
      avg_cycle_length: input.avgCycleLength,
      period_length: input.periodLength,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * 생리 시작 기록. (PRD §9)
 *
 * 이 경로가 없으면 두 번째 주기가 영영 생기지 않고 §16 동일 시기 비교가
 * 작동하지 않는다.
 */
export async function createCycle(startDate: IsoDate): Promise<CyclePeriod> {
  const userId = (await supabase.auth.getUser()).data.user?.id;
  if (!userId) throw new Error("로그인이 필요합니다.");

  const { data, error } = await supabase
    .from("cycle_periods")
    .insert({ user_id: userId, start_date: startDate })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateCycleStartDate(id: string, startDate: IsoDate): Promise<CyclePeriod> {
  const { data, error } = await supabase
    .from("cycle_periods")
    .update({ start_date: startDate })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** 주기를 지워도 그 기간의 피부 기록은 남는다. (PRD §14, §17) */
export async function deleteCycle(id: string): Promise<void> {
  const { error } = await supabase.from("cycle_periods").delete().eq("id", id);
  if (error) throw error;
}
