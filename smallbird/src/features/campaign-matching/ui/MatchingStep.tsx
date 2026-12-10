import { useEffect, useState } from "react";
import { generatePath, useNavigate } from "react-router";

import { useRefreshCampaignDetail } from "@/entities/campaign";
import {
  PROPOSAL_STATUSES,
  useCampaignProposals,
} from "@/entities/campaign-progress";
import { CreatorSheet } from "@/entities/creator";
import { InfiniteScrollSentinel } from "@/shared/components/infinite-list";
import {
  FilterToolbar,
  ListEmptyState,
  resolveEmptyKind,
} from "@/shared/components/list-filter";
import { ScrollPanel } from "@/shared/components/scroll-panel";
import {
  SkeletonGroup,
  TableSkeleton,
} from "@/shared/components/skeleton-presets";
import { MEDIA_QUERY, ROUTES } from "@/shared/config";
import { useTranslation } from "@/shared/i18n";
import { useMediaQuery } from "@/shared/lib";
import { Skeleton } from "@/shared/ui/skeleton";

import { savePendingPayment } from "../lib/pending-payment";
import { getNextExpiryDelay } from "../lib/remaining-time";
import { useMatchingParams } from "../lib/use-matching-params";
import { useNow } from "../lib/use-now";
import { useProposalSelection } from "../lib/use-proposal-selection";
import {
  PAGE_SIZE_OPTIONS,
  SEARCH_MAX_LENGTH,
  TABLE_SKELETON_COLUMNS,
} from "../model/constants";
import { MatchingCompactToolbar } from "./MatchingCompactToolbar";
import { MatchingMetrics, MatchingNotice } from "./MatchingMetrics";
import { MatchingSelectionBar } from "./MatchingSelectionBar";
import { MatchingTabs } from "./MatchingTabs";
import { MatchingPaymentView } from "./payment/MatchingPaymentView";
import { ProposalCardList } from "./ProposalCardList";
import { ProposalDetail } from "./ProposalDetail";
import { ProposalTable } from "./ProposalTable";

import type { CampaignProposal } from "@/entities/campaign-progress";
import type {
  FilterField,
  FilterValues,
} from "@/shared/components/list-filter";
import type { ReactNode } from "react";

interface MatchingStepProps {
  campaignIdx: number;
  /** 대화의 내 메시지 이름. */
  myName: string;
  /** 종료된 캠페인: 조회만. */
  isReadOnly: boolean;
  /** MO 서브 헤더. 제목이 없으면 단계 이름(결제 화면은 "크리에이터 매칭 결제"). */
  renderMobileHeader: (actions: ReactNode, title?: string) => ReactNode;
  /** 공구형이면 결제 안내에 공구 수수료 줄. */
  isGroupBuy: boolean;
  /** 빅버드 머니 충전 화면(다른 기능이라 페이지가 넘김). */
  renderCharge: (onClose: () => void, hasBackButton: boolean) => ReactNode;
}

