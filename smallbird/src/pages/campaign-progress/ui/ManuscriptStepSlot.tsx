import { useState } from "react";
import { useSearchParams } from "react-router";

import { getCampaignProgressPath } from "@/entities/campaign";
import {
  ChargePanel,
  PAYMENT_RETURN_PARAM,
  PaymentRequestedDialog,
  usePaymentReturn,
} from "@/features/charge-bigbird-money";
import {
  ADDON_QUERY,
  ManuscriptStep,
  takePendingAddon,
} from "@/features/review-manuscript";

import type { ComponentProps } from "react";

type ManuscriptStepSlotProps = Omit<
  ComponentProps<typeof ManuscriptStep>,
  "renderCharge"
>;

// 원고 컨펌 단계 + 부가서비스 결제 중 빅버드 머니 충전 연결(매칭 결제와 같은 방식).
// 결제창은 쿼리를 지우고 돌아오므로, 충전 직전 남긴 표시를 복귀 때 `addon=1`로 되돌림.
export function ManuscriptStepSlot(props: ManuscriptStepSlotProps) {
  const returnPath = getCampaignProgressPath(props.campaignIdx, "manuscript");
  const [searchParams] = useSearchParams();
  const [isPendingAddon] = useState(
    () =>
      searchParams.has(PAYMENT_RETURN_PARAM) &&
      takePendingAddon(props.campaignIdx),
  );
  const { isRequested, closeAlert } = usePaymentReturn({
    onReturned: () => Promise.resolve(),
    nextSearchParams: isPendingAddon ? { [ADDON_QUERY]: "1" } : undefined,
  });

  return (
    <>
      <ManuscriptStep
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
