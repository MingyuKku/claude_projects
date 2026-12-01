import { CreditCard } from "lucide-react";

import { EmptyState } from "@/shared/components/empty-state";
import { useTranslation } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";

/** 원고컨펌 미신청 안내 + 부가서비스 결제하기. */
export function AddOnEmpty({
  isDisabled,
  onClickPay,
}: {
  isDisabled: boolean;
  onClickPay: () => void;
}) {
  const { t } = useTranslation("features/review-manuscript");
  return (
    <EmptyState
      type="no-list"
      title={t("addOn.title")}
      description={t("addOn.description")}
      action={
        <Button variant="outline" disabled={isDisabled} onClick={onClickPay}>
          <CreditCard />
          {t("addOn.pay")}
        </Button>
      }
    />
  );
}
