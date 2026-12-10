import { getProgressMenuSteps, getStepMark } from "./steps";

import type { CampaignDetail, CampaignLnbMarks } from "@/entities/campaign";

// 단계 구성에는 유형만 쓰이므로 그 값만 가진 상세를 넘김.
function detailOf(
  campaignType: "PRODUCT_DELIVERY" | "STORE_VISIT" | "PRESS",
  productType: "BRAND" | "GROUP_BUY" = "BRAND",
) {
  return { productType, draft: { info: { campaignType } } } as CampaignDetail;
}

function withMarks(lnbMarks: CampaignLnbMarks) {
  return { lnbMarks } as CampaignDetail;
}

const ALL_ON: CampaignLnbMarks = {
  warnings: {
    search: true,
    matching: true,
    manuscript: true,
    fulfillment: true,
  },
  hasNewPosting: true,
};

describe("getStepMark", () => {
  it("탐색·매칭·원고 컨펌·배송·방문은 서버의 빨간 느낌표를 따른다", () => {
    const detail = withMarks(ALL_ON);

    expect(
      (["search", "matching", "manuscript", "delivery", "visit"] as const).map(
        (step) => getStepMark(detail, step),
      ),
    ).toEqual(["warning", "warning", "warning", "warning", "warning"]);
  });

  it("꺼진 단계에는 표시가 없고, 배송·방문은 같은 값 하나를 따른다", () => {
    const detail = withMarks({
      warnings: {
        search: false,
        matching: true,
        manuscript: false,
        fulfillment: false,
      },
      hasNewPosting: false,
    });

    expect(getStepMark(detail, "search")).toBeNull();
    expect(getStepMark(detail, "matching")).toBe("warning");
    expect(getStepMark(detail, "manuscript")).toBeNull();
    expect(getStepMark(detail, "delivery")).toBeNull();
    expect(getStepMark(detail, "visit")).toBeNull();
    expect(getStepMark(detail, "posting")).toBeNull();
  });

  it("포스팅 확인은 새 포스팅이 있을 때만 파란 느낌표다", () => {
    expect(getStepMark(withMarks(ALL_ON), "posting")).toBe("notice");
  });

  it("서버 값이 없는 포스팅 가이드와, 느낌표 값이 없는 상세에는 표시가 없다", () => {
    expect(getStepMark(withMarks(ALL_ON), "guide")).toBeNull();
    expect(getStepMark({} as CampaignDetail, "search")).toBeNull();
    expect(getStepMark({} as CampaignDetail, "posting")).toBeNull();
  });
});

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
