import { CreditCard } from "lucide-react";

import { useTranslation } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";

interface MatchingSelectionBarProps {
  count: number;
  isDisabled: boolean;
  onClickPay: () => void;
}

/** 하단 "N개 선택 됨" + 선택된 크리에이터 결제하기. */
export function MatchingSelectionBar({
  count,
  isDisabled,
  onClickPay,
}: MatchingSelectionBarProps) {
  const { t } = useTranslation("features/campaign-matching");
  return (
    <div className="flex shrink-0 items-center justify-end gap-5 bg-background p-4 tablet:p-5">
      <p className="flex items-center gap-1 ds-text-sm-none-medium">
        <span className="font-semibold text-primary">{count}</span>
        {t("selection.count")}
      </p>
      <Button disabled={isDisabled} onClick={onClickPay}>
        <CreditCard aria-hidden />
        {t("action.paySelected")}
      </Button>
    </div>
  );
}
