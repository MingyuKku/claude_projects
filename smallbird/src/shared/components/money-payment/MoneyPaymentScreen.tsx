import { useState } from "react";

import { ScrollPanel } from "@/shared/components/scroll-panel";
import { MEDIA_QUERY } from "@/shared/config";
import { useTranslation } from "@/shared/i18n";
import { useMediaQuery } from "@/shared/lib";
import { cn } from "@/shared/lib/utils";
import { Sheet, SheetContent, SheetTitle } from "@/shared/ui/sheet";

import type { ReactNode } from "react";

interface MoneyPaymentScreenProps {
  /** MO 서브 헤더(결제 제목). */
  mobileHeader: ReactNode;
  /** 빅버드 머니 충전 화면(충전은 다른 기능이라 페이지가 넘김). */
  renderCharge: (onClose: () => void, hasBackButton: boolean) => ReactNode;
  /** MO 충전 화면 위에 결제 머리줄을 남길지. 매칭 시안(13709:293693)은 남김, 원고 부가서비스 시안(14597:278136)은 없음. */
  isHeaderKeptWhileCharging?: boolean;
  /** 충전 화면을 열기 직전(결제창 복귀용으로 결제 대상을 남기는 등). */
  onBeforeCharge?: () => void;
  /** MO 본문 바깥 여백을 좁힘(결제 레이아웃의 `isCompact`와 같이 씀). */
  isCompact?: boolean;
  /** 결제 본문. `openCharge`를 결제 요약의 충전 버튼에 연결. */
  children: (openCharge: () => void) => ReactNode;
}

// 캠페인 진행 결제 화면 틀: 본문 스크롤 + 충전(PC 오른쪽 드로어 362, TAB·MO 본문을 대신하는 전체 화면).
// 매칭 결제·원고컨펌 부가서비스 결제가 같이 씀.
export function MoneyPaymentScreen({
  mobileHeader,
  renderCharge,
  isHeaderKeptWhileCharging = true,
  onBeforeCharge,
  isCompact = false,
  children,
}: MoneyPaymentScreenProps) {
  const { t } = useTranslation();
  const isDesktop = useMediaQuery(MEDIA_QUERY.desktop);
  const isTabletUp = useMediaQuery(MEDIA_QUERY.tabletUp);
  const [isCharging, setIsCharging] = useState(false);
  const openCharge = () => {
    onBeforeCharge?.();
    setIsCharging(true);
  };
  const closeCharge = () => setIsCharging(false);

  if (isCharging && !isDesktop) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        {/* MO: 충전 제목 줄(뒤로 버튼 없음) 위에 결제 머리줄은 화면마다(시안). */}
        {!isTabletUp && isHeaderKeptWhileCharging && mobileHeader}
        {renderCharge(closeCharge, isTabletUp)}
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {mobileHeader}
      <ScrollPanel
        className="flex-1"
        contentClassName={cn(
          "flex flex-col tablet:p-5",
          isCompact ? "p-4" : "px-5 pt-1 pb-5",
        )}
      >
        {children(openCharge)}
      </ScrollPanel>
      {isDesktop && (
        <Sheet
          open={isCharging}
          onOpenChange={(open) => !open && closeCharge()}
        >
          <SheetContent
            side="right"
            showCloseButton={false}
            aria-describedby={undefined}
            overlayClassName="bg-foreground/10"
            className="w-90.5 max-w-none tablet:max-w-none"
          >
            <SheetTitle className="sr-only">
              {t("moneyPayment.charge")}
            </SheetTitle>
            {renderCharge(closeCharge, false)}
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}
