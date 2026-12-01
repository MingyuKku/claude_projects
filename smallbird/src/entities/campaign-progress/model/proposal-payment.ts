export interface ProposalPaymentItem {
  proposalIdx: number;
  platformIdx: number | null;
  platformId: string | null;
  nickname: string | null;
  profileImageUrl: string | null;
  categoryName: string | null;
  campaignName: string | null;
  amount: number;
}

/** 결제 금액 안내. 모든 금액은 서버 계산값(원). */
export interface ProposalPayment {
  items: ProposalPaymentItem[];
  totalAmount: number;
  totalFee: number;
  totalVat: number;
  /** 원고컨펌 부가서비스 합계. 신청 안 한 캠페인은 0. */
  totalManuscriptConfirmFee: number;
  totalRequired: number;
  balance: number;
  /** 0이면 잔액 충분. */
  shortfallAmount: number;
  /** 잔액이 모자라면 null. */
  remainingBalanceAfterPayment: number | null;
}
