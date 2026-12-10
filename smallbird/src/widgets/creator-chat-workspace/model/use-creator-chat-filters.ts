import { useSearchParams } from "react-router";

import { CAMPAIGN_PARAM, isCreatorChatStage, STAGE_PARAM } from "./constants";

import type { CreatorChatStage } from "./constants";

export interface CreatorChatFilters {
  /** 없으면 전체 진행 유형. */
  stage?: CreatorChatStage;
  /** 없으면 전체 캠페인. */
  campaignIdx?: number;
}

function toCampaignIdx(value: string | null) {
  const idx = Number(value);
  return Number.isInteger(idx) && idx > 0 ? idx : undefined;
}

/** 채팅 목록의 진행 유형·캠페인 필터. 검색어처럼 주소 쿼리가 소유함(새로고침·채팅방 이동에도 유지). 모르는 값은 전체. */
export function useCreatorChatFilters() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawStage = searchParams.get(STAGE_PARAM);
  const filters: CreatorChatFilters = {
    stage: isCreatorChatStage(rawStage) ? rawStage : undefined,
    campaignIdx: toCampaignIdx(searchParams.get(CAMPAIGN_PARAM)),
  };

  function applyFilters(next: CreatorChatFilters) {
    setSearchParams(
      (params) => {
        if (next.stage) params.set(STAGE_PARAM, next.stage);
        else params.delete(STAGE_PARAM);
        if (next.campaignIdx) {
          params.set(CAMPAIGN_PARAM, String(next.campaignIdx));
        } else {
          params.delete(CAMPAIGN_PARAM);
        }
        return params;
      },
      { replace: true },
    );
  }

  return { filters, applyFilters };
}
