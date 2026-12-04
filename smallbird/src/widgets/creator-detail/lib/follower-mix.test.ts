import { describe, expect, it } from "vitest";

import {
  fitFollowerMixName,
  getBubbleSize,
  getFollowerMixBubbles,
  getFollowerMixName,
} from "./follower-mix";

describe("follower-mix", () => {
  it("10개를 넘으면 9개 + 기타(나머지 합)", () => {
    const items = Array.from({ length: 12 }, (_, index) => ({
      code: `C${index}`,
      ratio: 12 - index,
    }));
    const bubbles = getFollowerMixBubbles(items);
    expect(bubbles).toHaveLength(10);
    expect(bubbles.at(-1)).toEqual({ code: null, ratio: 3 + 2 + 1 });
    expect(getFollowerMixBubbles(items.slice(0, 10))).toHaveLength(10);
  });

  it("순위별 크기", () => {
    expect([0, 1, 2, 3, 4, 5, 9].map(getBubbleSize)).toEqual([
      "lg",
      "md",
      "sm",
      "xs",
      "xs",
      "xxs",
      "xxs",
    ]);
  });

  it("화면 언어 이름", () => {
    expect(getFollowerMixName("KR", "country", "ko")).toBe("대한민국");
    expect(getFollowerMixName("en", "language", "ko")).toBe("영어");
    expect(getFollowerMixName("!!", "country", "ko")).toBe("!!");
  });

  it("버블에 안 들어가는 이름은 알려진 약자만, 나머지는 그대로(말줄임)", () => {
    expect(fitFollowerMixName("대한민국", "KR", "lg")).toBe("대한민국");
    expect(fitFollowerMixName("미국", "US", "xxs")).toBe("미국");
    expect(fitFollowerMixName("United States", "US", "lg")).toBe("US");
    expect(fitFollowerMixName("Japan", "JP", "md")).toBe("Japan");
    expect(fitFollowerMixName("United Kingdom", "gb", "md")).toBe("UK");
    expect(fitFollowerMixName("아랍에미리트 연합", "ae", "md")).toBe("UAE");
    expect(fitFollowerMixName("인도네시아", "ID", "xs")).toBe("인도네시아");
  });
});
