import type { CampaignDetail } from "../model/detail-types";

/**
 * 캠페인 진행 단계의 동작 잠금(B-4).
 * - 후속 처리 기간(FOLLOW_UP)부터: 신규 제안·재협상·결제·부가서비스 신청을 막음(`isNewActionClosed`).
 * - 최종 종료(FINAL_ENDED): 배송·원고·포스팅 등 남은 동작도 막음(`isFinalEnded`).
 * 서버가 단계를 주지 않으면 예전처럼 종료 상태면 모두 막음.
 */
export function getProgressLocks(
  detail: Pick<CampaignDetail, "stage" | "postEndPhase">,
) {
  if (!detail.postEndPhase) {
    const isEnded = detail.stage === "ENDED";
    return { isNewActionClosed: isEnded, isFinalEnded: isEnded };
  }
  return {
    isNewActionClosed: detail.postEndPhase !== "ACTIVE",
    isFinalEnded: detail.postEndPhase === "FINAL_ENDED",
  };
}
