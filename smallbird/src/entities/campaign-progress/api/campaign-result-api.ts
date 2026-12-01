import { isApiError, serverApiV3 } from "@/shared/api";

import { transformCampaignResult } from "../lib/transform-campaign-result";
import { campaignResultSchema } from "../model/campaign-result-schema";

import type { CampaignResult } from "../model/campaign-result";

const CONFLICT_STATUS = 409;

/** 결과 요약. 완료 승인된 포스팅이 아직 없으면 서버가 409를 주고, 화면은 null(결과 없음)로 받음. */
export async function fetchCampaignResult(
  campaignIdx: number,
): Promise<CampaignResult | null> {
  try {
    const response = await serverApiV3.get(`/campaign/${campaignIdx}/result`);
    return transformCampaignResult(campaignResultSchema.parse(response));
  } catch (error) {
    if (isApiError(error) && error.status === CONFLICT_STATUS) return null;
    throw error;
  }
}
