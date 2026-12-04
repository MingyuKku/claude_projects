import { createEmptyDraft } from "@/entities/campaign";

import { applyDraftDefaults } from "./draft-defaults";

describe("applyDraftDefaults", () => {
  it("비어 있는 캠페인 유형만 제품발송형으로 채운다", () => {
    const draft = applyDraftDefaults(createEmptyDraft());

    expect(draft.info.campaignType).toBe("PRODUCT_DELIVERY");
  });

  it("3·4단계 선택 칸은 기본 선택 없이 비워 둔다", () => {
    const draft = applyDraftDefaults(createEmptyDraft());

    expect(draft.creator).toEqual(createEmptyDraft().creator);
    expect(draft.conditions).toEqual(createEmptyDraft().conditions);
  });

  it("서버에 저장된 값은 그대로 둔다", () => {
    const saved = createEmptyDraft();
    saved.info.campaignType = "STORE_VISIT";
    saved.creator = {
      platform: "YOUTUBE",
      gender: null,
      ageGroups: ["AGE_40S"],
      topics: [],
    };
    saved.conditions.secondaryCopyright = false;
    saved.conditions.postingPeriodMonths = 12;

    const draft = applyDraftDefaults(saved);

    expect(draft.info.campaignType).toBe("STORE_VISIT");
    expect(draft.creator).toEqual(saved.creator);
    expect(draft.conditions).toEqual(saved.conditions);
  });

  it("서버가 모르는 유형이면 유형은 채우지 않는다", () => {
    const draft = applyDraftDefaults(createEmptyDraft(), {
      hasServerCampaignType: true,
    });

    expect(draft.info.campaignType).toBeNull();
  });

  it("입력하지 않은 칸(이름·제품 정보·소개서)은 건드리지 않는다", () => {
    const draft = applyDraftDefaults(createEmptyDraft());

    expect(draft.info.name).toBe("");
    expect(draft.product).toEqual(createEmptyDraft().product);
    expect(draft.intro).toEqual(createEmptyDraft().intro);
  });
});
