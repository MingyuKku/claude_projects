import {
  VISIT_STATUSES,
  isVisitStatus,
  useVisits,
} from "@/entities/campaign-progress";
import { toMatchingPlatform } from "@/entities/platform";
import { PlatformIcon } from "@/shared/components/platform-icon";
import {
  ProgressList,
  ProgressListToolbar,
  useProgressListParams,
} from "@/shared/components/progress-list";
import { useTranslation } from "@/shared/i18n";

import { formatDateTimeOrDash, formatScheduleOrDash } from "../lib/format";
import { useStepLayout } from "../lib/use-step-layout";
import { FulfillmentLayout } from "./FulfillmentLayout";
import { FulfillmentStatusBadge } from "./FulfillmentStatusBadge";
import { ProductCell } from "./ProductCell";
import { VisitDetailPanel } from "./VisitDetailPanel";

import type { VisitRow } from "@/entities/campaign-progress";
import type { ProgressListColumn } from "@/shared/components/progress-list";
import type { ReactNode } from "react";

interface VisitStepProps {
  campaignIdx: number;
  /** PICK형 브랜드형은 수량·제품 옵션이 없어 칸을 뺌. */
  hasQuantity: boolean;
  renderMobileHeader: (actions: ReactNode) => ReactNode;
}

// 4단계 매장 방문 관리(조회만). 기록이 없는 매칭 건도 방문 예정으로 옴.
export function VisitStep({
  campaignIdx,
  hasQuantity,
  renderMobileHeader,
}: VisitStepProps) {
  const { t } = useTranslation("features/campaign-fulfillment");
  const params = useProgressListParams(isVisitStatus);
  const step = useStepLayout();
  const { page, error, mutate } = useVisits({
    campaignIdx,
    keyword: params.keyword,
    status: params.status,
    offset: (params.page - 1) * params.pageSize,
    limit: params.pageSize,
  });

  const columns: ProgressListColumn<VisitRow>[] = [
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
      header: t("column.product"),
      className: "w-73",
      render: (row) => (
        <ProductCell
          name={row.productName}
          option={hasQuantity ? row.productOption : null}
        />
      ),
    },
    ...(hasQuantity
      ? [
          {
            id: "quantity",
            header: t("column.quantity"),
            className: "w-30",
            render: (row: VisitRow) => row.quantity ?? "-",
          },
        ]
      : []),
    {
      id: "visitedAt",
      header: t("column.visitedAt"),
      className: "w-45",
      // 방문 전에는 예정일을 보임(시안은 예정 줄에도 날짜가 있음).
      render: (row) =>
        row.visitedAt
          ? formatDateTimeOrDash(row.visitedAt)
          : formatScheduleOrDash(row.scheduledDate),
    },
    {
      id: "status",
      header: t("column.visitStatus"),
      className: "w-26",
      isCentered: true,
      render: (row) => (
        <FulfillmentStatusBadge status={row.status} rawStatus={row.rawStatus} />
      ),
    },
  ];

  const detail = step.openedIdx !== null && (
    <VisitDetailPanel
      key={step.detailKey}
      campaignIdx={campaignIdx}
      proposalIdx={step.openedIdx}
      onClose={step.closeDetail}
    />
  );

  // 첫 조회 실패는 매칭 단계처럼 에러 경계로 넘김(스켈레톤만 남지 않게).
  if (error && !page) throw error;

  return (
    <FulfillmentLayout
      isLoadFailed={Boolean(error)}
      onRetry={() => void mutate()}
      title={t("visit.title")}
      layout={step.layout}
      params={params}
      toolbar={
        <ProgressListToolbar
          layout={step.layout}
          params={params}
          statusLabel={t("filter.visitStatus")}
          statusOptions={VISIT_STATUSES.map((status) => ({
            value: status,
            label: t(`status.${status}`),
          }))}
          // 조건이 있으면 지우기만 함(바뀐 조건으로 새로 읽음). 조건이 없을 때만 지금 목록을 다시 읽음.
          onRefresh={() => {
            if (params.keyword || params.status || params.page > 1)
              params.reset();
            else void mutate();
          }}
        />
      }
      rowCount={page?.items.length}
      hasMore={page?.hasMore ?? false}
      list={
        <ProgressList
          rows={page?.items ?? []}
          getKey={(row) => row.proposalIdx}
          columns={columns}
          detailHeader={t("column.visitDetail")}
          isDesktop={step.isDesktop}
          label={t("visit.listLabel")}
          onOpenDetail={(row) => step.openDetail(row.proposalIdx)}
        />
      }
      emptyTitle={t("visit.empty")}
      detail={detail || null}
      isDetailOpen={step.isDetailOpen}
      detailTitle={t("visit.detail.title")}
      onCloseDetail={step.closeDetail}
      mobileHeader={renderMobileHeader(null)}
    />
  );
}
