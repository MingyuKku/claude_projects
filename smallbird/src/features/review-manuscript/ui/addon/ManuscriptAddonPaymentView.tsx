import { MoneyPaymentScreen } from "@/shared/components/money-payment";

import { savePendingAddon } from "../../lib/pending-addon";
import { ManuscriptAddonPayment } from "./ManuscriptAddonPayment";

import type { ReactNode } from "react";

interface ManuscriptAddonPaymentViewProps {
  campaignIdx: number;
  isReadOnly: boolean;
  isGroupBuy: boolean;
  mobileHeader: ReactNode;
  renderCharge: (onClose: () => void, hasBackButton: boolean) => ReactNode;
  onClose: (isPaid: boolean) => void;
}

// 원고컨펌 부가서비스 결제 화면(공통 결제 틀 + 결제 본문). 충전 직전 복귀용 표시를 남김.
export function ManuscriptAddonPaymentView({
  campaignIdx,
  isReadOnly,
  isGroupBuy,
  mobileHeader,
  renderCharge,
  onClose,
}: ManuscriptAddonPaymentViewProps) {
  return (
    <MoneyPaymentScreen
      mobileHeader={mobileHeader}
      renderCharge={renderCharge}
      // 시안(MO 14597:278136): 충전 화면 위에 결제 머리줄 없음.
      isHeaderKeptWhileCharging={false}
      onBeforeCharge={() => savePendingAddon(campaignIdx)}
      isCompact
    >
      {(openCharge) => (
        <ManuscriptAddonPayment
          campaignIdx={campaignIdx}
          isReadOnly={isReadOnly}
          isGroupBuy={isGroupBuy}
          onCharge={openCharge}
          onClose={onClose}
        />
      )}
    </MoneyPaymentScreen>
  );
}
