import { MoneyPaymentScreen } from "@/shared/components/money-payment";
import { useTranslation } from "@/shared/i18n";

import { MatchingPayment } from "./MatchingPayment";

import type { ReactNode } from "react";

interface MatchingPaymentViewProps {
  proposalIdxList: number[];
  isGroupBuy: boolean;
  isReadOnly: boolean;
  renderMobileHeader: (actions: ReactNode, title?: string) => ReactNode;
  /** 빅버드 머니 충전 화면(충전은 다른 기능이라 페이지가 넘김). */
  renderCharge: (onClose: () => void, hasBackButton: boolean) => ReactNode;
  /** 충전 화면을 열기 직전(결제창 복귀용으로 대상을 남김). */
  onBeforeCharge: () => void;
  onClose: (isPaid: boolean) => void;
  /** 채팅에서 시작한 결제면 완료 알림의 확인이 채팅으로 돌아감. */
  onReturnToChat?: () => void;
}

// 매칭 결제 화면(공통 결제 틀 + 매칭 결제 본문).
export function MatchingPaymentView({
  proposalIdxList,
  isGroupBuy,
  isReadOnly,
  renderMobileHeader,
  renderCharge,
  onBeforeCharge,
  onClose,
  onReturnToChat,
}: MatchingPaymentViewProps) {
  const { t } = useTranslation("features/campaign-matching");
  return (
    <MoneyPaymentScreen
      mobileHeader={renderMobileHeader(null, t("payment.title"))}
      renderCharge={renderCharge}
      onBeforeCharge={onBeforeCharge}
    >
      {(openCharge) => (
        <MatchingPayment
          proposalIdxList={proposalIdxList}
          isGroupBuy={isGroupBuy}
          isReadOnly={isReadOnly}
          onCharge={openCharge}
          onClose={onClose}
          onReturnToChat={onReturnToChat}
        />
      )}
    </MoneyPaymentScreen>
  );
}
