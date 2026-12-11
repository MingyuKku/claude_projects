import { createEmptyDraft } from "@/entities/campaign";

import { applyDraftDefaults } from "./draft-defaults";
import {
  getInvalidFields,
  isStepComplete,
  isStepStarted,
} from "./step-completion";
import {
  getFirstIncompleteStep,
  getStepStatuses,
  resolveCurrentStep,
} from "./step-status";
import { getRegisterSteps } from "./steps";

import type { CampaignDraft, CampaignRegisterStep } from "@/entities/campaign";

const steps = getRegisterSteps("PICK", "BRAND");

function draftWithInfo(patch?: (draft: CampaignDraft) => void) {
  const draft = createEmptyDraft();
  draft.info = {
    name: "봄 체험단",
    brandIdx: 1,
    campaignType: "PRODUCT_DELIVERY",
    startDate: "2026-12-01",
  };
  patch?.(draft);
  return draft;
}

describe("단계 필수값", () => {
  it("1단계는 캠페인명·유형·브랜드·시작일이 모두 있어야 한다", () => {
    expect(isStepComplete("info", createEmptyDraft())).toBe(false);
    expect(isStepComplete("info", draftWithInfo())).toBe(true);
    expect(
      isStepComplete(
        "info",
        draftWithInfo((draft) => {
          draft.info.name = "  ";
        }),
      ),
    ).toBe(false);
  });

  it("제품발송형은 반품 회수 있음이면 회수 칸, 대여 상품이면 100만원 이상 금액과 대여 회수 칸이 필요하다", () => {
    const draft = draftWithInfo((value) => {
      value.product.productName = "앰플";
      value.product.quantityPerCreator = 1;
      value.product.productPrice = 45000;
    });
    expect(isStepComplete("product", draft)).toBe(true);

    draft.product.returnRequired = true;
    expect(isStepComplete("product", draft)).toBe(false);
    draft.product.returnAddress = {
      zonecode: "06236",
      address: "서울",
      detail: "",
    };
    draft.product.returnShippingFee = 3000;
    draft.product.returnContact = "010-1234-5678";
    expect(isStepComplete("product", draft)).toBe(true);

    draft.product.rental = true;
    draft.product.rentalReturnAddress = draft.product.returnAddress;
    draft.product.rentalReturnShippingFee = 3000;
    draft.product.rentalReturnContact = "02-123-4567";
    expect(isStepComplete("product", draft)).toBe(false);
    draft.product.productPrice = 1_000_000;
    expect(isStepComplete("product", draft)).toBe(true);
  });

  it("매장방문형 쿠폰 인증번호는 숫자 4자리이고 첫 자리 0은 안 된다", () => {
    const draft = draftWithInfo((value) => {
      value.info.campaignType = "STORE_VISIT";
      value.product.storeName = "강남점";
      value.product.storeAddress = {
        zonecode: "06236",
        address: "서울",
        detail: "",
      };
      value.product.visitBenefit = "음료 1잔";
      value.product.visitCouponCode = "0123";
    });
    expect(isStepComplete("product", draft)).toBe(false);
    draft.product.visitCouponCode = "1234";
    expect(isStepComplete("product", draft)).toBe(true);
  });

  it("기자단형 제품 정보와 부가서비스는 비어 있어도 통과한다", () => {
    const press = draftWithInfo((draft) => {
      draft.info.campaignType = "PRESS";
    });
    expect(isStepComplete("product", press)).toBe(true);
    expect(isStepComplete("addOns", press)).toBe(true);
  });

  it("소개서는 블로그·유튜브면 제목 해시태그도 필요하다", () => {
    const draft = draftWithInfo((value) => {
      value.intro = {
        mainImage: { attachmentIdx: 1, url: "a", mediaType: "IMAGE" },
        detailMedia: [{ attachmentIdx: 2, url: "b", mediaType: "IMAGE" }],
        description: "설명",
        notice: "유의사항",
        descriptionDoc: null,
        noticeDoc: null,
        titleHashtags: [],
        contentHashtags: ["협찬"],
      };
      value.creator.platform = "INSTAGRAM";
    });
    expect(isStepComplete("intro", draft)).toBe(true);
    draft.creator.platform = "NAVER_BLOG";
    expect(isStepComplete("intro", draft)).toBe(false);
  });

  it("소개서의 상품 상세 이미지/동영상은 1개 이상이어야 통과한다", () => {
    const draft = draftWithInfo((value) => {
      value.intro = {
        mainImage: { attachmentIdx: 1, url: "a", mediaType: "IMAGE" },
        detailMedia: [],
        description: "설명",
        notice: "유의사항",
        descriptionDoc: null,
        noticeDoc: null,
        titleHashtags: [],
        contentHashtags: ["협찬"],
      };
      value.creator.platform = "INSTAGRAM";
    });
    expect(isStepComplete("intro", draft)).toBe(false);
    draft.intro.detailMedia = [
      { attachmentIdx: 2, url: "b", mediaType: "VIDEO" },
    ];
    expect(isStepComplete("intro", draft)).toBe(true);
  });

  it("진행 조건 유지기간은 3·6·12개월 중 하나다", () => {
    const draft = draftWithInfo((value) => {
      value.conditions.secondaryCopyright = false;
      value.conditions.postingPeriodMonths = 5;
    });
    expect(isStepComplete("conditions", draft)).toBe(false);
    for (const months of [3, 6, 12]) {
      draft.conditions.postingPeriodMonths = months;
      expect(isStepComplete("conditions", draft)).toBe(true);
    }
  });
});

