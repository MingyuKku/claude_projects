import { useState } from "react";

import {
  CreatorList,
  CreatorSelectionBar,
  CreatorToolbar,
  DEFAULT_SEARCH_SORT,
  toggleSearchSort,
  useCreatorTerms,
  useMatchingCategories,
  useRowSelection,
} from "@/entities/creator";
import {
  allowEndedCampaign,
  limitCreatorList,
  useCreatorAccess,
} from "@/features/creator-access";
import {
  BasicFilterSelects,
  EMPTY_COST_FILTER,
  EMPTY_DETAIL_FILTER,
  hasDetailFilter,
} from "@/features/filter-creators";
import { RecommendAssistantButton } from "@/features/recommend-creators";
import { EmptyState } from "@/shared/components/empty-state";
import { ScrollPanel } from "@/shared/components/scroll-panel";
import { MEDIA_QUERY } from "@/shared/config";
import { useTranslation } from "@/shared/i18n";
import { useMediaQuery } from "@/shared/lib";
import { Tabs, TabsContent } from "@/shared/ui/tabs";
import { CreatorOverlays, useCreatorOverlays } from "@/widgets/creator-detail";

import { useSearchStepList } from "../../model/use-search-step-list";
import { useSearchStepParams } from "../../model/use-search-step-params";
import { useSelectedFolder } from "../../model/use-selected-folder";
import { RecommendAssistantPip } from "./RecommendAssistantPip";
import { isPanelFullScreen, SearchStepPanels } from "./SearchStepPanels";
import { SearchTabBar } from "./SearchTabBar";

import type { SearchStepPanel } from "./SearchStepPanels";
import type {
  GroupBuyMetricSet,
  SearchSort,
  SearchSortKey,
} from "@/entities/creator";
import type { SessionViewModel } from "@/entities/session";
import type {
  BasicFilterValue,
  DetailFilterValue,
} from "@/features/filter-creators";
import type { ProposalCampaignSummary } from "@/features/propose-campaign";
import type { ReactNode } from "react";

type SearchTab = "all" | "bookmark";

// TAB은 사이드바 때문에 폭이 좁아 지수를 하나만 둠(공구형은 공구 지수).
const TABLET_HIDDEN_COLUMNS = {
  brand: ["groupBuyIndex"],
  groupBuy: ["brandIndex"],
};

/** 탐색 API는 팔로워 수로만 정렬함(REQ-14-0016). */
const SORTABLE_KEYS: readonly SearchSortKey[] = ["FOLLOWER"];

interface CreatorSearchStepProps {
  campaignIdx: number;
  session: SessionViewModel;
  /** 후속 처리 기간부터: 신규 제안만 막음(제안 비활성). */
  isReadOnly: boolean;
  /** 최종 종료: 이용 등급과 관계없이 탐색·즐겨찾기만 열고 제안은 막음. */
  isFinalEnded: boolean;
  /** MO 서브 헤더(단계 이름). */
  mobileHeader: ReactNode;
  /** 즐겨찾기 탭을 캠페인 플랫폼으로 거름(매칭 platformIdx). */
  bookmarkPlatformIdx?: number;
  /** 공구형 캠페인만. 캠페인 플랫폼에 맞는 표 칸. */
  groupBuyMetrics?: GroupBuyMetricSet;
  /** 공구형 캠페인만. 제안 창의 캠페인 기본 정보. */
  proposalCampaignSummary?: ProposalCampaignSummary;
}

