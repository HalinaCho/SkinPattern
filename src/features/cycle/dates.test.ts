import { describe, expect, it } from "vitest";
import { addDays, diffDays, formatMonthDay, isIsoDate, todayIso } from "./dates";

describe("addDays / diffDays", () => {
  it("월·연 경계를 넘는다", () => {
    expect(addDays("2026-01-31", 1)).toBe("2026-02-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("윤년을 안다", () => {
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
    expect(diffDays("2028-03-01", "2028-02-01")).toBe(29);
    expect(diffDays("2027-03-01", "2027-02-01")).toBe(28);
  });

  it("서로 역연산이다", () => {
    for (const n of [0, 1, 27, 28, 40, 365, -13]) {
      expect(diffDays(addDays("2026-08-13", n), "2026-08-13")).toBe(n);
    }
  });

  it("같은 날은 0 이다", () => {
    expect(diffDays("2026-08-13", "2026-08-13")).toBe(0);
  });
});

describe("시간대", () => {
  // DATE 를 로컬 시간대로 파싱하면 음수 오프셋 지역에서 하루씩 밀린다.
  // 산술은 전부 UTC 자정 기준이라 실행 환경과 무관해야 한다.
  it("자정 근처에서도 날짜가 밀리지 않는다", () => {
    expect(addDays("2026-08-13", 1)).toBe("2026-08-14");
    expect(diffDays("2026-08-14", "2026-08-13")).toBe(1);
  });

  it("서머타임이 있는 구간을 넘어도 일수가 정확하다", () => {
    // 미국 DST 전환(3월 둘째 일요일)을 포함하는 구간.
    expect(diffDays("2026-03-15", "2026-03-01")).toBe(14);
    // 유럽 전환(10월 마지막 일요일).
    expect(diffDays("2026-11-01", "2026-10-01")).toBe(31);
  });

  it("todayIso 는 로컬 달력을 쓴다", () => {
    // 한국 사용자에게 8/14 00:30 은 8월 14일이다. UTC 로 읽으면 8월 13일이 된다.
    const localMidnightish = new Date(2026, 7, 14, 0, 30);
    expect(todayIso(localMidnightish)).toBe("2026-08-14");

    const localLateNight = new Date(2026, 7, 14, 23, 45);
    expect(todayIso(localLateNight)).toBe("2026-08-14");
  });
});

describe("isIsoDate", () => {
  it("형식이 맞고 실제로 존재하는 날짜만 통과시킨다", () => {
    expect(isIsoDate("2026-08-13")).toBe(true);
    expect(isIsoDate("2028-02-29")).toBe(true);
  });

  it("존재하지 않는 날짜를 거른다", () => {
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("2027-02-29")).toBe(false);
    expect(isIsoDate("2026-13-01")).toBe(false);
  });

  it("형식이 다른 값을 거른다", () => {
    for (const bad of ["2026-8-13", "26-08-13", "2026/08/13", "", "오늘"]) {
      expect(isIsoDate(bad), bad).toBe(false);
    }
  });
});

describe("formatMonthDay", () => {
  it("앞의 0 을 떼고 읽는다", () => {
    expect(formatMonthDay("2026-08-13")).toBe("8월 13일");
    expect(formatMonthDay("2026-12-01")).toBe("12월 1일");
  });
});
