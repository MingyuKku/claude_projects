import { serverApiV3 } from "@/shared/api";

import { transformProposalPayment } from "../lib/transform-proposal-payment";
import { proposalPaymentSchema } from "../model/proposal-payment-schema";

const PAYMENT_PATH = "/matching/influencer/proposal/payment";

/** 결제 금액 안내(조회 전용, 머니를 차감하지 않음). 결제 대기가 아닌 대상이 섞이면 서버가 거절함. */
export async function fetchProposalPaymentPreview(proposalIdxList: number[]) {
  return transformProposalPayment(
    proposalPaymentSchema.parse(
      await serverApiV3.post(`${PAYMENT_PATH}/preview`, { proposalIdxList }),
    ),
  );
}

/** 빅버드머니 결제. 전부 결제 대기여야 하고 하나라도 아니거나 잔액이 모자라면 409(부분 결제 없음). */
export async function payProposals(proposalIdxList: number[]) {
  await serverApiV3.post(PAYMENT_PATH, { proposalIdxList });
}
