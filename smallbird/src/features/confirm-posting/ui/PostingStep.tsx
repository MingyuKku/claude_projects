import { useState } from "react";
import { useSearchParams } from "react-router";

import { useRefreshCampaignDetail } from "@/entities/campaign";
import {
  isPostingStatus,
  POSTING_STATUSES,
  usePostingConfirms,
} from "@/entities/campaign-progress";
import { CreatorSheet, LoadError } from "@/entities/creator";
import {
  ListEmptyState,
  resolveEmptyKind,
} from "@/shared/components/list-filter";
import {
  ProgressList,
  ProgressListToolbar,
  useProgressListParams,
} from "@/shared/components/progress-list";
import { ScrollPanel } from "@/shared/components/scroll-panel";
import {
  SkeletonGroup,
  TableSkeleton,
} from "@/shared/components/skeleton-presets";
import { MEDIA_QUERY } from "@/shared/config";
import { useTranslation } from "@/shared/i18n";
import { useMediaQuery } from "@/shared/lib";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";

import { TAB_QUERY, TABLE_SKELETON_COLUMNS } from "../model/constants";
import { PostingInquiry } from "./PostingInquiry";
import { PostingListFooter } from "./PostingListFooter";
import { PostingRowActions } from "./PostingRowActions";
import { PostingFooter, PostingMetrics } from "./PostingSummary";
import { usePostingApprove } from "./use-posting-approve";
import { usePostingColumns } from "./use-posting-columns";
import { useRestoreScroll } from "./use-restore-scroll";

import type { RenderCreatorInfo } from "./PostingInquiry";
import type { PostingRow } from "@/entities/campaign-progress";
import type { ReactNode } from "react";

interface PostingStepProps {
  campaignIdx: number;
  isReadOnly: boolean;
  renderMobileHeader: (actions: ReactNode) => ReactNode;
  /** 문의 대화(5단계 원고 대화와 같은 통합 채팅, 페이지가 넘김). */
  renderConversation: (
    row: PostingRow & { manuscriptMapId: number },
    layout: "desktop" | "tablet" | "mobile",
  ) => ReactNode;
  /** 문의 드로어의 크리에이터 정보 패널. */
  renderCreatorInfo: RenderCreatorInfo;
  /** 캠페인 결과 단계로 이동. */
  onOpenResult: () => void;
}

