import type { CampaignProposal } from "../model/proposal";
import type { ProposalOffer } from "../model/proposal-detail";

/** 매칭 대화를 받기 전에는 매칭 목록 값으로 카드를 먼저 그림(대화가 늦게 밀려 내려가지 않게). */
export function toFallbackOffer(
  proposal: Pick<CampaignProposal, "status" | "amount"> | undefined,
  campaignName: string | null,
): ProposalOffer {
  return {
    campaignName: campaignName ?? "",
    campaignType: null,
    status: proposal?.status ?? null,
    round: 0,
    amount: proposal?.amount ?? 0,
    groupBuyFeeRate: null,
    uploadScheduleStart: null,
    uploadScheduleEnd: null,
    remainingRenegotiations: null,
  };
}
