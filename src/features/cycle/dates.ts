/**
 * 날짜 계산. Postgres DATE 와 같은 `YYYY-MM-DD` 문자열을 그대로 다룬다.
 *
 * 시간대 때문에 하루가 밀리는 사고를 막으려고 두 가지를 지킨다.
 *  - 산술은 전부 UTC 자정 기준으로 한다. `new Date("2026-08-13")` 는 UTC 로
 *    파싱되므로 로컬 시간대로 다시 꺼내면 음수 오프셋 지역에서 하루 밀린다.
 *  - "오늘" 만은 로컬 달력으로 읽는다. 한국 사용자에게 8/14 새벽 1시는
 *    8월 14일이지 UTC 기준 8월 13일이 아니다.
 */

/** `YYYY-MM-DD` */
export type IsoDate = string;

const MS_PER_DAY = 86_400_000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isIsoDate(value: string): value is IsoDate {
  const days = toEpochDay(value);
  if (days === null) return false;
  // Date.UTC 는 2026-02-30 을 3월 2일로 normalize 한다. 왕복시켜 걸러낸다.
  return formatEpochDay(days) === value;
}

function toEpochDay(iso: IsoDate): number | null {
  const m = ISO_DATE.exec(iso);
  if (!m) return null;
  const [, y, mo, d] = m;
  const ms = Date.UTC(Number(y), Number(mo) - 1, Number(d));
  return Number.isNaN(ms) ? null : Math.floor(ms / MS_PER_DAY);
}

function toEpochDayOrThrow(iso: IsoDate): number {
  const days = toEpochDay(iso);
  if (days === null) throw new RangeError(`날짜 형식이 아닙니다: ${iso}`);
  return days;
}

function formatEpochDay(epochDay: number): IsoDate {
  const d = new Date(epochDay * MS_PER_DAY);
  const y = String(d.getUTCFullYear()).padStart(4, "0");
  const mo = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${mo}-${day}`;
}

/** `a` 에서 `b` 를 뺀 일수. 같은 날이면 0. */
export function diffDays(a: IsoDate, b: IsoDate): number {
  return toEpochDayOrThrow(a) - toEpochDayOrThrow(b);
}

export function addDays(iso: IsoDate, days: number): IsoDate {
  return formatEpochDay(toEpochDayOrThrow(iso) + days);
}

/** 로컬 달력 기준 오늘. */
export function todayIso(now: Date = new Date()): IsoDate {
  const y = String(now.getFullYear()).padStart(4, "0");
  const mo = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${mo}-${d}`;
}

/** `8월 13일` */
export function formatMonthDay(iso: IsoDate): string {
  const m = ISO_DATE.exec(iso);
  if (!m) throw new RangeError(`날짜 형식이 아닙니다: ${iso}`);
  return `${Number(m[2])}월 ${Number(m[3])}일`;
}