// 캠페인 진행 6단계 포스팅 확인(스펙 campaign/progress §6).
export function PostingStep({
  campaignIdx,
  isReadOnly,
  renderMobileHeader,
  renderConversation,
  renderCreatorInfo,
  onOpenResult,
}: PostingStepProps) {
  const { t } = useTranslation("features/confirm-posting");
  const isDesktop = useMediaQuery(MEDIA_QUERY.desktop);
  const isTabletUp = useMediaQuery(MEDIA_QUERY.tabletUp);
  const layout = isDesktop ? "desktop" : isTabletUp ? "tablet" : "mobile";
  const params = useProgressListParams(isPostingStatus);
  const [searchParams, setSearchParams] = useSearchParams();
  const isListTab = searchParams.get(TAB_QUERY) === "list";
  const refreshCampaignDetail = useRefreshCampaignDetail(campaignIdx);
  const postings = usePostingConfirms({
    campaignIdx,
    keyword: params.keyword,
    status: params.status,
    pageSize: params.pageSize,
    onLoaded: refreshCampaignDetail,
  });
  const columns = usePostingColumns();
  // 연 줄. 승인 뒤 다시 읽은 상태를 쓰도록 목록에서 다시 찾고, 빠졌으면 연 때 값.
  const [opened, setOpened] = useState<PostingRow | null>(null);
  const inquiry =
    opened &&
    (postings.rows.find((row) => row.userIdx === opened.userIdx) ?? opened);
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);

  // 승인한(또는 409로 이미 승인된) 포스팅. 다시 읽기 전이나 목록에서 빠져도 버튼을 바로 끔(되돌릴 수 없음).
  const [approvedMapIdxs, setApprovedMapIdxs] = useState<ReadonlySet<number>>(
    () => new Set(),
  );
  const { requestApprove, dialog } = usePostingApprove(
    campaignIdx,
    () => void postings.reload(),
    (row) => {
      const mapIdx = row.postingMapIdx;
      if (mapIdx !== null)
        setApprovedMapIdxs((prev) => new Set(prev).add(mapIdx));
    },
  );
  const canApprove = (row: PostingRow) =>
    !isReadOnly &&
    row.status === "REGISTERED" &&
    row.postingMapIdx !== null &&
    !approvedMapIdxs.has(row.postingMapIdx);
  const openPosting = (row: PostingRow) => {
    if (row.postingUrl)
      window.open(row.postingUrl, "_blank", "noopener,noreferrer");
  };
  // TAB·MO는 문의가 목록 자리를 대신 그려, 닫고 돌아오면 보던 위치를 되돌림.
  const { restoreScroll, saveScroll } = useRestoreScroll();
  const openInquiry = (row: PostingRow) => {
    saveScroll();
    setOpened(row);
    setIsInquiryOpen(true);
  };

  const approveButton = (row: PostingRow, size: "sm" | "xs") => (
    <Button
      variant="outline"
      size={size}
      disabled={!canApprove(row)}
      onClick={() => requestApprove(row)}
    >
      {t("approve.action")}
    </Button>
  );

  const listFooter = (
    <PostingListFooter
      loadedCount={postings.rows.length}
      hasMore={postings.hasMore}
      isLoadingMore={postings.isLoadingMore}
      isLoadMoreError={postings.isLoadMoreError}
      onLoadMore={postings.loadMore}
      onRetry={() => void postings.reload()}
    />
  );
  // 0건이면 목록 아래의 다시 시도 자리가 없어 실패를 본문에서 알림.
  const isListFailed =
    postings.isError ||
    (postings.isLoadMoreError && postings.rows.length === 0);
  const body = isListFailed ? (
    <LoadError onClickRetry={() => void postings.reload()} />
  ) : !postings.hasData ? (
    <SkeletonGroup>
      {isDesktop ? (
        <TableSkeleton
          size="xs"
          rowCount={params.pageSize}
          columnClassNames={TABLE_SKELETON_COLUMNS}
        />
      ) : (
        <Skeleton className="h-75 rounded-lg" />
      )}
    </SkeletonGroup>
  ) : postings.rows.length === 0 ? (
    <ListEmptyState
      kind={resolveEmptyKind(params.keyword, params.status !== null)}
      keyword={params.keyword}
      noneTitle={t("list.empty")}
    />
  ) : (
    <ProgressList
      rows={postings.rows}
      getKey={(row) => row.userIdx}
      columns={columns}
      detailHeader={t("column.posting")}
      isDesktop={isDesktop}
      label={t("list.label")}
      isTableScrollable
      listFooter={listFooter}
      onOpenDetail={openInquiry}
      profileClassName="w-42"
      detailClassName="w-27"
      renderDetail={(row, isTable) =>
        isTable ? (
          <PostingRowActions
            row={row}
            onOpenPosting={() => openPosting(row)}
            onOpenInquiry={() => openInquiry(row)}
          />
        ) : (
          <div className="flex items-center gap-2">
            <PostingRowActions
              row={row}
              onOpenPosting={() => openPosting(row)}
              onOpenInquiry={() => openInquiry(row)}
            />
            {approveButton(row, "sm")}
          </div>
        )
      }
      trailingColumns={[
        {
          id: "approve",
          header: "",
          className: "w-23",
          isCentered: true,
          render: (row) => approveButton(row, "sm"),
        },
      ]}
    />
  );
  const metrics = (
    <PostingMetrics counts={postings.isError ? null : postings.counts} />
  );
  const toolbar = (
    <ProgressListToolbar
      layout={layout}
      params={params}
      statusLabel={t("filter.status")}
      statusOptions={POSTING_STATUSES.map((status) => ({
        value: status,
        label: t(`status.${status}`),
      }))}
      onRefresh={() => {
        params.reset();
        void postings.reload();
      }}
      isPageSizeHidden
      className="gap-3"
    />
  );
  const footer = (
    <PostingFooter isDesktop={isDesktop} onOpenResult={onOpenResult} />
  );
  const inquiryView = inquiry && (
    <PostingInquiry
      row={inquiry}
      layout={layout}
      canApprove={canApprove(inquiry)}
      renderConversation={renderConversation}
      renderCreatorInfo={renderCreatorInfo}
      onOpenPosting={() => openPosting(inquiry)}
      onApprove={() => requestApprove(inquiry)}
      onClose={() => setIsInquiryOpen(false)}
    />
  );

  if (inquiryView && isInquiryOpen && !isDesktop) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        {inquiryView}
        {dialog}
      </div>
    );
  }

  const content =
    layout === "mobile" ? (
      <>
        <Tabs
          value={isListTab ? "list" : "status"}
          onValueChange={(next) =>
            setSearchParams((prev) => {
              const nextParams = new URLSearchParams(prev);
              if (next === "list") nextParams.set(TAB_QUERY, "list");
              else nextParams.delete(TAB_QUERY);
              return nextParams;
            })
          }
        >
          <TabsList variant="line" className="w-full justify-start">
            <TabsTrigger value="status" className="flex-none">
              {t("tab.status")}
            </TabsTrigger>
            <TabsTrigger value="list" className="flex-none">
              {t("tab.list")}
            </TabsTrigger>
          </TabsList>
        </Tabs>
        {isListTab ? (
          <section className="flex flex-col gap-3">
            {toolbar}
            {body}
          </section>
        ) : (
          metrics
        )}
      </>
    ) : (
      <>
        <h2 className="ds-text-base-none-semibold">{t("title")}</h2>
        {metrics}
        {/* PC 시안: 집계 카드와 검색 줄 사이 24(본문 간격 16 + 8). */}
        <section className="flex flex-col gap-3 desktop:mt-2 desktop:min-h-75 desktop:flex-1">
          {toolbar}
          {body}
        </section>
      </>
    );

  return (
    <div ref={restoreScroll} className="flex min-h-0 flex-1 flex-col">
      {renderMobileHeader(null)}
      <ScrollPanel
        className="flex-1 desktop:[&>[data-slot=scroll-area-viewport]>div]:h-full"
        contentClassName="flex flex-col gap-4 px-5 pt-1 pb-5 tablet:gap-5 tablet:p-5 desktop:min-h-0 desktop:gap-4"
      >
        {content}
      </ScrollPanel>
      {footer}
      {isDesktop && (
        <CreatorSheet
          isOpen={isInquiryOpen}
          title={t("inquiry.title")}
          onClose={() => setIsInquiryOpen(false)}
          className="w-202.5"
        >
          {inquiryView}
        </CreatorSheet>
      )}
      {dialog}
    </div>
  );
}
