import { describe, expect, it } from "vitest";
import { cyclePosition, positionLabel } from "./position";

const at = (startDate: string, onDate: string, avgCycleLength = 28, periodLength = 5) =>
  cyclePosition({ startDate, onDate, avgCycleLength, periodLength });

describe("cyclePosition", () => {
  it("시작일이 1일차다", () => {
    expect(at("2026-08-01", "2026-08-01").day).toBe(1);
    expect(at("2026-08-01", "2026-08-02").day).toBe(2);
    expect(at("2026-08-01", "2026-08-10").day).toBe(10);
  });

  it("다음 예상일은 S + L 이다", () => {
    expect(at("2026-08-01", "2026-08-01").expectedNextStart).toBe("2026-08-29");
    expect(at("2026-08-01", "2026-08-01", 21).expectedNextStart).toBe("2026-08-22");
  });

  it("월을 넘어가도 일수가 맞는다", () => {
    expect(at("2026-01-25", "2026-02-03").day).toBe(10);
  });

  it("윤년 2월을 넘어가도 맞는다", () => {
    // 2028 은 윤년이라 2/29 가 있다.
    expect(at("2028-02-20", "2028-03-01").day).toBe(11);
    expect(at("2027-02-20", "2027-03-01").day).toBe(10);
  });

  it("PRD §5 의 예시 — 생리 4일 전은 황체기다", () => {
    // L=28 이면 25일차가 생리 4일 전이다.
    const p = at("2026-07-20", "2026-08-13");
    expect(p.day).toBe(25);
    expect(p.offset).toEqual({ kind: "before", n: 4 });
    expect(p.phase).toBe("luteal");
    expect(positionLabel(p)).toBe("생리 4일 전 · 황체기");
  });
});

describe("cyclePosition — 예상일이 지났을 때", () => {
  it("예상일 전에는 daysOverdue 가 0 이다", () => {
    expect(at("2026-08-01", "2026-08-28").daysOverdue).toBe(0);
  });

  it("예상일 당일에도 0 이다", () => {
    // 8/29 는 다음 주기의 1일차로 예상되는 날이지 지난 것이 아니다.
    expect(at("2026-08-01", "2026-08-29").daysOverdue).toBe(0);
  });

  it("지난 만큼 센다", () => {
    expect(at("2026-08-01", "2026-09-01").daysOverdue).toBe(3);
  });

  it("음수 일수를 화면에 내보내지 않는다", () => {
    const p = at("2026-08-01", "2026-09-01");
    const label = positionLabel(p);
    expect(label).toBe("예상일보다 3일 지났어요 · 황체기");
    expect(label).not.toMatch(/-\d/);
  });

  it("예상일을 한참 넘겨도 시기가 사라지지 않는다", () => {
    const p = at("2026-08-01", "2026-11-01");
    expect(p.phase).toBe("luteal");
    expect(positionLabel(p)).toContain("황체기");
  });
});

describe("positionLabel", () => {
  it("시기 이름을 원인으로 쓰지 않는다", () => {
    // 원칙 11. "황체기라서" 같은 인과 표현이 들어가면 안 된다.
    const labels = [
      positionLabel(at("2026-08-01", "2026-08-01")),
      positionLabel(at("2026-08-01", "2026-08-15")),
      positionLabel(at("2026-08-01", "2026-08-26")),
    ];
    for (const label of labels) {
      expect(label).not.toMatch(/라서|때문|이라서|으로 인해/);
    }
  });

  it("가임기·임신·피임 표현이 없다", () => {
    // PRD §2.2. 배란 구간에서도 이 말들이 나오면 안 된다.
    const p = at("2026-08-01", "2026-08-15");
    expect(p.phase).toBe("ovulation");
    expect(positionLabel(p)).toBe("생리 후 15일 · 배란 예상 시기");
    expect(positionLabel(p)).not.toMatch(/가임|임신|피임|배란일/);
  });
});
