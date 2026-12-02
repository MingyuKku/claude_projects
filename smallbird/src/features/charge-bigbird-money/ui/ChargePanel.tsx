import { ChevronLeft, X } from "lucide-react";

import { BalanceCard, useBigbirdMoneyBalance } from "@/entities/bigbird-money";
import { SubHeader } from "@/shared/components/app-header";
import { formatNumber, useTranslation } from "@/shared/i18n";
import { pullRefreshAreaProps } from "@/shared/lib";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { ScrollArea } from "@/shared/ui/scroll-area";

import { useChargeForm } from "../model/use-charge-form";
import { ChargeAmountFields } from "./ChargeAmountFields";
import { ChargeTermsDialog } from "./ChargeTermsDialog";

interface ChargePanelProps {
  onClose: () => void;
  /** TAB·MO는 제목 앞에 뒤로 버튼도 둠. */
  hasBackButton?: boolean;
  /** 결제창을 마친 뒤 돌아올 화면(쿼리 없는 경로). 없으면 마이페이지 빅버드 머니. */
  returnPath?: string;
  /** 매칭 결제 안에서 열 때의 MO 배치(여백 20·간격 32·금액 버튼 2열). 마이페이지는 기본. */
  variant?: "default" | "payment";
}

// PC는 오른쪽 인라인 패널, TAB·MO는 본문을 대체하는 카드. 배치는 페이지가 정함.
// 결제 수단은 무통장 입금뿐이라 수단 선택이 없고, 결제창(이니시스)에서 가상계좌를 받음.
export function ChargePanel({
  onClose,
  hasBackButton = false,
  returnPath,
  variant = "default",
}: ChargePanelProps) {
  const isPayment = variant === "payment";
  const { t } = useTranslation("features/charge-bigbird-money");
  const { t: tCommon } = useTranslation();
  const { balance } = useBigbirdMoneyBalance();
  const form = useChargeForm(returnPath);

  return (
    <form
      onSubmit={form.handleSubmit}
      noValidate
      className="flex min-h-0 flex-1 flex-col bg-background"
    >
      <SubHeader
        title={
          <>
            {/* 결제 화면 충전(TAB 시안 14597:278038)은 [제목 ×]만 있고 뒤로 버튼이 없음. */}
            {hasBackButton && !isPayment && (
              <Button
                type="button"
                variant="outline-foreground"
                size="icon-sm"
                aria-label={tCommon("action.back")}
                onClick={onClose}
              >
                <ChevronLeft />
              </Button>
            )}
            {t("title")}
          </>
        }
        actions={
          <Button
            type="button"
            variant="ghost-foreground"
            size="icon"
            className="tablet:size-12 tablet:[&_svg:not([class*='size-'])]:size-6"
            aria-label={tCommon("action.close")}
            onClick={onClose}
          >
            <X />
          </Button>
        }
      />
      <ScrollArea
        {...pullRefreshAreaProps}
        className="min-h-0 flex-1 [&_[data-slot=scroll-area-viewport]>div]:block!"
      >
        <div
          className={cn(
            "flex flex-col gap-6 p-4 tablet:gap-8 tablet:px-5 tablet:pt-4 tablet:pb-3",
            isPayment && "gap-8 px-5 pt-4 pb-3",
          )}
        >
          <BalanceCard amount={balance?.amount} />

          <ChargeAmountFields form={form} isPayment={isPayment} />
        </div>
      </ScrollArea>
      <div className={cn("p-4 tablet:p-5", isPayment && "p-5")}>
        <Button type="submit" className="w-full" disabled={!form.canCharge}>
          {t("submit", { amount: formatNumber(form.amount ?? 0) })}
        </Button>
      </div>
      <ChargeTermsDialog
        isOpen={form.isTermsOpen}
        isAgreeing={form.isRequesting}
        onClose={form.closeTerms}
        onAgree={() => void form.handleAgree()}
      />
    </form>
  );
}
