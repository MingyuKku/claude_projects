import { useRefreshCampaignDetail } from "@/entities/campaign";
import {
  DELIVERY_STATUSES,
  isDeliveryStatus,
  useDeliveries,
} from "@/entities/campaign-progress";
import { toMatchingPlatform } from "@/entities/platform";
import { PlatformIcon } from "@/shared/components/platform-icon";
import {
  ProgressList,
  ProgressListToolbar,
  useProgressListParams,
} from "@/shared/components/progress-list";
import { useTranslation } from "@/shared/i18n";

import { useStepLayout } from "../lib/use-step-layout";
import { DeliveryBulkActions } from "./DeliveryBulkActions";
import { DeliveryDetailPanel } from "./DeliveryDetailPanel";
import { FulfillmentLayout } from "./FulfillmentLayout";
import { FulfillmentStatusBadge } from "./FulfillmentStatusBadge";
import { ProductCell } from "./ProductCell";

import type { DeliveryRow } from "@/entities/campaign-progress";
import type { ProgressListColumn } from "@/shared/components/progress-list";
import type { ReactNode } from "react";

interface DeliveryStepProps {
  campaignIdx: number;
  isReadOnly: boolean;
  /** 공구형은 TAB 제목·툴바가 브랜드형과 다름. */
  isGroupBuy: boolean;
  /** PICK형 브랜드형은 제품 옵션이 없음(수량은 보임). */
  hasOption: boolean;
  renderMobileHeader: (actions: ReactNode) => ReactNode;
}

// 4단계 제품 배송 관리. 목록·상세 드로어와 일괄 작업(배송 명단·송장 양식 내려받기, 송장 엑셀 올리기).
export function DeliveryStep({
  campaignIdx,
  isReadOnly,
  isGroupBuy,
  hasOption,
  renderMobileHeader,
}: DeliveryStepProps) {
  const { t } = useTranslation("features/campaign-fulfillment");
  const params = useProgressListParams(isDeliveryStatus);
  const step = useStepLayout();
  const { page, error, mutate } = useDeliveries({
    campaignIdx,
    keyword: params.keyword,
    status: params.status,
    offset: (params.page - 1) * params.pageSize,
    limit: params.pageSize,
  });
  const refreshCampaignDetail = useRefreshCampaignDetail(campaignIdx);
  const isMobile = step.layout === "mobile";
  // 송장을 저장하거나 올리면 목록과 LNB의 배송 느낌표를 함께 다시 읽음.
  const reloadAfterInvoice = () => {
    void mutate();
    refreshCampaignDetail();
  };

  const columns: ProgressListColumn<DeliveryRow>[] = [
    {
      id: "platform",
      header: t("column.platform"),
      className: "w-17",
      isCentered: true,
      render: (row) => {
        const platform = toMatchingPlatform(row.platformIdx);
        return platform ? (
          <PlatformIcon platform={platform} className="inline-block size-6" />
        ) : (
          "-"
        );
      },
    },
    {
      id: "product",
      header: t(hasOption ? "column.productOption" : "column.product"),
      className: "w-68",
      render: (row) => (
        <ProductCell
          name={row.productName}
          option={hasOption ? row.productOption : null}
        />
      ),
    },
    {
      id: "quantity",
      header: t("column.quantity"),
      className: "w-22.5",
      render: (row) => row.quantity ?? "-",
    },
    {
      id: "company",
      header: t("column.company"),
      className: "w-30",
      render: (row) => row.deliveryCompany ?? "-",
    },
    {
      id: "invoice",
      header: t("column.invoice"),
      className: "w-45",
      render: (row) => row.invoiceNumber ?? "-",
    },
    {
      id: "status",
      header: t("column.deliveryStatus"),
      className: "w-22.25",
      isCentered: true,
      render: (row) => (
        <FulfillmentStatusBadge status={row.status} rawStatus={row.rawStatus} />
      ),
    },
  ];

  const downloads = (
    <DeliveryBulkActions
      campaignIdx={campaignIdx}
      isMobile={isMobile}
      isReadOnly={isReadOnly}
      onImported={reloadAfterInvoice}
    />
  );

  const detail = step.openedIdx !== null && (
    <DeliveryDetailPanel
      key={step.detailKey}
      campaignIdx={campaignIdx}
      proposalIdx={step.openedIdx}
      isReadOnly={isReadOnly}
      isCompact={!step.isDesktop}
      onClose={step.closeDetail}
      onSaved={reloadAfterInvoice}
    />
  );

  // 첫 조회 실패는 매칭 단계처럼 에러 경계로 넘김(스켈레톤만 남지 않게).
  if (error && !page) throw error;

  return (
    <FulfillmentLayout
      isLoadFailed={Boolean(error)}
      onRetry={() => void mutate()}
      title={t(
        step.isDesktop || isGroupBuy ? "delivery.title" : "delivery.titleShort",
      )}
      layout={step.layout}
      params={params}
      toolbar={
        <ProgressListToolbar
          layout={step.layout}
          params={params}
          statusLabel={t("filter.deliveryStatus")}
          statusOptions={DELIVERY_STATUSES.map((status) => ({
            value: status,
            label: t(`status.${status}`),
          }))}
          // 조건이 있으면 지우기만 함(바뀐 조건으로 새로 읽음). 조건이 없을 때만 지금 목록을 다시 읽음.
          onRefresh={() => {
            if (params.keyword || params.status || params.page > 1)
              params.reset();
            else void mutate();
          }}
          extraActions={downloads}
          isTabletSingleRow={isGroupBuy}
        />
      }
      rowCount={page?.items.length}
      hasMore={page?.hasMore ?? false}
      list={
        <ProgressList
          rows={page?.items ?? []}
          getKey={(row) => row.proposalIdx}
          columns={columns}
          detailHeader={t("column.deliveryDetail")}
          isDesktop={step.isDesktop}
          label={t("delivery.listLabel")}
          onOpenDetail={(row) => step.openDetail(row.proposalIdx)}
        />
      }
      emptyTitle={t("delivery.empty")}
      detail={detail || null}
      isDetailOpen={step.isDetailOpen}
      detailTitle={t("delivery.detail.title")}
      onCloseDetail={step.closeDetail}
      mobileHeader={renderMobileHeader(null)}
    />
  );
}
