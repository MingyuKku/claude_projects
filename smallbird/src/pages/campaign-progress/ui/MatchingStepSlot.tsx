import { useState } from "react";
import { useSearchParams } from "react-router";

import { getCampaignProgressPath } from "@/entities/campaign";
import { MatchingStep, takePendingPayment } from "@/features/campaign-matching";
import {
  ChargePanel,
  PAYMENT_RETURN_PARAM,
  PaymentRequestedDialog,
  usePaymentReturn,
} from "@/features/charge-bigbird-money";

import type { ComponentProps } from "react";

type MatchingStepSlotProps = Omit<
  ComponentProps<typeof MatchingStep>,
  "renderCharge"
>;

// 매칭 단계 + 결제 중 빅버드 머니 충전 연결. 충전은 다른 기능이라 페이지에서 붙임.
// 결제창은 쿼리를 지우고 돌아오므로, 충전 직전 남긴 결제 대상을 복귀 때 `pay` 쿼리로 되돌림.
export function MatchingStepSlot(props: MatchingStepSlotProps) {
  const returnPath = getCampaignProgressPath(props.campaignIdx, "matching");
  const [searchParams] = useSearchParams();
  // 결제창에서 돌아온 첫 렌더에만 꺼냄(다른 길로 다시 열릴 때 남겨 둔 값을 지우지 않게).
  const [pendingPay] = useState(() =>
    searchParams.has(PAYMENT_RETURN_PARAM)
      ? takePendingPayment(props.campaignIdx)
      : null,
  );
  const { isRequested, closeAlert } = usePaymentReturn({
    // 결제 화면이 다시 열리며 금액 안내(잔액 포함)를 새로 읽음.
    onReturned: () => Promise.resolve(),
    nextSearchParams: pendingPay ? { pay: pendingPay } : undefined,
  });

  return (
    <>
      <MatchingStep
        {...props}
        renderCharge={(onClose, hasBackButton) => (
          <ChargePanel
            onClose={onClose}
            hasBackButton={hasBackButton}
            returnPath={returnPath}
            variant="payment"
          />
        )}
      />
      <PaymentRequestedDialog open={isRequested} onConfirm={closeAlert} />
    </>
  );
}