// 캠페인 진행의 크리에이터 매칭 목록과 결제(스펙 campaign/progress §3). 주소에 `pay`가 있으면 결제 화면.
export function MatchingStep({
  campaignIdx,
  myName,
  isReadOnly,
  renderMobileHeader,
  isGroupBuy,
  renderCharge,
}: MatchingStepProps) {
  const { t } = useTranslation("features/campaign-matching");
  const isDesktop = useMediaQuery(MEDIA_QUERY.desktop);
  const isTabletUp = useMediaQuery(MEDIA_QUERY.tabletUp);
  // 연 줄. 목록을 다시 읽으면 새 값으로 바꿔 보이고, 필터로 목록에서 빠져도 창은 그대로 둠.
  const [opened, setOpened] = useState<CampaignProposal | null>(null);
  // 닫는 동안(드로어 애니메이션) 내용이 비지 않게 연 줄은 남기고 열림만 끔.
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const params = useMatchingParams();
  const navigate = useNavigate();
  const { list, error, mutate } = useCampaignProposals({
    campaignIdx,
    status: params.status,
    keyword: params.keyword,
  });
  const refreshCampaignDetail = useRefreshCampaignDetail(campaignIdx);
  const now = useNow();

  const items = list?.items ?? [];
  // 목록 API가 전체를 주므로 받은 목록을 "N개 보기"만큼씩 늘려 보임(무한 스크롤).
  // 검색어·상태·개수가 바뀌면 처음 N개로 돌아감.
  const resetKey = `${params.pageSize}|${params.keyword}|${params.status}`;
  const [shown, setShown] = useState({ key: resetKey, count: 0 });
  const shownCount = shown.key === resetKey ? shown.count : params.pageSize;
  const visible = items.slice(0, Math.max(shownCount, params.pageSize));
  const hasMore = items.length > visible.length;
  const showMore = () =>
    setShown({ key: resetKey, count: visible.length + params.pageSize });
  const selection = useProposalSelection(visible, items);
  const detailProposal =
    opened &&
    (items.find((item) => item.proposalIdx === opened.proposalIdx) ?? opened);

  // 보이는 줄 중 가장 먼저 끝나는 기한이 지나면 목록을 다시 읽음(만료·자동 상태 변경 반영).
  const nextExpiry = getNextExpiryDelay(
    visible.map((p) => p.responseDeadline),
    now,
  );
  useEffect(() => {
    if (nextExpiry === null) return;
    const timer = setTimeout(() => void mutate(), nextExpiry + 1000);
    return () => clearTimeout(timer);
  }, [nextExpiry, mutate]);
  // 결제 화면은 목록 조회와 상관없이 엶(목록 오류에 막히지 않게).
  if (params.pay.length > 0) {
    const [firstProposalIdx] = params.pay;
    return (
      <MatchingPaymentView
        key={params.pay.join(",")}
        proposalIdxList={params.pay}
        isGroupBuy={isGroupBuy}
        isReadOnly={isReadOnly}
        renderMobileHeader={renderMobileHeader}
        renderCharge={renderCharge}
        onBeforeCharge={() =>
          savePendingPayment(campaignIdx, params.pay, {
            isFromChat: params.isFromChat,
          })
        }
        onClose={(isPaid) => {
          params.setPay([]);
          if (isPaid) {
            selection.clear();
            void mutate();
            refreshCampaignDetail();
          }
        }}
        onReturnToChat={
          params.isFromChat
            ? () => {
                void mutate();
                refreshCampaignDetail();
                void navigate(
                  generatePath(ROUTES.creatorChatRoom, {
                    proposalIdx: String(firstProposalIdx),
                  }),
                );
              }
            : undefined
        }
      />
    );
  }
  // 이미 받은 목록이 있으면 백그라운드 재조회 실패는 화면을 지우지 않음(SWR가 이전 값을 유지).
  if (error && !list) throw error;

  const statusOptions = PROPOSAL_STATUSES.map((status) => ({
    value: status,
    label: t(`status.${status}`),
  }));
  const fields: FilterField[] = [
    {
      type: "select",
      id: "status",
      label: t("filter.status"),
      placeholder: t("filter.status"),
      width: 120,
      options: statusOptions,
    },
  ];
  const filterValues: FilterValues = params.status
    ? { status: params.status }
    : {};
  const openPayment = (proposalIdxList: number[]) => {
    setIsDetailOpen(false);
    params.setPay(proposalIdxList);
  };
  const actions = {
    onOpenDetail: (proposal: CampaignProposal) => {
      setOpened(proposal);
      setIsDetailOpen(true);
    },
    onPay: (proposal: CampaignProposal) => openPayment([proposal.proposalIdx]),
    isReadOnly,
  };
  const emptyContent =
    list && items.length === 0 ? (
      <ListEmptyState
        kind={resolveEmptyKind(params.keyword, params.status !== null)}
        keyword={params.keyword}
        noneTitle={t("list.empty")}
      />
    ) : undefined;
  const selectedCount = selection.selectedIdxList.length;
  const detail = detailProposal && (
    <ProposalDetail
      key={detailProposal.proposalIdx}
      campaignIdx={campaignIdx}
      proposal={detailProposal}
      myName={myName}
      isReadOnly={isReadOnly}
      layout={isDesktop ? "desktop" : isTabletUp ? "tablet" : "mobile"}
      onClose={() => setIsDetailOpen(false)}
      onChanged={() => void mutate()}
      onPayNow={() => openPayment([detailProposal.proposalIdx])}
    />
  );

  // TAB·MO 상세는 목록 자리를 덮는 전체 화면(단계 헤더도 가림).
  if (detail && isDetailOpen && !isDesktop) {
    return <div className="flex min-h-0 flex-1 flex-col">{detail}</div>;
  }

  const listBody = !list ? (
    <SkeletonGroup>
      {isDesktop ? (
        <TableSkeleton
          size="xs"
          rowCount={params.pageSize}
          columnClassNames={TABLE_SKELETON_COLUMNS}
        />
      ) : (
        <Skeleton className="h-87 rounded-lg" />
      )}
    </SkeletonGroup>
  ) : isDesktop ? (
    <ProposalTable
      proposals={visible}
      selection={selection}
      now={now}
      emptyContent={emptyContent}
      {...actions}
    />
  ) : (
    (emptyContent ?? (
      <ProposalCardList
        proposals={visible}
        selection={selection}
        now={now}
        {...actions}
      />
    ))
  );
  const loadMore = hasMore && (
    <InfiniteScrollSentinel key={visible.length} onReach={showMore} />
  );
  const refresh = () => {
    params.reset();
    void mutate();
  };
  const pageSizeSelect = {
    value: params.pageSize,
    options: PAGE_SIZE_OPTIONS,
    onChange: params.setPageSize,
  };
  const selectionBar = (
    <MatchingSelectionBar
      count={selectedCount}
      isDisabled={isReadOnly || selectedCount === 0}
      onClickPay={() => openPayment(selection.selectedIdxList)}
    />
  );

  // TAB·MO는 "제안 현황 / 크리에이터 리스트" 탭으로 나눔(시안). 선택 바는 리스트 탭에서만.
  if (!isDesktop) {
    const isListTab = params.tab === "list";
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        {renderMobileHeader(null)}
        <ScrollPanel
          className="flex-1"
          contentClassName="flex flex-col gap-5 px-5 pt-1 pb-5 tablet:p-5"
        >
          <h2 className="hidden ds-text-base-none-semibold tablet:block">
            {t("title")}
          </h2>
          {!isListTab && <MatchingNotice />}
          <MatchingTabs value={params.tab} onChange={params.setTab} />
          {isListTab ? (
            <section className="flex flex-col gap-3">
              <MatchingCompactToolbar
                params={params}
                statusOptions={statusOptions}
                pageSize={pageSizeSelect}
                onRefresh={refresh}
              />
              {listBody}
              {loadMore}
            </section>
          ) : (
            <MatchingMetrics counts={list?.counts} isCountsOnly />
          )}
        </ScrollPanel>
        {isListTab && selectionBar}
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {renderMobileHeader(null)}
      <ScrollPanel
        className="flex-1"
        contentClassName="flex flex-col ds-gap-6 px-4 pt-1 pb-5 tablet:ds-p-5"
      >
        <section className="flex flex-col ds-gap-4">
          <h2 className="hidden ds-text-base-none-semibold tablet:block">
            {t("title")}
          </h2>
          <MatchingMetrics counts={list?.counts} />
        </section>
        <section className="flex flex-col gap-5">
          <div className="flex flex-col gap-3">
            <FilterToolbar
              fields={fields}
              values={filterValues}
              onChangeValues={(values) => params.setStatus(values.status ?? "")}
              onApplyFromDialog={(values) =>
                params.setStatus(values.status ?? "")
              }
              onRefresh={refresh}
              isSearchInline
              search={{
                keyword: params.keyword,
                onSubmit: params.setKeyword,
                maxLength: SEARCH_MAX_LENGTH,
              }}
              pageSize={pageSizeSelect}
            />
            {listBody}
          </div>
          {loadMore}
        </section>
      </ScrollPanel>
      {selectionBar}
      <CreatorSheet
        isOpen={isDetailOpen}
        title={t("detail.title")}
        onClose={() => setIsDetailOpen(false)}
        className="w-202.5"
      >
        {detail}
      </CreatorSheet>
    </div>
  );
}
