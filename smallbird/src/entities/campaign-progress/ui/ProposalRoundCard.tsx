import { cn } from "@/shared/lib/utils";

import { isResultCard, toRoundStatus } from "../lib/round-status";
import { getDisplayStatus } from "../model/proposal";
import { ProposalOfferCard } from "./ProposalOfferCard";

import type { CampaignProposal } from "../model/proposal";
import type { ProposalOffer, ProposalRound } from "../model/proposal-detail";
import type { ReactNode } from "react";

interface ProposalRoundCardProps {
  round: ProposalRound;
  /** 지금 제안 카드 값(제목·진행 내용·상태). 지난 라운드는 이 값에 라운드 값을 덮음. */
  offer: ProposalOffer;
  isLatest: boolean;
  /** 매칭 목록 줄. 지금 라운드 배지에 누구 차례인지를 반영함. */
  proposal?: CampaignProposal;
  size: "md" | "sm";
  /** 지금 라운드에만 붙는 버튼(수락·거절·다시 제안). */
  actions?: ReactNode;
  className?: string;
}

// 결과가 난 라운드. 그 밖(PROPOSED·값 없음)은 답을 기다리는 제안.
const CLOSED_ACTIONS = new Set([
  "ACCEPTED",
  "REJECTED",
  "SUPERSEDED",
  "EXPIRED",
]);

/** 대화 속 제안 카드 한 장. 크리에이터가 보낸 라운드는 왼쪽, 광고주 라운드는 오른쪽. */
export function ProposalRoundCard({
  round,
  offer,
  isLatest,
  proposal,
  size,
  actions,
  className,
}: ProposalRoundCardProps) {
  // 지금 상태로 보이는 카드: 마지막 라운드의 아직 답을 기다리는 제안 카드, 카드 종류를 모르는 라운드 카드.
  // 수락·거절 카드와 이미 결과가 난 제안·재제안 카드는 메시지 종류로 배지를 정함.
  const isCurrent =
    isLatest &&
    !isResultCard(round) &&
    (round.messageType === null || !CLOSED_ACTIONS.has(round.action));
  // 지금 라운드 금액은 지금 카드 금액과 같음. 수수료는 라운드에 없으면 지금 카드 값을 씀.
  const card = isCurrent
    ? {
        ...offer,
        amount: round.amount,
        groupBuyFeeRate: round.groupBuyFeeRate ?? offer.groupBuyFeeRate,
      }
    : {
        ...offer,
        status: toRoundStatus(round, offer),
        round: round.round,
        amount: round.amount,
        // 마지막 라운드 카드는 수수료가 라운드에 없으면 지금 카드 값을 씀.
        groupBuyFeeRate:
          round.groupBuyFeeRate ?? (isLatest ? offer.groupBuyFeeRate : null),
        uploadScheduleStart: round.uploadScheduleStart,
        uploadScheduleEnd: round.uploadScheduleEnd,
      };
  return (
    <div
      className={cn(
        "flex",
        round.isFromCreator ? "justify-start" : "justify-end",
      )}
    >
      <ProposalOfferCard
        offer={card}
        displayStatus={
          isCurrent && proposal ? getDisplayStatus(proposal) : null
        }
        size={size}
        actions={isCurrent ? actions : undefined}
        className={className}
      />
    </div>
  );
}
