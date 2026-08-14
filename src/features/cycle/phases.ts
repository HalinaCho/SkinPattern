/**
 * 시기 구분. docs/prd.md §15.1
 *
 * 입력은 사용자가 온보딩에서 직접 넣은 값이다. 서비스가 추정한 것이 아니다.
 *   S = 가장 최근에 기록된 생리 시작일
 *   L = 평균 생리주기 길이 (21~40)
 *   M = 생리 기간 (3~8)
 *
 * 다음 예상 생리일 N = S + L, 배란 추정일 = N − 14.
 * 주기를 반으로 나누지 않는다. 황체기 길이는 개인차가 작아 다음 생리일에서
 * 역산하는 편이 정확하고, §16 의 offset 기준과도 일관된다.
 */

export type Phase = "menstrual" | "follicular" | "ovulation" | "luteal";

export const PHASE_LABEL: Record<Phase, string> = {
  menstrual: "월경기",
  follicular: "난포기",
  ovulation: "배란 예상 시기",
  luteal: "황체기",
};

/** 주기 띠 머리글처럼 좁은 자리에 쓰는 짧은 라벨. */
export const PHASE_SHORT_LABEL: Record<Phase, string> = {
  menstrual: "월경",
  follicular: "난포",
  ovulation: "배란",
  luteal: "황체",
};

export const AVG_CYCLE_LENGTH_RANGE = { min: 21, max: 40, default: 28 } as const;
export const PERIOD_LENGTH_RANGE = { min: 3, max: 8, default: 5 } as const;

export interface CycleSettings {
  /** L */
  avgCycleLength: number;
  /** M */
  periodLength: number;
}

/** cycle day 는 1부터 센다. 생리 시작일이 1일차다. */
export type CycleDay = number;

export interface PhaseSpan {
  phase: Phase;
  /** 포함 */
  startDay: CycleDay;
  /** 포함 */
  endDay: CycleDay;
}

/**
 * cycle day 하나가 어느 시기인지.
 *
 * 겹칠 때 월경기가 항상 이긴다. 그다음 배란·황체 순으로 판정하고 남는 날이
 * 난포기다. 주기가 짧고 생리가 길면(M ≥ L−16) 난포기는 사라진다 — 정상이다.
 *
 * 예상일이 지났는데 새 주기가 기록되지 않은 경우(day > L)도 황체기로 둔다.
 * 시기가 없는 상태를 만들면 화면이 표시할 것이 없어진다.
 */
export function phaseOfDay(day: CycleDay, { avgCycleLength: L, periodLength: M }: CycleSettings): Phase {
  if (day <= M) return "menstrual";
  if (day >= L - 15 && day <= L - 11) return "ovulation";
  if (day >= L - 10) return "luteal";
  return "follicular";
}

/**
 * 한 주기의 시기 구간 전체. 띠의 머리글을 그릴 때 쓴다.
 *
 * 사라진 구간(길이 0)은 결과에 넣지 않는다. 억지로 밀어 넣지 않는다.
 */
export function phaseSpans(settings: CycleSettings): PhaseSpan[] {
  const { avgCycleLength: L } = settings;
  const spans: PhaseSpan[] = [];

  let current: PhaseSpan | null = null;
  for (let day = 1; day <= L; day++) {
    const phase = phaseOfDay(day, settings);
    if (current && current.phase === phase) {
      current.endDay = day;
    } else {
      if (current) spans.push(current);
      current = { phase, startDay: day, endDay: day };
    }
  }
  if (current) spans.push(current);

  return spans;
}

/** 배란 추정일의 cycle day. 구간의 한가운데다. */
export function ovulationDay({ avgCycleLength: L }: CycleSettings): CycleDay {
  return L - 13;
}
