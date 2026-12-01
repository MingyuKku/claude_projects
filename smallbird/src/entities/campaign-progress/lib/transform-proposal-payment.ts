import type { ProposalPayment } from "../model/proposal-payment";
import type { ProposalPaymentResponse } from "../model/proposal-payment-schema";

export function transformProposalPayment(
  response: ProposalPaymentResponse,
): ProposalPayment {
  return {
    items: response.items.map((item) => ({
      proposalIdx: item.proposalIdx,
      platformIdx: item.platformIdx,
      platformId: item.platformId,
      nickname: item.nickname,
      profileImageUrl: item.profileImageUrl,
      categoryName: item.categoryName,
      campaignName: item.campaignName,
      amount: item.amount,
    })),
    totalAmount: response.totalAmount,
    totalFee: response.totalFee,
    totalVat: response.totalVat,
    totalManuscriptConfirmFee: response.totalManuscriptConfirmFee,
    totalRequired: response.totalRequired,
    balance: response.balance,
    shortfallAmount: response.shortfallAmount,
    remainingBalanceAfterPayment: response.remainingBalanceAfterPayment,
  };
}
