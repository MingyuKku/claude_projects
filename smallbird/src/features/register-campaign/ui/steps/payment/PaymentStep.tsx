import { useState } from "react";

import { BalanceCard, useBigbirdMoneyBalance } from "@/entities/bigbird-money";
import {
  getCampaignEndDate,
  getCampaignPeriodDays,
  toCampaignTypeFilter,
  useCampaignTypeLabel,
} from "@/entities/campaign";
import { InfoRow } from "@/shared/components/info-row";
import { Inform } from "@/shared/components/inform";
import { formatNumber, formatNumericDate, useTranslation } from "@/shared/i18n";
import { fromIsoDate } from "@/shared/lib";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";

import { CAMPAIGN_TYPE_LABEL_KEYS } from "../../../model/campaign-type-labels";
import { calculateDraftPayment } from "../../../model/payment";
import { CHARGE_AREA_ID } from "../../../model/use-payment-flow";
import { useRegisterWizardStore } from "../../../model/wizard-context";
import { PolicyAgreementList } from "../policy/PolicyStep";

import type { ReactNode } from "react";

interface PaymentStepProps {
  /** 충전 입력. feature끼리 가져올 수 없어 페이지가 채움. */
  chargeSlot?: ReactNode;
}

export function PaymentStep({ chargeSlot }: PaymentStepProps) {
  const isDemo = useRegisterWizardStore((state) => state.isDemo);
  const isRevisionMode = useRegisterWizardStore(
    (state) => state.isRevisionMode,
  );

  if (isDemo) {
    return (
      <div className="grid ds-gap-5 desktop:grid-cols-2">
        <CampaignSummaryCard />
        <PaymentSummaryCard />
      </div>
    );
  }

  // 반려 뒤 수정 모드의 마지막 단계는 결제 없이 재승인을 요청함. 결제 수단은 그리지 않고 결제 요약은 이미 낸 금액으로 보임.
  if (isRevisionMode) {
    return (
      <div className="grid ds-gap-5 desktop:grid-cols-2">
        <CampaignSummaryCard />
        <PaymentSummaryCard isPaid />
        <PaymentCard title="terms">
          <div className="ds-px-6 ds-pb-6">
            <PolicyAgreementList group="payment" className="ds-gap-5" />
          </div>
        </PaymentCard>
      </div>
    );
  }

  return (
    <div className="grid ds-gap-5 desktop:grid-cols-2">
      <CampaignSummaryCard />
      <PaymentSummaryCard className="order-3 desktop:order-0" />
      <PaymentMethodCard
        chargeSlot={chargeSlot}
        className="order-2 desktop:order-0"
      />
      <PaymentCard title="terms" className="order-4 desktop:order-0">
        <div className="ds-px-6 ds-pb-6">
          <PolicyAgreementList group="payment" className="ds-gap-5" />
        </div>
      </PaymentCard>
    </div>
  );
}

interface PaymentCardProps {
  title: "campaignSummary" | "paymentSummary" | "method" | "terms";
  className?: string;
  children: ReactNode;
}

function PaymentCard({ title, className, children }: PaymentCardProps) {
  const { t } = useTranslation("features/register-campaign");

  return (
    <section
      className={cn(
        "flex min-w-0 flex-col rounded-lg border bg-card",
        className,
      )}
    >
      <h3 className="px-5 py-4 ds-text-base-7-semibold">
        {t(`payment.${title}.title`)}
      </h3>
      {children}
    </section>
  );
}

interface SummaryRowProps {
  label: string;
  children: ReactNode;
  isEmphasized?: boolean;
}

function SummaryRow({ label, children, isEmphasized }: SummaryRowProps) {
  return (
    <InfoRow
      label={label}
      emphasis={isEmphasized ? "total" : "none"}
      className={
        isEmphasized ? "ds-text-base-6-semibold" : "ds-text-sm-5-normal"
      }
    >
      {children}
    </InfoRow>
  );
}

function CampaignSummaryCard() {
  const { t } = useTranslation("features/register-campaign");
  const typeLabel = useCampaignTypeLabel();
  const serviceType = useRegisterWizardStore((state) => state.serviceType);
  const productType = useRegisterWizardStore((state) => state.productType);
  const info = useRegisterWizardStore((state) => state.draft.info);
  const productPrice = useRegisterWizardStore(
    (state) => state.draft.product.productPrice,
  );

  const typeFilter = toCampaignTypeFilter(serviceType, productType);
  const startDate = fromIsoDate(info.startDate);
  const endDate = fromIsoDate(getCampaignEndDate(info.startDate, productType));
  const hasReward = info.campaignType === "PRODUCT_DELIVERY";

  return (
    <PaymentCard title="campaignSummary">
      <div className="flex flex-col ds-px-5 ds-pb-5">
        <SummaryRow label={t("payment.campaignSummary.serviceType")}>
          {typeFilter ? typeLabel(typeFilter) : "-"}
        </SummaryRow>
        <SummaryRow label={t("payment.campaignSummary.campaignType")}>
          {info.campaignType
            ? t(CAMPAIGN_TYPE_LABEL_KEYS[info.campaignType])
            : "-"}
        </SummaryRow>
        {hasReward && (
          // PICK형 리워드는 결제 금액이 아니라 제품 1개당 금액 표시.
          <SummaryRow label={t("payment.campaignSummary.reward")}>
            {productPrice === null
              ? "-"
              : t("payment.campaignSummary.rewardValue", {
                  amount: formatNumber(productPrice),
                })}
          </SummaryRow>
        )}
        <SummaryRow label={t("payment.campaignSummary.period")}>
          {startDate && endDate
            ? t("payment.campaignSummary.periodValue", {
                start: formatNumericDate(startDate),
                end: formatNumericDate(endDate),
                days: getCampaignPeriodDays(productType),
              })
            : "-"}
        </SummaryRow>
      </div>
    </PaymentCard>
  );
}

