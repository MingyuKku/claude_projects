import { toFallbackOffer, useProposalInfo } from "@/entities/campaign-progress";

import type { ProposalOffer } from "@/entities/campaign-progress";

/**
 * 원고 대화 속 제안 카드의 공통 값(제목·진행 내용). 크리에이터 정보 패널과 같은 조회를 씀.
 * 원고 컨펌은 매칭(결제)이 끝난 뒤에만 열려 결제 상태는 PAID로 봄. 금액은 카드마다 그 라운드 값으로 덮여 자리 값만 둠.
 */
export function useProposalCardOffer(
  proposalIdx: number | null,
  fallbackTitle: string,
): ProposalOffer {
  const { info } = useProposalInfo(proposalIdx);
  return {
    ...toFallbackOffer(
      { status: "PAID", amount: 0 },
      info?.campaign.name ?? fallbackTitle,
    ),
    campaignType: info?.campaign.type ?? null,
  };
}
