import { describe, expect, it } from "vitest";
import { bandColumns, offsetKey, offsetLabel, offsetOfDay } from "./offset";

const keyOf = (day: number, cycleLength: number) => offsetKey(offsetOfDay(day, cycleLength));

describe("offsetOfDay — 표준 28일 주기", () => {
  it("앞 5일은 생리 N일차다", () => {
    expect(offsetOfDay(1, 28)).toEqual({ kind: "day", n: 1 });
    expect(offsetOfDay(5, 28)).toEqual({ kind: "day", n: 5 });
  });

  it("뒤 7일은 다음 생리일 기준 역산이다", () => {
    expect(offsetOfDay(28, 28)).toEqual({ kind: "before", n: 1 });
    expect(offsetOfDay(22, 28)).toEqual({ kind: "before", n: 7 });
  });

  it("가운데는 생리 후 N일이다", () => {
    expect(offsetOfDay(6, 28)).toEqual({ kind: "after", n: 6 });
    expect(offsetOfDay(21, 28)).toEqual({ kind: "after", n: 21 });
  });

  it("세 구간이 빠짐없이 주기를 덮는다", () => {
    const kinds = Array.from({ length: 28 }, (_, i) => offsetOfDay(i + 1, 28).kind);
    expect(kinds.filter((k) => k === "day")).toHaveLength(5);
    expect(kinds.filter((k) => k === "after")).toHaveLength(16);
    expect(kinds.filter((k) => k === "before")).toHaveLength(7);
  });
});

describe("offsetOfDay — 주기 길이가 달라도 같은 시기를 가리킨다", () => {
  // §16 의 존재 이유. 이게 깨지면 동일 시기 비교 전체가 무의미해진다.
  it("27일과 29일 주기의 '생리 4일 전'이 같은 키다", () => {
    expect(keyOf(24, 27)).toBe("before:4");
    expect(keyOf(26, 29)).toBe("before:4");
  });

  it("어떤 주기 길이에서도 마지막 날은 항상 '생리 1일 전'이다", () => {
    for (let L = 21; L <= 40; L++) {
      expect(keyOf(L, L), `L=${L}`).toBe("before:1");
    }
  });

  it("어떤 주기 길이에서도 첫날은 항상 '생리 1일차'다", () => {
    for (let L = 21; L <= 40; L++) {
      expect(keyOf(1, L), `L=${L}`).toBe("day:1");
    }
  });

  it("단순 비율 정렬과 달리 양 끝이 어긋나지 않는다", () => {
    // 비율로 맞추면 21일 주기의 5일차(23.8%)와 40일 주기의 5일차(12.5%)가
    // 다른 열에 놓인다. 앞 5일 고정이라 같은 키가 나와야 한다.
    expect(keyOf(5, 21)).toBe(keyOf(5, 40));
    expect(keyOf(21 - 6, 21)).toBe(keyOf(40 - 6, 40));
  });
});

describe("offsetOfDay — 짧은 주기에서 앞뒤가 겹칠 때", () => {
  // 사용자가 생리 시작을 아주 짧은 간격으로 두 번 기록하면 생길 수 있다.
  it("앞 5일 판정이 먼저다", () => {
    expect(offsetOfDay(4, 10)).toEqual({ kind: "day", n: 4 });
    expect(offsetOfDay(6, 10)).toEqual({ kind: "before", n: 5 });
  });

  it("가운데가 없어도 키가 중복되지 않는다", () => {
    const keys = Array.from({ length: 10 }, (_, i) => keyOf(i + 1, 10));
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("bandColumns — 띠의 열", () => {
  it("앞 5칸·뒤 7칸이 고정되고 가운데만 늘어난다", () => {
    expect(bandColumns(28)).toHaveLength(28);
    expect(bandColumns(35)).toHaveLength(35);
    expect(bandColumns(35).filter((o) => o.kind === "day")).toHaveLength(5);
    expect(bandColumns(35).filter((o) => o.kind === "before")).toHaveLength(7);
    expect(bandColumns(35).filter((o) => o.kind === "after")).toHaveLength(23);
  });

  it("왼쪽 끝이 생리 1일차, 오른쪽 끝이 생리 1일 전이다", () => {
    const cols = bandColumns(28);
    expect(cols[0]).toEqual({ kind: "day", n: 1 });
    expect(cols.at(-1)).toEqual({ kind: "before", n: 1 });
  });

  it("같은 길이의 주기라면 열 순서가 cycle day 순서와 정확히 맞는다", () => {
    for (const L of [21, 28, 35, 40]) {
      const cols = bandColumns(L).map(offsetKey);
      const days = Array.from({ length: L }, (_, i) => keyOf(i + 1, L));
      expect(cols, `L=${L}`).toEqual(days);
    }
  });

  it("짧은 주기는 가운데 오른쪽 끝에 자리가 남는다", () => {
    const cols = bandColumns(28).map(offsetKey);
    const shortCycle = new Set(Array.from({ length: 25 }, (_, i) => keyOf(i + 1, 25)));

    const missing = cols.filter((c) => !shortCycle.has(c));
    // 25일 주기는 28열짜리 띠에서 3칸이 "해당 없음"이다.
    expect(missing).toEqual(["after:19", "after:20", "after:21"]);
  });
});

describe("offsetLabel", () => {
  it("PRD 의 표기를 그대로 쓴다", () => {
    expect(offsetLabel({ kind: "day", n: 1 })).toBe("생리 1일차");
    expect(offsetLabel({ kind: "before", n: 4 })).toBe("생리 4일 전");
    expect(offsetLabel({ kind: "after", n: 9 })).toBe("생리 후 9일");
  });
});
