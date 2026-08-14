import { describe, expect, it } from "vitest";
import { ovulationDay, phaseOfDay, phaseSpans, type CycleSettings } from "./phases";

const settings = (avgCycleLength: number, periodLength: number): CycleSettings => ({
  avgCycleLength,
  periodLength,
});

/** 1..L 을 시기별로 모아 경계를 눈으로 확인하기 쉽게 만든다. */
function daysByPhase(s: CycleSettings): Record<string, number[]> {
  const out: Record<string, number[]> = {};
  for (let day = 1; day <= s.avgCycleLength; day++) {
    const phase = phaseOfDay(day, s);
    (out[phase] ??= []).push(day);
  }
  return out;
}

describe("phaseOfDay — 표준 주기 (L=28, M=5)", () => {
  const s = settings(28, 5);

  it("PRD §15.1 의 표준 케이스와 일치한다", () => {
    const by = daysByPhase(s);
    expect(by.menstrual).toEqual([1, 2, 3, 4, 5]);
    expect(by.follicular).toEqual([6, 7, 8, 9, 10, 11, 12]);
    expect(by.ovulation).toEqual([13, 14, 15, 16, 17]);
    expect(by.luteal).toEqual([18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28]);
  });

  it("배란 구간은 5일이고 추정일이 한가운데다", () => {
    const by = daysByPhase(s);
    expect(by.ovulation).toHaveLength(5);
    expect(ovulationDay(s)).toBe(15);
    expect(by.ovulation?.[2]).toBe(ovulationDay(s));
  });
});

describe("phaseOfDay — 겹칠 때 월경기가 이긴다", () => {
  // PRD §15.1 의 예시. 이전 초안은 이 숫자가 전부 틀려 있었다.
  it("L=21, M=7 이면 배란은 8~10일차만 남고 난포기는 사라진다", () => {
    const by = daysByPhase(settings(21, 7));
    expect(by.menstrual).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(by.ovulation).toEqual([8, 9, 10]);
    expect(by.luteal).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]);
    expect(by.follicular).toBeUndefined();
  });

  it("입력 범위의 최대 겹침(L=21, M=8)에서도 배란은 최소 2일 남는다", () => {
    const by = daysByPhase(settings(21, 8));
    expect(by.ovulation).toEqual([9, 10]);
    expect(by.follicular).toBeUndefined();
  });

  it("난포기는 M >= L-16 일 때 사라진다", () => {
    expect(daysByPhase(settings(21, 5)).follicular).toBeUndefined(); // M=5 >= 21-16=5
    expect(daysByPhase(settings(21, 4)).follicular).toEqual([5]); // M=4 < 5
  });
});

describe("phaseOfDay — 긴 주기 (L=40, M=3)", () => {
  it("난포기가 길어지고 황체기 길이는 그대로다", () => {
    const by = daysByPhase(settings(40, 3));
    expect(by.menstrual).toEqual([1, 2, 3]);
    expect(by.follicular?.[0]).toBe(4);
    expect(by.follicular?.at(-1)).toBe(24);
    expect(by.ovulation).toEqual([25, 26, 27, 28, 29]);
    expect(by.luteal).toHaveLength(11); // 30..40
    expect(ovulationDay(settings(40, 3))).toBe(27);
  });
});

describe("phaseOfDay — 황체기 길이는 주기 길이와 무관하다", () => {
  it("L 이 21~40 어디든 황체기는 11일이다", () => {
    for (let L = 21; L <= 40; L++) {
      const by = daysByPhase(settings(L, 3));
      expect(by.luteal, `L=${L}`).toHaveLength(11);
    }
  });
});

describe("phaseOfDay — 예상일이 지난 경우", () => {
  it("day > L 이어도 시기가 없는 상태를 만들지 않고 황체기로 둔다", () => {
    const s = settings(28, 5);
    expect(phaseOfDay(29, s)).toBe("luteal");
    expect(phaseOfDay(35, s)).toBe("luteal");
    expect(phaseOfDay(120, s)).toBe("luteal");
  });
});

describe("phaseSpans", () => {
  it("구간이 빈틈없이 이어지고 1에서 L 까지 덮는다", () => {
    for (let L = 21; L <= 40; L++) {
      for (let M = 3; M <= 8; M++) {
        const spans = phaseSpans(settings(L, M));
        expect(spans[0]?.startDay, `L=${L} M=${M}`).toBe(1);
        expect(spans.at(-1)?.endDay, `L=${L} M=${M}`).toBe(L);
        for (let i = 1; i < spans.length; i++) {
          expect(spans[i]?.startDay, `L=${L} M=${M} i=${i}`).toBe((spans[i - 1]?.endDay ?? 0) + 1);
        }
      }
    }
  });

  it("사라진 구간은 결과에 넣지 않는다", () => {
    expect(phaseSpans(settings(21, 7)).map((s) => s.phase)).toEqual([
      "menstrual",
      "ovulation",
      "luteal",
    ]);
    expect(phaseSpans(settings(28, 5)).map((s) => s.phase)).toEqual([
      "menstrual",
      "follicular",
      "ovulation",
      "luteal",
    ]);
  });
});
