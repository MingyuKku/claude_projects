import type { ProposalStatus } from "../model/proposal";
import type { ProposalOffer, ProposalRound } from "../model/proposal-detail";

const RESULT_TYPES = new Set(["PROPOSAL_ACCEPTED", "PROPOSAL_REJECTED"]);

/** 수락·거절 카드 메시지 종류. */
export function isResultType(messageType: string | null) {
  return RESULT_TYPES.has(messageType ?? "");
}

/** 수락·거절 카드 메시지. */
export function isResultCard(round: ProposalRound) {
  return isResultType(round.messageType);
}

/**
 * 지난 카드의 배지 상태. 답을 기다리는 지금 카드는 화면이 서버 상태(`offer.status`)를 그대로 씀.
 * 카드 메시지면 종류로 정함: 제안·재제안 카드는 보낸 때 배지(만료만 반영), 수락·거절 카드는 결과.
 * 카드 종류를 모르면(라운드 목록) 라운드 결과로 정함.
 */
export function toRoundStatus(
  round: ProposalRound,
  offer: ProposalOffer,
): ProposalStatus {
  if (round.messageType === "PROPOSAL_REJECTED") return "REJECTED";
  if (round.messageType === "PROPOSAL_ACCEPTED")
    return offer.status === "PAID" ? "PAID" : "ACCEPTED";
  if (round.messageType !== null) {
    if (round.action === "EXPIRED") return "EXPIRED";
    return round.isFromCreator ? "NEGOTIATING" : "PROPOSED";
  }
  if (round.action === "REJECTED") return "REJECTED";
  if (round.action === "EXPIRED") return "EXPIRED";
  if (round.action === "ACCEPTED")
    return offer.status === "PAID" ? "PAID" : "ACCEPTED";
  // 대기·지난 제안: 크리에이터가 보낸 라운드는 재협상 요청, 광고주가 보낸 라운드는 캠페인 제안.
  return round.isFromCreator ? "NEGOTIATING" : "PROPOSED";
}
