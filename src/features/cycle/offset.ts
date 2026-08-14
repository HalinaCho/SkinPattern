/**
 * offset — 주기 안에서의 상대 위치. docs/prd.md §16
 *
 * 주기 길이가 달라도 "생리 4일 전" 이 같은 시기를 가리키게 하는 것이 목적이다.
 * 그래서 앞 5일은 시작일부터, 뒤 7일은 다음 생리일부터 역산하고,
 * 가운데만 늘었다 줄었다 한다.
 *
 * 주기 띠의 열 정렬(design.md §6.3)도 같은 기준을 쓴다. 한쪽만 바꾸면
 * 띠에서 같은 열에 놓인 두 날이 서로 다른 offset 이 되어 비교가 어긋난다.
 *
 * offset 은 비교의 키다. 시기(phase)는 읽기 위한 맥락일 뿐 매칭에 쓰지 않는다.
 * "황체기끼리" 가 아니라 "생리 4일 전끼리" 비교한다.
 */

export const HEAD_DAYS = 5;
export const TAIL_DAYS = 7;

export type CycleOffset =
  /** 생리 N일차 — 주기 앞 5일 */
  | { kind: "day"; n: number }
  /** 생리 N일 전 — 다음 생리일 기준 역산, 뒤 7일 */
  | { kind: "before"; n: number }
  /** 생리 후 N일 — 가운데. 주기 길이에 따라 칸 수가 달라진다 */
  | { kind: "after"; n: number };

/**
 * cycle day 를 offset 으로.
 *
 * @param day        1부터 세는 cycle day
 * @param cycleLength 그 주기의 길이. 과거 주기라면 실제로 기록된 다음
 *                    시작일과의 간격을, 진행 중인 주기라면 평균 주기 길이를 쓴다.
 *
 * 앞 5일 판정을 먼저 한다. 사용자가 생리 시작을 아주 짧은 간격으로 두 번
 * 기록하면(예: 10일) 앞 5일과 뒤 7일이 겹치는데, 그때는 "생리 3일차" 가
 * "생리 8일 전" 보다 사람이 이해하기 쉽다.
 */
export function offsetOfDay(day: number, cycleLength: number): CycleOffset {
  if (day <= HEAD_DAYS) return { kind: "day", n: day };
  if (day > cycleLength - TAIL_DAYS) return { kind: "before", n: cycleLength + 1 - day };
  return { kind: "after", n: day };
}

/** 비교에 쓰는 문자열 키. 같은 키 = 주기의 같은 시기. */
export function offsetKey(offset: CycleOffset): string {
  return `${offset.kind}:${offset.n}`;
}

export function offsetLabel(offset: CycleOffset): string {
  switch (offset.kind) {
    case "day":
      return `생리 ${offset.n}일차`;
    case "before":
      return `생리 ${offset.n}일 전`;
    case "after":
      return `생리 후 ${offset.n}일`;
  }
}

/**
 * 주기 띠의 열 순서. design.md §6.3
 *
 * 앞 5칸과 뒤 7칸을 양 끝에 고정하고 가운데만 늘린다. 표시 중인 주기 가운데
 * 가장 긴 것에 맞춰 가운데 칸 수를 잡는다.
 *
 * 짧은 주기는 가운데 오른쪽 끝이 남는데, 그 칸은 "기록 없음"(회색+사선)이
 * 아니라 "해당 없음"(아무것도 안 그림)이다. 안 적은 것이 아니라 그 주기에
 * 그 날짜가 없다는 뜻이기 때문이다.
 */
export function bandColumns(maxCycleLength: number): CycleOffset[] {
  const middleCount = Math.max(0, maxCycleLength - HEAD_DAYS - TAIL_DAYS);
  const columns: CycleOffset[] = [];

  for (let n = 1; n <= HEAD_DAYS; n++) columns.push({ kind: "day", n });
  for (let i = 0; i < middleCount; i++) columns.push({ kind: "after", n: HEAD_DAYS + 1 + i });
  for (let n = TAIL_DAYS; n >= 1; n--) columns.push({ kind: "before", n });

  return columns;
}
