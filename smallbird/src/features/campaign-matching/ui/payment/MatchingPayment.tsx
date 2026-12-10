import { useId, useState } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";

import { useRefreshBigbirdMoneyBalance } from "@/entities/bigbird-money";
import {
  fetchProposalPaymentPreview,
  payProposals,
  useProposalPaymentPreview,
} from "@/entities/campaign-progress";
import { LoadError } from "@/entities/creator";
import { isApiError } from "@/shared/api";
import { ListPagination } from "@/shared/components/list-filter";
import {
  MoneyPaymentLayout,
  PaymentAmountCard,
  PaymentConsentCard,
  PaymentMethodCard,
  PaymentSection,
  PaymentSummaryCard,
} from "@/shared/components/money-payment";
import { MEDIA_QUERY } from "@/shared/config";
import { useTranslation } from "@/shared/i18n";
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

import { PAYMENT_CARDS_PER_PAGE, QUERY } from "../../model/constants";
import { PaymentCreatorCard } from "./PaymentCreatorCard";

const CONFLICT_STATUS = 409;

interface MatchingPaymentProps {
  proposalIdxList: number[];
  /** 공구형만 "공구 수수료는 추후…" 안내 줄(스펙 §3). */
  isGroupBuy: boolean;
  isReadOnly: boolean;
  /** 잔액이 모자랄 때 충전 화면을 엶. */
  onCharge: () => void;
  /** 취소·완료 뒤 목록으로. */
  onClose: (isPaid: boolean) => void;
  /** 있으면 완료 알림의 확인이 목록 대신 이 동작(채팅으로 돌아가기)을 함. */
  onReturnToChat?: () => void;
}

