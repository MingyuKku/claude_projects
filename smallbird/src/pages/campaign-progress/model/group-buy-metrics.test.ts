import { getGroupBuyMetricSet } from "./group-buy-metrics";

import type { CampaignDetail, CampaignPlatform } from "@/entities/campaign";

// 칸 구성에는 유형과 플랫폼만 쓰이므로 그 값만 가진 상세를 넘김.
function detailOf(
  productType: "BRAND" | "GROUP_BUY",
  platform: CampaignPlatform | null,
) {
  return { productType, draft: { creator: { platform } } } as CampaignDetail;
}

describe("getGroupBuyMetricSet", () => {
  it("브랜드형은 공구형 칸 구성을 쓰지 않는다", () => {
    expect(
      getGroupBuyMetricSet(detailOf("BRAND", "INSTAGRAM")),
    ).toBeUndefined();
  });

  it.each([
    ["INSTAGRAM", "social"],
    ["X", "social"],
    ["YOUTUBE", "video"],
    ["TIKTOK", "video"],
    ["NAVER_BLOG", "blog"],
  ] as const)("공구형 %s 캠페인은 %s 칸 구성이다", (platform, expected) => {
    expect(getGroupBuyMetricSet(detailOf("GROUP_BUY", platform))).toBe(
      expected,
    );
  });

  it("플랫폼이 없으면 인스타그램 구성이다", () => {
    expect(getGroupBuyMetricSet(detailOf("GROUP_BUY", null))).toBe("social");
  });
});
