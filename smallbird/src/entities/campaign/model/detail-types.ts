import type {
  CampaignProductType,
  CampaignServiceType,
  CampaignStage,
} from "./codes";
import type { CampaignDraft } from "./draft";

/** 종료 뒤 단계(B-4): 후속 처리 기간이면 새 제안·결제만, 최종 종료면 전부 막음. */
export const CAMPAIGN_POST_END_PHASES = [
  "ACTIVE",
  "FOLLOW_UP",
  "FINAL_ENDED",
] as const;
export type CampaignPostEndPhase = (typeof CAMPAIGN_POST_END_PHASES)[number];

/** 진행 LNB 느낌표. 서버 값 그대로이고 응답에 없거나 해당 없음이면 꺼짐. */
export interface CampaignLnbMarks {
  /** 빨간색. `fulfillment`는 제품발송형·매장방문형의 배송·방문 단계. */
  warnings: {
    search: boolean;
    matching: boolean;
    manuscript: boolean;
    fulfillment: boolean;
  };
  /** 파란색(포스팅 확인). 확인하지 않은 새 포스팅이 있음. */
  hasNewPosting: boolean;
}

/** 상세 조회(A-3)의 화면 모델. 입력값은 `draft`에, 조회 전용 값은 바깥에 둠. */
export interface CampaignDetail {
  campaignIdx: number;
  campaignCode: string;
  /** 모르는 코드면 null. */
  serviceType: CampaignServiceType | null;
  productType: CampaignProductType | null;
  /** 모르는 코드면 null이고 표시는 `rawStatus`. */
  stage: CampaignStage | null;
  rawStatus: string;
  /** 종료 단계. 모르는 값·없으면 null(그때는 `stage`로 판단). */
  postEndPhase?: CampaignPostEndPhase | null;
  isDemo: boolean;
  isDemoCompleted: boolean;
  rejectReason: string | null;
  /** 서버가 이어 붙인 브랜드명·로고. 브랜드가 없거나 결제 전 캠페인의 브랜드가 지워졌으면 null. */
  brand: { name: string; logoUrl: string | null } | null;
  /** 서버 캠페인 유형 원문. 모르는 코드라 `draft.info.campaignType`이 null일 때 표시용. */
  rawCampaignType: string | null;
  /** 서버가 정한 종료일(희망 시작일 + 상품 유형별 일수: 브랜드형 30일·공구형 60일). */
  endDate: string | null;
  draft: CampaignDraft;
  /** 결제 전이면 null. */
  payment: { paidAmount: number; paidAt: string } | null;
  /** 진행 화면 밖에서 손으로 만든 모델에는 없을 수 있음. 없으면 꺼짐으로 봄. */
  lnbMarks?: CampaignLnbMarks;
}