// 크리에이터 매칭 결제.
// 금액은 서버 미리보기 값만 보이고, 결제는 전부 결제 대기일 때만 됨(부분 결제 없음).
export function MatchingPayment({
  proposalIdxList,
  isGroupBuy,
  isReadOnly,
  onCharge,
  onClose,
  onReturnToChat,
}: MatchingPaymentProps) {
  const { t } = useTranslation("features/campaign-matching");
  const isTabletUp = useMediaQuery(MEDIA_QUERY.tabletUp);
  const isDesktop = useMediaQuery(MEDIA_QUERY.desktop);
  const consentId = useId();
  const { payment, error, mutate } = useProposalPaymentPreview(proposalIdxList);
  const refreshBalance = useRefreshBigbirdMoneyBalance();
  const [isAgreed, setIsAgreed] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const pageParam = Number(searchParams.get(QUERY.payPage));
  const page = Number.isInteger(pageParam) && pageParam > 1 ? pageParam : 1;
  const withPage = (params: URLSearchParams, target: number) => {
    if (target > 1) params.set(QUERY.payPage, String(target));
    else params.delete(QUERY.payPage);
    return params;
  };
  const setPage = (target: number) =>
    setSearchParams((prev) => withPage(new URLSearchParams(prev), target));
  const buildPageHref = (target: number) =>
    `?${withPage(new URLSearchParams(searchParams), target).toString()}`;
  const [isPaying, setIsPaying] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  // 결제가 409로 막힌 뒤에는 다시 읽기가 실패하면 이전 금액 대신 오류 화면을 보임(SWR은 실패해도 이전 값을 남김).
  const [hasConflict, setHasConflict] = useState(false);

  // 결제 대기가 아닌 대상이 섞이면(만료·주소 직접 입력) 서버가 미리보기를 거절하므로, 다시 시도와 함께 목록으로 갈 길을 둠.
  if (error && (!payment || hasConflict)) {
    return (
      <div className="flex flex-col items-center gap-3">
        <LoadError onClickRetry={() => void mutate()} />
        <Button variant="outline" onClick={() => onClose(false)}>
          {t("payment.backToList")}
        </Button>
      </div>
    );
  }
  if (!payment) {
    return (
      <div className="flex flex-col gap-5">
        <Skeleton className="h-15 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  const totalPages = Math.max(
    1,
    Math.ceil(payment.items.length / PAYMENT_CARDS_PER_PAGE),
  );
  const currentPage = Math.min(page, totalPages);
  const pageItems = payment.items.slice(
    (currentPage - 1) * PAYMENT_CARDS_PER_PAGE,
    currentPage * PAYMENT_CARDS_PER_PAGE,
  );
  const notices = [
    t("payment.consent.only"),
    isDesktop
      ? t("payment.consent.matched")
      : t("payment.consent.matchedShort"),
    ...(isGroupBuy ? [t("payment.consent.groupBuy")] : []),
  ];
  const amountRows = [
    {
      id: "amount",
      label: t("payment.row.amount"),
      amount: payment.totalAmount,
    },
    { id: "fee", label: t("payment.row.fee"), amount: payment.totalFee },
    { id: "vat", label: t("payment.row.vat"), amount: payment.totalVat },
    ...(payment.totalManuscriptConfirmFee > 0
      ? [
          {
            id: "manuscript",
            label: t("payment.row.manuscriptConfirm"),
            amount: payment.totalManuscriptConfirmFee,
          },
        ]
      : []),
  ];

  const pay = async () => {
    setIsPaying(true);
    try {
      await payProposals(proposalIdxList);
      // 헤더 잔액도 결제 뒤 값으로.
      void refreshBalance();
      setIsCompleted(true);
    } catch (payError) {
      // 그사이 만료·잔액 변경 등으로 서버가 막으면(409) 안내하고 금액을 다시 읽음.
      if (isApiError(payError) && payError.status === CONFLICT_STATUS) {
        toast.error(t("payment.conflict"));
        // 금액이 바뀌었을 수 있으니 다시 보고 동의하게 체크를 풂.
        setIsAgreed(false);
        setHasConflict(true);
        // 직접 다시 읽어 성공하면 그 금액으로 바꾸고 오류 표시를 끔(나중의 일시적 실패로 결제 화면을 잃지 않게).
        // 실패하면 SWR로 다시 읽어 오류를 남기고 오류 화면으로.
        void fetchProposalPaymentPreview(proposalIdxList)
          .then((data) => {
            void mutate(data, { revalidate: false });
            setHasConflict(false);
          })
          .catch(() => void mutate());
      } else {
        toast.error(t("payment.failed"));
      }
    } finally {
      setIsPaying(false);
    }
  };

  return (
    <>
      <MoneyPaymentLayout
        title={t("payment.title")}
        notice={t(isTabletUp ? "payment.notice" : "payment.noticeShort")}
        summary={
          <PaymentSummaryCard
            balance={payment.balance}
            amount={payment.totalRequired}
            shortfall={payment.shortfallAmount}
            remaining={payment.remainingBalanceAfterPayment}
            isPayDisabled={!isAgreed}
            isDisabled={isReadOnly}
            isPaying={isPaying}
            onPay={() => void pay()}
            onCharge={onCharge}
            onCancel={() => onClose(false)}
          />
        }
      >
        <PaymentSection title={t("payment.creators")}>
          <div className="grid gap-3 tablet:grid-cols-2">
            {pageItems.map((item) => (
              <PaymentCreatorCard key={item.proposalIdx} item={item} />
            ))}
          </div>
          {totalPages > 1 && (
            <ListPagination
              page={currentPage}
              totalPages={totalPages}
              totalCount={payment.items.length}
              buildHref={buildPageHref}
              onChangePage={setPage}
            />
          )}
        </PaymentSection>
        <PaymentAmountCard rows={amountRows} total={payment.totalRequired} />
        <PaymentMethodCard
          balance={payment.balance}
          amount={payment.totalRequired}
          shortfall={payment.shortfallAmount}
        />
        <PaymentConsentCard
          id={consentId}
          label={
            isDesktop
              ? t("payment.consent.label", { count: payment.items.length })
              : t("payment.consent.labelShort")
          }
          notices={notices}
          isChecked={isAgreed}
          onCheckedChange={setIsAgreed}
        />
      </MoneyPaymentLayout>
      <AlertDialog open={isCompleted}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("payment.completed.title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("payment.completed.description")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => onClose(true)}>
              {t("payment.completed.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={onReturnToChat ?? (() => onClose(true))}
            >
              {t(
                onReturnToChat
                  ? "payment.completed.backToChat"
                  : "payment.completed.confirm",
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