interface PaymentSummaryCardProps {
  className?: string;
  /** 이미 결제를 마친 금액을 보임(반려 뒤 재승인 요청). 합계 라벨과 안내 문구가 달라짐. */
  isPaid?: boolean;
}

function PaymentSummaryCard({ className, isPaid }: PaymentSummaryCardProps) {
  const { t } = useTranslation("features/register-campaign");
  const serviceType = useRegisterWizardStore((state) => state.serviceType);
  const draft = useRegisterWizardStore((state) => state.draft);
  const isDemo = useRegisterWizardStore((state) => state.isDemo);

  const { addOnItems, totalAmount } = calculateDraftPayment(serviceType, draft);
  const addOnAmount = addOnItems.reduce((sum, item) => sum + item.amount, 0);
  // 고른 부가서비스 중 등록 결제에 들어가지 않는 것(PICK형 원고컨펌)은 매칭 단계에서 결제함.
  const deferredAddOns = draft.addOns.filter(
    (addOn) => !addOnItems.some((item) => item.addOn === addOn),
  );
  const addOnNames = [
    ...addOnItems.map(({ addOn }) => t(`addOns.${addOn}.name`)),
    ...deferredAddOns.map((addOn) =>
      t("payment.paymentSummary.deferredItem", {
        name: t(`addOns.${addOn}.name`),
      }),
    ),
  ];
  const won = (amount: number) =>
    t("payment.won", { amount: formatNumber(amount) });

  return (
    <PaymentCard title="paymentSummary" className={className}>
      <div className="flex flex-col gap-1.5 ds-px-5 pb-3">
        <div className="flex flex-col">
          <SummaryRow label={t("payment.paymentSummary.addOnItems")}>
            {addOnNames.length > 0 ? addOnNames.join(", ") : "-"}
          </SummaryRow>
          <SummaryRow label={t("payment.paymentSummary.addOnAmount")}>
            {won(addOnAmount)}
          </SummaryRow>
          <SummaryRow
            label={t(
              isPaid
                ? "payment.paymentSummary.totalPaid"
                : "payment.paymentSummary.total",
            )}
            isEmphasized
          >
            {won(totalAmount)}
          </SummaryRow>
        </div>
        <Inform
          hasLineTop
          items={[
            {
              id: "notice",
              text: t(
                isDemo
                  ? "payment.paymentSummary.demoNotice"
                  : isPaid
                    ? "payment.paymentSummary.revisionNotice"
                    : "payment.paymentSummary.notice",
              ),
            },
          ]}
        />
      </div>
    </PaymentCard>
  );
}

interface PaymentMethodCardProps {
  chargeSlot?: ReactNode;
  className?: string;
}

function PaymentMethodCard({ chargeSlot, className }: PaymentMethodCardProps) {
  const { t } = useTranslation("features/register-campaign");
  const { balance } = useBigbirdMoneyBalance();
  const serviceType = useRegisterWizardStore((state) => state.serviceType);
  const draft = useRegisterWizardStore((state) => state.draft);
  const isChargeForced = useRegisterWizardStore(
    (state) => state.isChargeForced,
  );
  const [isChargeShown, setIsChargeShown] = useState(false);

  const { totalAmount } = calculateDraftPayment(serviceType, draft);
  const won = (amount: number) =>
    t("payment.won", { amount: formatNumber(amount) });
  const expectedBalance =
    balance === undefined ? undefined : balance.amount - totalAmount;
  // 잔액이 부족하거나 아직 못 읽었을 때만 충전 영역을 보임(결제 금액 0원이면 충전이 필요 없음).
  const isShort =
    balance === undefined || (totalAmount > 0 && balance.amount < totalAmount);
  // 한 번 보이면 입력 중에 잔액이 늘어도 사라지지 않게 둠.
  if ((isShort || isChargeForced) && !isChargeShown) setIsChargeShown(true);
  const isChargeVisible = isShort || isChargeForced || isChargeShown;

  return (
    <PaymentCard title="method" className={className}>
      <p className="flex items-center gap-2 px-5 py-4">
        {/* 결제 수단이 하나뿐이라 고를 수 없는 선택 표시. */}
        <span
          aria-hidden
          className="flex size-4 items-center justify-center rounded-full border border-primary"
        >
          <span className="size-2 rounded-full bg-primary" />
        </span>
        <span className="flex items-center gap-1">
          <span className="ds-text-base-7-semibold">
            {t("payment.method.bigbirdMoney")}
          </span>
          <Badge size="sm">{t("payment.method.required")}</Badge>
        </span>
      </p>
      <div className="flex flex-col ds-gap-4 ds-px-5 ds-pb-5">
        <BalanceCard amount={balance?.amount} titleAs="h3" />
        <div className="flex flex-col">
          <SummaryRow label={t("payment.method.paymentAmount")}>
            {won(totalAmount)}
          </SummaryRow>
          <SummaryRow label={t("payment.method.expectedBalance")}>
            {expectedBalance === undefined ? (
              "—"
            ) : (
              <span className={cn(expectedBalance < 0 && "text-destructive")}>
                {won(expectedBalance)}
              </span>
            )}
          </SummaryRow>
        </div>
        {isChargeVisible && <div id={CHARGE_AREA_ID}>{chargeSlot}</div>}
      </div>
    </PaymentCard>
  );
}
