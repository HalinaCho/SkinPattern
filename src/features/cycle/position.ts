/**
 * 현재 주기 위치. docs/prd.md §15
 *
 * 화면이 "오늘이 주기의 어디인가"를 물을 때 쓰는 유일한 진입점이다.
 * 날짜 산술은 dates.ts, 시기 판정은 phases.ts, 비교 키는 offset.ts 가 맡는다.
 */

import { addDays, diffDays, type IsoDate } from "./dates";
import { offsetLabel, offsetOfDay, type CycleOffset } from "./offset";
import { PHASE_LABEL, phaseOfDay, type CycleDay, type CycleSettings, type Phase } from "./phases";

export interface CyclePosition {
  /** 1부터 세는 cycle day. 예상일을 넘어가면 L 보다 커진다. */
  day: CycleDay;
  phase: Phase;
  offset: CycleOffset;
  /** 이 주기의 시작일 */
  startDate: IsoDate;
  /** 다음 예상 생리 시작일 N = S + L */
  expectedNextStart: IsoDate;
  /**
   * 예상일이 며칠 지났는지. 아직 안 지났으면 0.
   * 0보다 크면 새 주기가 기록되지 않은 상태다.
   */
  daysOverdue: number;
}

export interface PositionInput extends CycleSettings {
  /** S — 가장 최근에 기록된 생리 시작일 */
  startDate: IsoDate;
  /** 보통 오늘 */
  onDate: IsoDate;
}

export function cyclePosition({
  startDate,
  onDate,
  avgCycleLength,
  periodLength,
}: PositionInput): CyclePosition {
  const settings: CycleSettings = { avgCycleLength, periodLength };

  // 시작일이 1일차다. 같은 날이면 diff 가 0 이므로 +1.
  const day = diffDays(onDate, startDate) + 1;
  const expectedNextStart = addDays(startDate, avgCycleLength);
  const daysOverdue = Math.max(0, diffDays(onDate, expectedNextStart));

  return {
    day,
    phase: phaseOfDay(day, settings),
    offset: offsetOfDay(day, avgCycleLength),
    startDate,
    expectedNextStart,
    daysOverdue,
  };
}

/**
 * 화면에 쓰는 한 줄. "생리 4일 전 · 황체기"
 *
 * 예상일이 지나면 `생리 N일 전`을 음수로 표시하지 않는다. (PRD §15)
 * 시기 이름은 위치를 가리키는 라벨이지 원인이 아니다. (원칙 11)
 */
export function positionLabel(position: CyclePosition): string {
  const phase = PHASE_LABEL[position.phase];

  if (position.daysOverdue > 0) {
    return `예상일보다 ${position.daysOverdue}일 지났어요 · ${phase}`;
  }
  return `${offsetLabel(position.offset)} · ${phase}`;
}
