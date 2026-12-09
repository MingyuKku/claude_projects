import {
  useCampaignProposals,
  useProposalConversation,
} from "@/entities/campaign-progress";

import type { BuyerInquiryViewModel } from "@/entities/inquiry";

/**
 * 크리에이터 문의의 제안 상태·카드 값. 문의 스레드 API에는 결제 여부·진행 내용이 없어 크리에이터 채팅처럼
 * 매칭 채팅함(문의 inquiryIdx = 매칭 threadIdx)과 매칭 대화에서 가져옴. 매칭 대화 조회가 곧 읽음 처리라서
 * `isEnabled`가 false면(다른 기기 잠금) 받지 않음.
 */
export function useCreatorProposal(
  inquiry: BuyerInquiryViewModel,
  isEnabled: boolean,
) {
  const { list } = useCampaignProposals(
    isEnabled && inquiry.source === "creator" && inquiry.campaignIdx !== null
      ? { campaignIdx: inquiry.campaignIdx, status: null, keyword: "" }
      : null,
  );
  const proposal = list?.items.find(
    (item) => item.threadIdx === inquiry.inquiryIdx,
  );
  const { conversation } = useProposalConversation(
    proposal?.proposalIdx ?? null,
  );
  return { proposal, offer: conversation?.offer ?? null };
}