describe("사이드바 단계 상태", () => {
  it("1단계를 통과하기 전에는 2~8단계가 비활성이다", () => {
    const statuses = getStepStatuses({
      steps,
      draft: createEmptyDraft(),
      currentStep: "campaign-info",
    });

    expect(statuses.map((status) => status.state)).toEqual([
      "current",
      ...Array(7).fill("disabled"),
    ]);
  });

  it("현재 단계까지 필수값이 빠진 단계에 경고하고, 뒤 단계와 선택 단계는 표시하지 않는다", () => {
    const warnings = (currentStep: CampaignRegisterStep) =>
      Object.fromEntries(
        getStepStatuses({
          steps,
          draft: applyDraftDefaults(draftWithInfo()),
          currentStep,
        }).map((status) => [status.step, status.hasWarning]),
      );

    expect(warnings("conditions")).toMatchObject({
      "campaign-info": false,
      product: true,
      creator: true,
      conditions: false,
      intro: false,
      "add-ons": false,
      policy: false,
    });
    // 3·4단계는 기본 선택이 없어, 1단계만 입력하고 결제로 가도 경고가 붙음.
    expect(warnings("payment")).toMatchObject({
      product: true,
      creator: true,
      conditions: true,
      "add-ons": false,
      policy: true,
      payment: false,
    });
    expect(warnings("campaign-info").product).toBe(false);
  });

  it("현재 단계는 일부라도 입력했을 때만 경고하고, 채우면 풀린다", () => {
    const warning = (draft: CampaignDraft) =>
      getStepStatuses({ steps, draft, currentStep: "product" }).find(
        (status) => status.step === "product",
      )?.hasWarning;

    expect(warning(applyDraftDefaults(draftWithInfo()))).toBe(false);
    expect(
      warning(
        applyDraftDefaults(
          draftWithInfo((value) => {
            value.product.productName = "앰플";
          }),
        ),
      ),
    ).toBe(true);
  });
});

describe("입력 시작 판정", () => {
  it("비어 있는 단계는 입력을 시작하지 않은 것으로 본다", () => {
    const draft = applyDraftDefaults(createEmptyDraft());

    expect(isStepStarted("creator", draft)).toBe(false);
  });

  it("값을 하나라도 고르면 입력을 시작한 것이다", () => {
    const draft = applyDraftDefaults(createEmptyDraft());
    draft.creator.ageGroups = ["AGE_20S"];

    expect(isStepStarted("creator", draft)).toBe(true);
  });
});

describe("열 단계 정하기", () => {
  it("1단계를 통과하지 않았으면 주소와 관계없이 1단계다", () => {
    expect(
      resolveCurrentStep({
        requested: "payment",
        steps,
        draft: createEmptyDraft(),
      }),
    ).toBe("campaign-info");
  });

  it("주소에 단계가 없으면 아직 끝내지 않은 첫 필수 단계, 모두 끝났으면 결제다", () => {
    const draft = draftWithInfo();
    expect(resolveCurrentStep({ requested: null, steps, draft })).toBe(
      "product",
    );
    expect(resolveCurrentStep({ requested: "intro", steps, draft })).toBe(
      "intro",
    );

    const allDone = createEmptyDraft();
    expect(getFirstIncompleteStep([], allDone)).toBe("payment");
  });
});

