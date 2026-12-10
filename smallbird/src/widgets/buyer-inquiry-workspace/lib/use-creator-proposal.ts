import {
  toFallbackOffer,
  useCampaignProposals,
} from "@/entities/campaign-progress";
import { useInquiryCampaignDetail } from "@/entities/inquiry";

import type {
  CampaignProposal,
  ProposalOffer,
} from "@/entities/campaign-progress";
import type { BuyerInquiryViewModel } from "@/entities/inquiry";

/**
 * 크리에이터 문의의 제안 상태·카드 공통 값. 대화는 고객센터 API로만 받고 매칭 대화 API(`…/proposal/{idx}/messages`,
 * 조회가 곧 읽음 처리)는 쓰지 않음(사용자 2026-12-09). 카드 제목은 문의의 캠페인명, 진행 내용은 고객센터 캠페인 정보,
 * 결제 여부(수락 카드의 매칭 완료·결제 대기)는 매칭 채팅함 목록의 상태(문의 inquiryIdx = 매칭 threadIdx).
 * `isEnabled`가 false면(다른 기기 잠금) 받지 않음.
 */
export function useCreatorProposal(
  inquiry: BuyerInquiryViewModel,
  isEnabled: boolean,
): { proposal: CampaignProposal | undefined; offer: ProposalOffer } {
  // 크리에이터 문의이고 받을 수 있을 때만 캠페인 번호, 아니면 null(조회 안 함).
  const campaignIdx =
    isEnabled && inquiry.source === "creator" ? inquiry.campaignIdx : null;
  const { list } = useCampaignProposals(
    campaignIdx === null ? null : { campaignIdx, status: null, keyword: "" },
  );
  const { detail } = useInquiryCampaignDetail(campaignIdx);
  const proposal = list?.items.find(
    (item) => item.threadIdx === inquiry.inquiryIdx,
  );
  return {
    proposal,
    offer: {
      ...toFallbackOffer(proposal, inquiry.campaignName),
      campaignType: detail?.typeName ?? null,
    },
  };
}
