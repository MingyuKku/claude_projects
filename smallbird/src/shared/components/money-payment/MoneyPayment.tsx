import { CreditCard } from "lucide-react";

import { InfoRow } from "@/shared/components/info-row";
import { Inform } from "@/shared/components/inform";
import { formatNumber, useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";

import type { ReactNode } from "react";

// 캠페인 진행의 빅버드머니 결제 화면 공통 틀(매칭·AI 가이드·부가서비스 결제가 같은 모양).
// 금액은 쓰는 화면이 서버 값을 넘김(여기서 계산하지 않음).

function useWon() {
  const { t } = useTranslation();
  return (amount: number) =>
    t("moneyPayment.won", { amount: formatNumber(amount) });
}

interface MoneyPaymentLayoutProps {
  title: string;
  /** 안내 한 줄, 또는 여러 줄(줄마다 아이콘). */
  notice: ReactNode | ReactNode[];
  /** 결제 금액 안내·결제 수단·동의 등 왼쪽 본문. */
  children: ReactNode;
  /** PC 오른쪽(TAB·MO는 맨 아래) 결제 요약. */
  summary: ReactNode;
  className?: string;
}

export function MoneyPaymentLayout({
  title,
  notice,
  children,
  summary,
  className,
}: MoneyPaymentLayoutProps) {
  return (
    <div className={cn("flex flex-col gap-5", className)}>
      <h2 className="hidden ds-text-base-none-semibold tablet:block">
        {title}
      </h2>
      <Inform
        variant="filled"
        className="p-5"
        items={(Array.isArray(notice) ? notice : [notice]).map(
          (text, index) => ({ id: String(index), text }),
        )}
      />
      <div className="flex flex-col gap-5 desktop:flex-row desktop:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-5 desktop:gap-4">
          {children}
        </div>
        <div className="desktop:w-124 desktop:shrink-0">{summary}</div>
      </div>
    </div>
  );
}

export function PaymentSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="ds-text-sm-none-semibold">{title}</h3>
      {children}
    </section>
  );
}

export interface PaymentAmountRow {
  id: string;
  label: string;
  amount: number;
  /** 금액 대신 보일 값(예: "x 8명"). */
  value?: ReactNode;
}

/** 결제 금액 안내: 항목 행 + 구분선 + 총 결제 금액. */
export function PaymentAmountCard({
  rows,
  total,
}: {
  rows: PaymentAmountRow[];
  total: number;
}) {
  const { t } = useTranslation();
  const won = useWon();
  return (
    <PaymentSection title={t("moneyPayment.amountTitle")}>
      <div className="flex flex-col gap-1.5 rounded-md border p-5">
        <div className="flex flex-col">
          {rows.map((row) => (
            <InfoRow key={row.id} label={row.label}>
              {row.value ?? won(row.amount)}
            </InfoRow>
          ))}
        </div>
        <hr />
        <InfoRow label={t("moneyPayment.total")} emphasis="total">
          {won(total)}
        </InfoRow>
      </div>
    </PaymentSection>
  );
}

interface BalanceRowsProps {
  balance: number;
  amount: number;
  shortfall: number;
  /** 잔액이 충분할 때 "결제 후 잔여"(결제 요약에만). */
  remaining?: number | null;
  isAmountEmphasized?: boolean;
}

function BalanceRows({
  balance,
  amount,
  shortfall,
  remaining,
  isAmountEmphasized = false,
}: BalanceRowsProps) {
  const { t } = useTranslation();
  const won = useWon();
  return (
    <div className="flex flex-col">
      <InfoRow label={t("moneyPayment.balance")}>{won(balance)}</InfoRow>
      <InfoRow
        label={t("moneyPayment.amount")}
        emphasis={isAmountEmphasized ? "value" : "none"}
      >
        {won(amount)}
      </InfoRow>
      {shortfall > 0 ? (
        <InfoRow label={t("moneyPayment.shortfall")} emphasis="value">
          {won(-shortfall)}
        </InfoRow>
      ) : (
        remaining !== undefined && (
          <InfoRow label={t("moneyPayment.remaining")}>
            {won(remaining ?? 0)}
          </InfoRow>
        )
      )}
    </div>
  );
}