describe("공구형 단계 구성", () => {
  const groupBuySteps = getRegisterSteps("PICK", "GROUP_BUY");

  it("진행 조건이 없고 공동구매 조건이 4번, 부가서비스가 6번이다", () => {
    expect(groupBuySteps.map(({ step }) => step)).toEqual([
      "campaign-info",
      "product",
      "creator",
      "group-buy",
      "intro",
      "add-ons",
      "policy",
      "payment",
    ]);
  });

  it("브랜드형은 진행 조건이 4번, 부가서비스가 6번이다", () => {
    expect(steps.map(({ step }) => step)).toEqual([
      "campaign-info",
      "product",
      "creator",
      "conditions",
      "intro",
      "add-ons",
      "policy",
      "payment",
    ]);
  });

  it("공동구매 조건은 제품명·대분류·중분류·권장소비자가·공동구매가(1원 이상)가 모두 있어야 끝난다", () => {
    const draft = createEmptyDraft();
    const complete = {
      productName: "숙박권",
      categoryIdx: 8,
      middleCategoryIdx: 36,
      recommendedPrice: 60000,
      price: 45000,
    };
    expect(isStepComplete("groupBuy", draft)).toBe(false);

    draft.groupBuy = { ...complete };
    expect(isStepComplete("groupBuy", draft)).toBe(true);

    for (const patch of [
      { productName: "  " },
      { middleCategoryIdx: null },
      { recommendedPrice: null },
      { recommendedPrice: 0 },
      { price: 0 },
    ]) {
      draft.groupBuy = { ...complete, ...patch };
      expect(isStepComplete("groupBuy", draft)).toBe(false);
    }
  });

  it("첫 미완 단계는 공구형 순서로 찾고, 진행 조건은 건너뛴다", () => {
    const draft = draftWithInfo();
    draft.product = {
      ...draft.product,
      productName: "숙박권",
      quantityPerCreator: 1,
      productPrice: 30000,
    };
    draft.creator = {
      platform: "INSTAGRAM",
      gender: "FEMALE",
      ageGroups: ["AGE_20S"],
      topics: ["Beauty"],
    };

    expect(getFirstIncompleteStep(groupBuySteps, draft)).toBe("group-buy");
  });
});

describe("오류 칸", () => {
  it("비어 있거나 올바르지 않은 필수 칸 이름을 단계 스키마로 가려낸다", () => {
    const empty = applyDraftDefaults(createEmptyDraft());

    expect([...getInvalidFields("info", empty)].sort()).toEqual([
      "brandIdx",
      "name",
      "startDate",
    ]);
    expect([...getInvalidFields("creator", empty)].sort()).toEqual([
      "ageGroups",
      "gender",
      "platform",
      "topics",
    ]);
    expect([...getInvalidFields("conditions", empty)].sort()).toEqual([
      "postingPeriodMonths",
      "secondaryCopyright",
    ]);
    expect([...getInvalidFields("policy", empty)].sort()).toEqual([
      "operation",
      "privacy",
      "reward",
      "service",
    ]);
  });

  it("값을 채운 칸은 빠진다", () => {
    const draft = draftWithInfo((value) => {
      value.creator.platform = "INSTAGRAM";
      value.creator.ageGroups = ["ALL"];
    });

    expect([...getInvalidFields("info", draft)]).toEqual([]);
    expect([...getInvalidFields("creator", draft)].sort()).toEqual([
      "gender",
      "topics",
    ]);
  });

  it("제품발송형은 회수·대여를 골랐을 때만 그 칸을 본다", () => {
    const draft = draftWithInfo();

    expect([...getInvalidFields("product", draft)].sort()).toEqual([
      "productName",
      "productPrice",
      "quantityPerCreator",
    ]);

    draft.product.returnRequired = true;
    expect(getInvalidFields("product", draft)).toContain("returnAddress");
  });

  it("매장방문형은 매장 칸, 기자단형은 칸이 없다", () => {
    const store = draftWithInfo((value) => {
      value.info.campaignType = "STORE_VISIT";
    });
    const press = draftWithInfo((value) => {
      value.info.campaignType = "PRESS";
    });

    expect([...getInvalidFields("product", store)].sort()).toEqual([
      "storeAddress",
      "storeName",
      "visitBenefit",
      "visitCouponCode",
    ]);
    expect(getInvalidFields("product", press).size).toBe(0);
  });

  it("블로그·유튜브는 제목 해시태그가 비면 그 칸도 오류다", () => {
    const draft = draftWithInfo((value) => {
      value.creator.platform = "YOUTUBE";
    });

    expect(getInvalidFields("intro", draft)).toContain("titleHashtags");

    draft.creator.platform = "INSTAGRAM";
    expect(getInvalidFields("intro", draft)).not.toContain("titleHashtags");
  });

  it("부가서비스는 선택이라 오류 칸이 없다", () => {
    expect(getInvalidFields("addOns", createEmptyDraft()).size).toBe(0);
  });
});
