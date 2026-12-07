import { getProgressMenuSteps } from "./steps";

import type { CampaignDetail } from "@/entities/campaign";

// 단계 구성에는 유형만 쓰이므로 그 값만 가진 상세를 넘김.
function detailOf(
  campaignType: "PRODUCT_DELIVERY" | "STORE_VISIT" | "PRESS",
  productType: "BRAND" | "GROUP_BUY" = "BRAND",
) {
  return { productType, draft: { info: { campaignType } } } as CampaignDetail;
}

describe("getProgressMenuSteps", () => {
  it("제품발송형은 제품 배송 단계가 있다", () => {
    expect(getProgressMenuSteps(detailOf("PRODUCT_DELIVERY"))).toEqual([
      "guide",
      "search",
      "matching",
      "delivery",
      "manuscript",
      "posting",
    ]);
  });

  it("매장방문형은 매장 방문 단계가 있다", () => {
    expect(getProgressMenuSteps(detailOf("STORE_VISIT"))).toEqual([
      "guide",
      "search",
      "matching",
      "visit",
      "manuscript",
      "posting",
    ]);
  });

  it("원고컨펌 부가서비스를 신청하지 않으면 원고 컨펌 단계가 없다", () => {
    expect(getProgressMenuSteps(detailOf("PRESS"), false)).toEqual([
      "guide",
      "search",
      "matching",
      "posting",
    ]);
  });

  it("기자단형은 배송·방문 단계가 없다", () => {
    expect(getProgressMenuSteps(detailOf("PRESS"))).toEqual([
      "guide",
      "search",
      "matching",
      "manuscript",
      "posting",
    ]);
  });

  it("공구형은 원고 컨펌 단계가 없다", () => {
    expect(
      getProgressMenuSteps(detailOf("PRODUCT_DELIVERY", "GROUP_BUY")),
    ).toEqual(["guide", "search", "matching", "delivery", "posting"]);
  });
});
