import { ChevronRight, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import {
  useBuyerInquiryDetail,
  useBuyerProduct,
  useInquiryCampaigns,
  useInquiryUserImage,
} from "@/entities/inquiry";
import { ClipboardButton } from "@/shared/components/clipboard-button";
import { EmptyState } from "@/shared/components/empty-state";
import { FullTextHint } from "@/shared/components/full-text-hint";
import { formatNumber, useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Avatar, AvatarImage, AvatarPlaceholder } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui/button";

import { toInquiryMenu } from "../model/menu";

import type { BuyerInquiryViewModel } from "@/entities/inquiry";
import type { ReactNode } from "react";

interface BuyerInquiryDetailPanelProps {
  inquiry: BuyerInquiryViewModel;
  /** 캠페인 이미지·이름을 광고주의 캠페인 목록에서 찾을 때 씀(세션 값). */
  threadUserIdx?: number;
}

// Figma 구매자 문의 상세 정보(5202:105720 오른쪽 패널): 문의자, 주문/상품 정보, 캠페인 정보.
// 데이터는 `GET /v3/help/inquiry/{inquiryIdx}`이고, 상품 썸네일·이름은 주문번호로 `c-purchaser-questionInfo`,
// 캠페인 배너·이름은 광고주의 캠페인 목록(`c-client-campaign`)에서 캠페인 번호로 찾음. 이미지는 없어도 나머지는 보임.
export function BuyerInquiryDetailPanel({
  inquiry,
  threadUserIdx,
}: BuyerInquiryDetailPanelProps) {
  const { t } = useTranslation("widgets/buyer-inquiry-workspace");
  const { t: tCommon } = useTranslation();
  const { detail, isLoading, isError } = useBuyerInquiryDetail(inquiry);
  const { product } = useBuyerProduct(detail?.orderNumber ?? null);
  const avatarSrc = useInquiryUserImage(inquiry.threadUserIdx);
  const { campaigns } = useInquiryCampaigns(threadUserIdx);
  const campaign = campaigns?.find(
    (item) => item.campaignIdx === inquiry.campaignIdx,
  );
  // 크리에이터 문의에는 주문/상품 정보와 공구 진행 크리에이터를 두지 않음.
  const isBuyerMenu = toInquiryMenu(inquiry.source) === "buyer";

  if (isLoading) {
    return (
      <LoaderCircle
        role="status"
        aria-label={tCommon("status.loading")}
        className="m-auto size-6 animate-spin text-muted-foreground"
      />
    );
  }
  if (isError || !detail) {
    return (
      <EmptyState
        type="no-message"
        title={t("detailError")}
        className="flex-1"
      />
    );
  }

  // 상세 정보 시안(6766:45691 등)은 값 쪽 복사 아이콘을 숨깁니다.
  const copyProps = {
    hasValueIcon: false,
    onCopyValue: () => toast.success(t("copied")),
    onCopyError: () => toast.error(t("copyFailed")),
  };
  // 상품·캠페인 목록에서 못 찾아도 상세 응답의 대표 이미지·"브랜드 상품명"으로 채움(Swagger: 주문상품·캠페인 공용).
  const productImageUrl = product?.imageUrl ?? detail.imageUrl;
  const productName = product?.name ?? detail.name;
  const campaignImageUrl = campaign?.imageUrl ?? detail.imageUrl;
  const campaignName = campaign?.name || detail.name;
  const period =
    detail.progressStartDate && detail.progressEndDate
      ? // Figma 표기 YYYY.MM.DD~YYYY.MM.DD(서버는 yyyy-MM-dd)
        `${detail.progressStartDate.replaceAll("-", ".")}~${detail.progressEndDate.replaceAll("-", ".")}`
      : null;

  return (
    // Figma MO 변수(6791:67084): p-5·gap-6·gap-5 = 16, gap-4 = 12, gap-3 = 8, leading-5 = 16. TAB은 섹션 간격 20(11315:50452), PC는 24.
    <div className="flex flex-col gap-4 p-4 tablet:gap-5 tablet:p-5 desktop:gap-6">
      <div className="flex items-center gap-3 py-2 tablet:gap-4">
        <Avatar size="2xl">
          {avatarSrc && <AvatarImage src={avatarSrc} alt="" />}
          <AvatarPlaceholder />
        </Avatar>
        {/* Figma Profile(6756:41079): 14px·leading-none, 이름 SemiBold, 연락처 Regular, 간격 6.
            leading-none + 말줄임이 g·@ 아래 획을 잘라 위아래 2px 여유(-my-0.5 py-0.5)를 둡니다. */}
        <div className="flex min-w-0 flex-col gap-1.5 text-sm leading-none">
          <FullTextHint
            text={detail.writerName ?? t("unknownWriter")}
            overflow="ellipsis"
            className="font-semibold"
            textClassName="-my-0.5 py-0.5"
          />
          {detail.email && (
            <FullTextHint
              text={detail.email}
              overflow="ellipsis"
              className="text-muted-foreground"
              textClassName="-my-0.5 py-0.5"
            />
          )}
          {detail.phoneNumber && (
            <FullTextHint
              text={detail.phoneNumber}
              overflow="ellipsis"
              className="text-muted-foreground"
              textClassName="-my-0.5 py-0.5"
            />
          )}
        </div>
      </div>
      {isBuyerMenu && detail.orderNumber && (
        <Section title={t("orderInfo")}>
          <div className="flex items-start gap-2 tablet:gap-3">
            {/* Figma: 글은 140px 고정, 위쪽 정렬. 썸네일은 MO에서 83 고정(11315:49694), TAB·PC는 235 폭에서 남는 폭을 채워 83이 됨. */}
            {productImageUrl ? (
              <img
                src={productImageUrl}
                alt={productName ?? ""}
                loading="lazy"
                className="size-20.75 shrink-0 rounded-md border border-border object-cover tablet:aspect-square tablet:size-auto tablet:min-w-0 tablet:flex-1"
              />
            ) : (
              <div
                aria-hidden
                className="size-20.75 shrink-0 rounded-md border border-border bg-muted tablet:aspect-square tablet:size-auto tablet:min-w-0 tablet:flex-1"
              />
            )}
            <div className="flex w-35 shrink-0 flex-col justify-center gap-1.5">
              {productName && (
                <strong className="text-sm leading-4 font-semibold tablet:leading-5">
                  {productName}
                </strong>
              )}
              <Row label={t("orderDate")} value={detail.orderDate} />
              <Row
                label={t("paymentAmount")}
                value={
                  detail.paymentAmount === null
                    ? null
                    : t("won", { amount: formatNumber(detail.paymentAmount) })
                }
              />
            </div>
          </div>
          <ClipboardButton
            label={t("orderNumber")}
            value={detail.orderNumber}
            {...copyProps}
          />
        </Section>
      )}
      {(detail.campaignCode || detail.campaignType || period) && (
        <Section
          title={t("campaignInfo")}
          // 시안은 잘라 채우지만 세로 이미지가 거의 안 보여 전체를 표시함. 컨테이너 높이는 고정하지 않고 내용에
          // 맡김: 캠페인명이 두 줄이거나 공구 진행 크리에이터 줄이 있어도 넘치지 않음.
          contentClassName="gap-2 tablet:gap-3"
        >
          {/* 캠페인을 목록에서 못 찾거나 이미지가 없어도 배너 자리는 남깁니다. */}
          {campaignImageUrl ? (
            <img
              src={campaignImageUrl}
              alt={campaignName ?? ""}
              loading="lazy"
              className="aspect-[235/81] w-full rounded-md border border-border object-contain"
            />
          ) : (
            <div
              aria-hidden
              className="aspect-[235/81] w-full rounded-md border border-border bg-muted"
            />
          )}
          {/* Figma Wrap(6756:41105): 캠페인명과 정보 줄·복사 버튼은 6px 간격입니다. */}
          <div className="flex flex-col gap-1.5">
            {/* 이름을 모를 때도 한 줄 자리를 비워 둡니다. */}
            <strong className="min-h-4 text-sm leading-4 font-semibold tablet:min-h-5 tablet:leading-5">
              {campaignName}
            </strong>
            <Row label={t("campaignType")} value={detail.campaignType} />
            <Row label={t("progressStatus")} value={detail.progressStatus} />
            <Row label={t("period")} value={period} />
            {isBuyerMenu && detail.creatorNickname && (
              // 공구 진행 크리에이터는 닉네임만 보임.
              <div className="flex items-center justify-between gap-2">
                <span className="shrink-0 text-xs leading-4 font-medium whitespace-nowrap text-muted-foreground">
                  {t("creator")}
                </span>
                <FullTextHint
                  text={detail.creatorNickname}
                  overflow="ellipsis"
                  className="min-w-0 text-right text-xs leading-4 font-medium"
                />
              </div>
            )}
            {detail.campaignCode && (
              <ClipboardButton
                label={t("campaignCode")}
                value={detail.campaignCode}
                {...copyProps}
              />
            )}
            {detail.shopCode && (
              <ClipboardButton
                label={t("shopCode")}
                value={detail.shopCode}
                {...copyProps}
              />
            )}
            {/* 이동할 캠페인 화면이 아직 없어 항상 비활성. */}
            <Button
              variant="outline-foreground"
              size="sm"
              className="w-full"
              disabled
            >
              {t("campaignShortcut")}
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </Section>
      )}
    </div>
  );
}

// Figma Chat Details Base / List(6756:41083): 제목 14px leading-none, 제목과 내용 12px.
// 내용끼리는 주문/상품 8px(6756:41256), 캠페인 12px(6756:41103)입니다.
function Section({
  title,
  contentClassName = "gap-2",
  children,
}: {
  title: string;
  contentClassName?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2 tablet:gap-3">
      <h3 className="text-sm leading-none font-semibold">{title}</h3>
      <div className={cn("flex flex-col", contentClassName)}>{children}</div>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <dl className="flex justify-between gap-2 text-xs">
      <dt className="shrink-0 font-medium whitespace-nowrap text-muted-foreground">
        {label}
      </dt>
      <dd className="min-w-0 text-right">
        <FullTextHint text={value} overflow="ellipsis" className="text-right" />
      </dd>
    </dl>
  );
}