// 캠페인 진행의 크리에이터 탐색(스펙 campaign/progress §2). 매칭 검색과 같은 부품에서 플랫폼 선택만 뺌.
// 즐겨찾기 탭은 매칭 관리와 같은 bookmark API에 폴더 칩. 두 탭은 검색어·필터를 함께 씀. 캠페인 제안은 이 캠페인 하나로 고정.
export function CreatorSearchStep({
  campaignIdx,
  session,
  isReadOnly,
  isFinalEnded,
  mobileHeader,
  bookmarkPlatformIdx,
  groupBuyMetrics,
  proposalCampaignSummary,
}: CreatorSearchStepProps) {
  const { t } = useTranslation("pages/campaign-progress");
  const { term } = useCreatorTerms();
  const isTabletUp = useMediaQuery(MEDIA_QUERY.tabletUp);
  const isDesktop = useMediaQuery(MEDIA_QUERY.desktop);
  const params = useSearchStepParams();
  const categoryOptions = useMatchingCategories();
  const [selectedTab, setSelectedTab] = useState<SearchTab>("all");
  const [folderIdx, setFolderIdx] = useSelectedFolder();
  const memberAccess = useCreatorAccess(session);
  const access = isFinalEnded ? allowEndedCampaign(memberAccess) : memberAccess;
  // 등급이 늦게 정해져 즐겨찾기를 막게 되면 눌러 둔 탭도 전체로 돌아옴.
  const tab: SearchTab =
    selectedTab === "bookmark" && access.canBookmark ? "bookmark" : "all";
  const isBookmarkTab = tab === "bookmark";
  const [detailFilter, setDetailFilter] =
    useState<DetailFilterValue>(EMPTY_DETAIL_FILTER);
  const [cost, setCost] = useState(EMPTY_COST_FILTER);
  const [openPanel, setOpenPanel] = useState<SearchStepPanel | null>(null);
  const [sort, setSort] = useState<SearchSort>(DEFAULT_SEARCH_SORT);

  const categoryIdxs = params.categoryIdxs.filter((idx) =>
    categoryOptions.categories.some((category) => category.categoryIdx === idx),
  );
  const list = limitCreatorList(
    useSearchStepList({
      campaignIdx,
      isBookmarkTab,
      folderIdx,
      bookmarkPlatformIdx,
      filters: {
        ...detailFilter,
        ...cost,
        keyword: params.keyword,
        categoryIdxs,
      },
      sort,
      categoryOptions,
    }),
    access,
  );

  const selection = useRowSelection(
    list.items,
    `${tab}:${folderIdx ?? "all"}:${categoryIdxs.join(",")}:${params.keyword}:${JSON.stringify({ ...detailFilter, ...cost })}`,
  );
  const overlays = useCreatorOverlays({
    access,
    // 종료 캠페인(후속 처리 기간부터)은 신규 제안을 막음.
    isProposalEnabled: !isReadOnly,
    // 즐겨찾기 탭에서 폴더를 골랐으면 해제는 그 폴더에서만.
    folderIdx: isBookmarkTab ? folderIdx : null,
    onReloadList: () => void list.reload(),
    onDeselect: selection.deselect,
  });
  // 종료 캠페인은 openPropose가 없어 버튼이 꺼짐.
  const { openPropose } = overlays;

  function handleClickRefresh() {
    const hasScreenFilter =
      hasDetailFilter(detailFilter) ||
      Boolean(cost.aiPredictedCost ?? cost.desiredCost);
    if (!params.hasConditions && !hasScreenFilter) {
      void list.reload();
      return;
    }
    params.resetConditions();
    setDetailFilter(EMPTY_DETAIL_FILTER);
    setCost(EMPTY_COST_FILTER);
  }

  function handleApplyDetailFilter(next: DetailFilterValue) {
    setDetailFilter(next);
    setOpenPanel(null);
  }

  function handleFoldersSaved() {
    setOpenPanel(null);
    void list.reload();
  }

  function handleApplyBasicFilter(next: BasicFilterValue) {
    params.selectCategories(next.categoryIdxs);
    setCost(next.cost);
    setOpenPanel(null);
  }

  const isListCovered =
    (overlays.hasPanel && !isDesktop) ||
    isPanelFullScreen(openPanel, isTabletUp, isDesktop);

  const creatorList = (
    <CreatorList
      list={list}
      isDesktop={isDesktop}
      emptyContent={
        <EmptyState
          type="no-search"
          title={t(
            isBookmarkTab ? "search.empty.bookmark" : "search.empty.title",
          )}
          className="flex-1 py-10"
        />
      }
      // 즐겨찾기 API는 정렬을 받지 않아 전체 탭만 정렬함.
      sort={isBookmarkTab ? undefined : sort}
      onClickSort={
        isBookmarkTab
          ? undefined
          : (key) => setSort(toggleSearchSort(sort, key))
      }
      sortableKeys={isBookmarkTab ? undefined : SORTABLE_KEYS}
      groupBuyMetrics={groupBuyMetrics}
      cardLayout="progress"
      hiddenColumnIds={
        isDesktop
          ? undefined
          : TABLET_HIDDEN_COLUMNS[groupBuyMetrics ? "groupBuy" : "brand"]
      }
      selectedKeys={selection.selectedKeys}
      onChangeSelected={selection.select}
      onChangeAllSelected={selection.selectAll}
      // 즐겨찾기 탭의 줄은 모두 저장된 크리에이터라 해제만 하고, 고른 폴더에서만 뺌(매칭 관리와 같음).
      onClickBookmark={
        isBookmarkTab
          ? (creator) => overlays.openRemove([creator])
          : overlays.toggleBookmark
      }
      onClickPropose={openPropose && ((creator) => openPropose([creator]))}
      onClickItem={overlays.openDetail}
    />
  );

  const listArea = (
    <>
      <CreatorToolbar
        isTabletUp={isTabletUp}
        isDesktop={isDesktop}
        keyword={params.keyword}
        onSubmitKeyword={params.submitKeyword}
        onClickRefresh={handleClickRefresh}
        onClickBasicFilter={
          categoryOptions.isLoading ? undefined : () => setOpenPanel("basic")
        }
        onClickDetailFilter={() => setOpenPanel("detail")}
        isTabletActionsOnSearchRow
        hasWideMobileGap
        filterSelects={
          <BasicFilterSelects
            categories={categoryOptions.categories}
            categoryIdxs={categoryIdxs}
            allCategoryName={categoryOptions.allCategoryName}
            isDisabled={categoryOptions.isLoading}
            onChangeCategoryIdxs={params.selectCategories}
            cost={cost}
            onChangeCost={setCost}
          />
        }
      />
      {isDesktop && creatorList}
      {/* TAB은 표가 스스로 스크롤해 머리글을 고정함. */}
      {isTabletUp && !isDesktop && (
        <div className="mt-(--ds-gap-3) flex min-h-0 flex-1 flex-col">
          {creatorList}
        </div>
      )}
      {!isTabletUp && (
        // 스크롤바가 화면 끝에 오도록 본문 좌우 여백까지 넓힘.
        <ScrollPanel
          className="-mx-4 mt-3 flex-1"
          contentClassName="flex flex-col px-4"
        >
          {creatorList}
        </ScrollPanel>
      )}
    </>
  );

  return (
    <div data-flush-screen className="relative flex min-h-0 flex-1 flex-col">
      {mobileHeader}
      <div
        className="flex min-h-0 flex-1 flex-col ds-gap-5 px-4 pb-4 tablet:ds-p-5"
        inert={isListCovered}
      >
        <section className="relative flex min-h-0 flex-1 flex-col ds-gap-4 tablet:gap-5 desktop:ds-gap-4">
          <h2 className="hidden ds-text-base-none-semibold tablet:block">
            {t("step.search")}
          </h2>
          <Tabs
            value={tab}
            onValueChange={(value) => {
              if (value === "bookmark" && !access.canBookmark) {
                overlays.openAccessAlert();
                return;
              }
              setSelectedTab(value === "bookmark" ? "bookmark" : "all");
            }}
            className="flex min-h-0 flex-1 flex-col tablet:gap-0 desktop:gap-3"
          >
            <SearchTabBar
              isBookmarkTab={isBookmarkTab}
              selectedFolderIdx={folderIdx}
              onSelectFolder={setFolderIdx}
              onClickSettings={() => setOpenPanel("folders")}
            />
            {/* 탭과 내용을 TabsContent로 이어 탭의 aria-controls가 실제 영역을 가리키게 함. */}
            <TabsContent
              value="all"
              className="flex min-h-0 flex-col desktop:gap-3"
            >
              {listArea}
            </TabsContent>
            <TabsContent
              value="bookmark"
              className="flex min-h-0 flex-col desktop:gap-3"
            >
              {listArea}
            </TabsContent>
          </Tabs>
          {isDesktop ? (
            <RecommendAssistantPip userName={session.displayName} />
          ) : (
            <RecommendAssistantButton
              // TAB 시안은 왼쪽 사이드바 아래에 둠(목록 아래 선택 바를 가리지 않게).
              className={
                isTabletUp
                  ? "tablet:fixed tablet:bottom-5 tablet:left-4"
                  : undefined
              }
              onClick={() => setOpenPanel("assistant")}
            />
          )}
        </section>
        <CreatorSelectionBar
          isTabletUp={isTabletUp}
          selectedCount={selection.selectedItems.length}
          firstActionLabel={term("saveBookmark")}
          onClickFirstAction={() => overlays.openSave(selection.selectedItems)}
          onClickRemove={() => overlays.openRemove(selection.selectedItems)}
          onClickPropose={
            openPropose && (() => openPropose(selection.selectedItems))
          }
        />
      </div>
      <SearchStepPanels
        openPanel={openPanel}
        isTabletUp={isTabletUp}
        isDesktop={isDesktop}
        userName={session.displayName}
        categories={categoryOptions.categories}
        allCategoryName={categoryOptions.allCategoryName}
        categoryIdxs={categoryIdxs}
        cost={cost}
        detailFilter={detailFilter}
        onApplyBasicFilter={handleApplyBasicFilter}
        onApplyDetailFilter={handleApplyDetailFilter}
        onFoldersSaved={handleFoldersSaved}
        onFoldersSaveFailed={() => void list.reload()}
        onClose={() => setOpenPanel(null)}
      />
      <CreatorOverlays
        overlays={overlays}
        proposalCampaignIdx={campaignIdx}
        proposalCampaignSummary={proposalCampaignSummary}
        proposalPlatformIdx={bookmarkPlatformIdx}
        isGroupBuyCampaign={groupBuyMetrics !== undefined}
        isTabletUp={isTabletUp}
        isDesktop={isDesktop}
      />
    </div>
  );
}
