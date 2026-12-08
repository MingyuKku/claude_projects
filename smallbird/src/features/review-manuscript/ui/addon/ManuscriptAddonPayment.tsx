import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";

import { useRefreshBigbirdMoneyBalance } from "@/entities/bigbird-money";
import {
  applyManuscriptAddon,
  fetchManuscriptAddon,
  useManuscriptAddon,
} from "@/entities/campaign-progress";
import { LoadError } from "@/entities/creator";
import { isApiError } from "@/shared/api";
import {
  MoneyPaymentLayout,
  PaymentAmountCard,
  PaymentConsentCard,
  PaymentMethodCard,
  PaymentSummaryCard,
} from "@/shared/components/money-payment";
import { MEDIA_QUERY } from "@/shared/config";
import { formatNumber, useTranslation } from "@/shared/i18n";
import { useMediaQuery } from "@/shared/lib";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

const CONFLICT_STATUS = 409;

interface ManuscriptAddonPaymentProps {
  campaignIdx: number;
  isReadOnly: boolean;
  /** 공구형이면 공구 수수료 안내를 동의 문구에 넣음. */
  isGroupBuy: boolean;
  onCharge: () => void;
  /** 취소·완료 뒤 원고 컨펌 화면으로. */
  onClose: (isPaid: boolean) => void;
}

// 원고컨펌 부가서비스 결제. 금액은 서버 안내 값만(1인 요금 × 매칭 인원, 포스팅 등록 완료 제외).
export function ManuscriptAddonPayment({
  campaignIdx,
  isReadOnly,
  isGroupBuy,
  onCharge,
  onClose,
}: ManuscriptAddonPaymentProps) {
  const { t } = useTranslation("features/review-manuscript");
  const isDesktop = useMediaQuery(MEDIA_QUERY.desktop);
  const consentId = useId();
  const refreshBalance = useRefreshBigbirdMoneyBalance();
  const { addon, error, mutate } = useManuscriptAddon(campaignIdx);
  const [isAgreed, setIsAgreed] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  // 이미 신청한 캠페인(안내 조회 409)은 결제 화면을 두지 않고 원고 컨펌으로 돌아감(뒤로 가기로 다시 들어온 경우 등).
  const isAlreadyApplied =
    isApiError(error) && error.status === CONFLICT_STATUS;
  // 방금 결제한 뒤(완료 알럿을 보는 중) 포커스 재조회가 409를 받아도 알럿을 닫지 않음.
  // 닫히기 전 다시 렌더돼도(onClose는 렌더마다 새 함수) 안내·닫기는 한 번만.
  const hasClosedRef = useRef(false);
  useEffect(() => {
    if (isAlreadyApplied && !isCompleted && !hasClosedRef.current) {
      hasClosedRef.current = true;
      toast.error(t("addOn.unavailable"));
      onClose(false);
    }
  }, [isAlreadyApplied, isCompleted, onClose, t]);

  // 다시 읽기가 실패하면 SWR이 남긴 이전 금액 대신 오류·돌아가기를 보임.
  if (error && !isCompleted) {
    return (
      <div className="flex flex-col items-center gap-3">
        <LoadError onClickRetry={() => void mutate()} />
        <Button variant="outline" onClick={() => onClose(false)}>
          {t("addOn.back")}
        </Button>
      </div>
    );
  }
  if (!addon) {
    return (
      <div className="flex flex-col gap-5">
        <Skeleton className="h-19 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  const pay = async () => {
    setIsPaying(true);
    try {
      await applyManuscriptAddon(campaignIdx);
      void refreshBalance();
      setIsCompleted(true);
    } catch (payError) {
      if (isApiError(payError) && payError.status === CONFLICT_STATUS) {
        setIsAgreed(false);
        // 금액이 바뀐 것이면 새 금액을 보이며 안내, 이미 신청이면(다시 읽기도 409) 위 effect가 안내하고 닫음.
        fetchManuscriptAddon(campaignIdx)
          .then((data) => {
            void mutate(data, { revalidate: false });
            toast.error(t("addOn.conflict"));
          })
          .catch(() => void mutate());
      } else {
        toast.error(t("addOn.failed"));
      }
    } finally {
      setIsPaying(false);
    }
  };

  const consentNotices = [
    t("addOn.consent.only"),
    isDesktop ? t("addOn.consent.matched") : t("addOn.consent.matchedShort"),
    ...(isGroupBuy ? [t("addOn.consent.groupBuy")] : []),
  ];

  return (
    <>
      <MoneyPaymentLayout
        isCompact
        title={t("addOn.paymentTitle")}
        notice={[
          t("addOn.notice.fee", { amount: formatNumber(addon.feePerHead) }),
          t("addOn.notice.exempt"),
        ]}
        summary={
          <PaymentSummaryCard
            balance={addon.balance}
            amount={addon.totalRequired}
            shortfall={addon.shortfallAmount}
            remaining={addon.remainingBalanceAfterPayment}
            isPayDisabled={!isAgreed}
            isDisabled={isReadOnly}
            isPaying={isPaying}
            onPay={() => void pay()}
            onCharge={onCharge}
            onCancel={() => onClose(false)}
          />
        }
      >
        <PaymentAmountCard
          rows={[
            {
              id: "fee",
              label: t("addOn.row.fee"),
              amount: addon.feePerHead,
            },
            {
              id: "count",
              label: t("addOn.row.count"),
              amount: 0,
              value: t("addOn.row.countValue", { count: addon.targetCount }),
            },
          ]}
          total={addon.totalRequired}
        />
        <PaymentMethodCard
          balance={addon.balance}
          amount={addon.totalRequired}
          shortfall={addon.shortfallAmount}
        />
        <PaymentConsentCard
          id={consentId}
          label={t("addOn.consent.label")}
          notices={consentNotices}
          isChecked={isAgreed}
          onCheckedChange={setIsAgreed}
        />
      </MoneyPaymentLayout>
      <AlertDialog open={isCompleted}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("addOn.completed.title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("addOn.completed.description")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => onClose(true)}>
              {t("addOn.completed.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction onClick={() => onClose(true)}>
              {t("addOn.completed.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
