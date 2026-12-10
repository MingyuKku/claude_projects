import {
  getCampaignDetailPath,
  getCampaignProgressPath,
} from "@/entities/campaign";

import type {
  CampaignDetail,
  CampaignLnbMarks,
  CampaignProgressStep,
  CampaignType,
} from "@/entities/campaign";

// 캠페인 진행 단계 구성(스펙 campaign/progress §3). 유형·부가서비스·종료 여부가 바뀌어도 이 파일만 고친다.

/** 메뉴 번호가 붙는 단계(결과 제외). 유형에 없는 단계는 빠지고 번호는 보이는 순서대로 매긴다. */
export type ProgressMenuStep = Exclude<CampaignProgressStep, "result">;

/** 유형별 배송·방문 단계. 기자단형은 없음(REQ-14-0005). */
const FULFILLMENT_STEP: Record<CampaignType, ProgressMenuStep | null> = {
  PRODUCT_DELIVERY: "delivery",
  STORE_VISIT: "visit",
  PRESS: null,
};

export function getProgressMenuSteps(
  detail: CampaignDetail,
  /** 원고컨펌 부가서비스를 신청했는지. 아니면 원고 컨펌을 숨김(REQ-14-0143). 모르면 true로 둠(진입 검사). */
  isManuscriptAddOnApplied = true,
): ProgressMenuStep[] {
  const fulfillment = detail.draft.info.campaignType
    ? FULFILLMENT_STEP[detail.draft.info.campaignType]
    : null;
  // 공구형은 원고컨펌 부가서비스가 없음.
  const hasManuscript =
    isManuscriptAddOnApplied && detail.productType !== "GROUP_BUY";
  return [
    "guide",
    "search",
    "matching",
    ...(fulfillment ? [fulfillment] : []),
    // 원고컨펌 부가서비스를 신청했을 때만(REQ-14-0143, 사용자 2026-12-03). 미신청 화면은 주소로 직접 들어옴.
    ...(hasManuscript ? (["manuscript"] as const) : []),
    "posting",
  ];
}

/** 메뉴 단계 옆 느낌표. 빨간색=처리가 필요함, 파란색=확인하지 않은 새 포스팅. */
export type ProgressStepMark = "warning" | "notice";

/** 배송·방문은 서버가 하나(`dedicated`)로 줌. 포스팅 가이드는 서버 값이 없어 표시하지 않음. */
const WARNING_KEY: Partial<
  Record<ProgressMenuStep, keyof CampaignLnbMarks["warnings"]>
> = {
  search: "search",
  matching: "matching",
  manuscript: "manuscript",
  delivery: "fulfillment",
  visit: "fulfillment",
};

export function getStepMark(
  detail: CampaignDetail,
  step: ProgressMenuStep,
): ProgressStepMark | null {
  const marks = detail.lnbMarks;
  if (!marks) return null;
  if (step === "posting") return marks.hasNewPosting ? "notice" : null;
  const key = WARNING_KEY[step];
  return key && marks.warnings[key] ? "warning" : null;
}

/** 진행 화면에서 볼 수 있는 캠페인. 승인된 PICK형 브랜드형·공구형(데모 제외). */
export function isProgressAvailable(detail: CampaignDetail) {
  return (
    detail.serviceType === "PICK" &&
    detail.productType !== null &&
    !detail.isDemo &&
    (detail.stage === "IN_PROGRESS" || detail.stage === "ENDED")
  );
}

/**
 * 주소의 단계로 열 수 없으면 보낼 곳. 진행 화면 대상이 아니면 등록 내역,
 * 모르는 단계·유형에 없는 단계는 기본정보. 종료된 캠페인도 모든 단계를 조회함(REQ-14-0010).
 */
export function getProgressRedirectPath(
  detail: CampaignDetail,
  rawStep: string | undefined,
  step: CampaignProgressStep | null,
) {
  if (!isProgressAvailable(detail))
    return getCampaignDetailPath(detail.campaignIdx);
  if (rawStep === undefined || step === "result") return null;
  const isInMenu = getProgressMenuSteps(detail).some((item) => item === step);
  return isInMenu ? null : getCampaignProgressPath(detail.campaignIdx);
}