/** 결제 수단(빅버드 머니 하나뿐이라 고를 수 없음). 부족하면 구분선 아래 부족 금액. */
export function PaymentMethodCard({
  balance,
  amount,
  shortfall,
}: {
  balance: number;
  amount: number;
  shortfall: number;
}) {
  const { t } = useTranslation();
  const won = useWon();
  return (
    <PaymentSection title={t("moneyPayment.methodTitle")}>
      <div className="flex flex-col rounded-lg border bg-card">
        <p className="flex items-center gap-2 px-5 py-4">
          <span
            aria-hidden
            // 고를 수 있는 수단이 하나뿐이라 선택·비활성 모양(회색, 불투명 0.5).
            className="flex size-4 items-center justify-center rounded-full border border-muted-foreground opacity-50"
          >
            <span className="size-2.5 rounded-full bg-muted-foreground" />
          </span>
          <span className="flex items-center gap-1">
            <span className="ds-text-base-7-semibold">
              {t("moneyPayment.bigbirdMoney")}
            </span>
            <Badge size="sm">{t("moneyPayment.required")}</Badge>
          </span>
        </p>
        <div className="flex flex-col gap-1.5 px-5 pb-5">
          <div className="flex flex-col">
            <InfoRow label={t("moneyPayment.balance")}>{won(balance)}</InfoRow>
            <InfoRow label={t("moneyPayment.amount")}>{won(amount)}</InfoRow>
          </div>
          {shortfall > 0 && (
            <>
              <hr />
              <InfoRow label={t("moneyPayment.shortfall")} emphasis="value">
                {won(-shortfall)}
              </InfoRow>
            </>
          )}
        </div>
      </div>
    </PaymentSection>
  );
}

/** 결제 동의 체크 + 안내 줄. */
export function PaymentConsentCard({
  id,
  label,
  notices,
  isChecked,
  onCheckedChange,
}: {
  id: string;
  label: string;
  notices: string[];
  isChecked: boolean;
  onCheckedChange: (isChecked: boolean) => void;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border bg-card pb-5">
      <label
        htmlFor={id}
        className="flex items-center gap-2 px-5 pt-4 ds-text-sm-5-semibold"
      >
        <Checkbox
          id={id}
          checked={isChecked}
          onCheckedChange={(value) => onCheckedChange(value === true)}
        />
        {label}
      </label>
      {/* 두 줄로 넘칠 때 줄이 붙지 않게 디자인 시스템 행간(MO 16, TAB·PC 20)을 씀. */}
      <ul className="flex flex-col gap-2 px-5 pl-11 ds-text-sm-5-normal max-tablet:pl-10">
        {notices.map((notice) => (
          <li key={notice}>{notice}</li>
        ))}
      </ul>
    </div>
  );
}

interface PaymentSummaryCardProps {
  balance: number;
  amount: number;
  shortfall: number;
  remaining: number | null;
  /** 잔액이 모자라면 충전, 아니면 결제. */
  onPay: () => void;
  onCharge: () => void;
  onCancel: () => void;
  /** 동의 전 등 결제만 막을 때. 충전은 그대로 둠. */
  isPayDisabled: boolean;
  /** 결제·충전 둘 다 막음(종료 캠페인). */
  isDisabled?: boolean;
  isPaying: boolean;
}

/** 결제 요약: 잔액·결제 금액·부족(또는 결제 후 잔여), 안내, 결제(또는 충전)·취소. */
export function PaymentSummaryCard({
  balance,
  amount,
  shortfall,
  remaining,
  onPay,
  onCharge,
  onCancel,
  isPayDisabled,
  isDisabled = false,
  isPaying,
}: PaymentSummaryCardProps) {
  const { t } = useTranslation();
  const isShort = shortfall > 0;
  return (
    <section className="flex flex-col rounded-lg border bg-card">
      <h3 className="px-5 py-4 ds-text-base-7-semibold">
        {t("moneyPayment.summaryTitle")}
      </h3>
      <div className="flex flex-col gap-1.5 px-5 pb-3">
        <BalanceRows
          balance={balance}
          amount={amount}
          shortfall={shortfall}
          remaining={remaining}
          isAmountEmphasized
        />
        <Inform
          hasLineTop
          items={[
            { id: "only", text: t("moneyPayment.noticeOnly") },
            { id: "charge", text: t("moneyPayment.noticeCharge") },
          ]}
        />
      </div>
      <div className="flex flex-col gap-2 p-5">
        <Button
          className="w-full"
          disabled={isDisabled || (!isShort && (isPayDisabled || isPaying))}
          onClick={isShort ? onCharge : onPay}
        >
          <CreditCard />
          {t(isShort ? "moneyPayment.charge" : "moneyPayment.pay")}
        </Button>
        {/* 결제 요청 중에 닫으면 성공 뒤 목록·선택 갱신을 놓치므로 막음. */}
        <Button
          variant="outline"
          className="w-full"
          disabled={isPaying}
          onClick={onCancel}
        >
          {t("action.cancel")}
        </Button>
      </div>
    </section>
  );
}
