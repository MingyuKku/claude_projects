import { useState } from "react";
import { toast } from "sonner";

import {
  CreatorFullScreen,
  CreatorList,
  CreatorSelectionBar,
  CreatorToolbar,
  DEFAULT_SEARCH_SORT,
  toggleSearchSort,
  useCampaignCreatorSearch,
  useCreatorTerms,
  useMatchingCategories,
  useRowSelection,
} from "@/entities/creator";
import {
  BasicFilterPanel,
  BasicFilterSelects,
  DetailFilterPanel,
  DetailFilterSheet,
  EMPTY_COST_FILTER,
  EMPTY_DETAIL_FILTER,
  hasDetailFilter,
} from "@/features/filter-creators";
import {
  RecommendAssistantButton,
  RecommendAssistantFullScreen,
} from "@/features/recommend-creators";
import { EmptyState } from "@/shared/components/empty-state";
import { ScrollPanel } from "@/shared/components/scroll-panel";
import { MEDIA_QUERY } from "@/shared/config";
import { useTranslation } from "@/shared/i18n";
import { useMediaQuery } from "@/shared/lib";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { CreatorOverlays, useCreatorOverlays } from "@/widgets/creator-detail";

import { useSearchStepParams } from "../../model/use-search-step-params";
import { RecommendAssistantPip } from "./RecommendAssistantPip";

import type {
  CreatorListView,
  SearchSort,
  SearchSortKey,
} from "@/entities/creator";
import type {
  BasicFilterValue,
  DetailFilterValue,
} from "@/features/filter-creators";
import type { ReactNode } from "react";

type FilterPanel = "basic" | "detail" | "assistant";
type SearchTab = "all" | "bookmark";

/** TAB 시안은 사이드바 때문에 폭이 좁아 크리에이터·플랫폼·브랜드 지수만 둠. */
const TABLET_HIDDEN_COLUMNS = ["groupBuyIndex"];

/** 탐색 API는 팔로워 수로만 정렬함(REQ-14-0016). */
const SORTABLE_KEYS: readonly SearchSortKey[] = ["FOLLOWER"];

interface CreatorSearchStepProps {
  campaignIdx: number;
  userName: string;
  /** MO 서브 헤더(단계 이름). */
  mobileHeader: ReactNode;
}

// 캠페인 진행의 크리에이터 탐색(스펙 campaign/progress §2). 매칭 검색과 같은 부품에서 플랫폼 선택만 뺌.
// 즐겨찾기 탭과 캠페인 제안은 다음 MR이라 준비 중.
export function CreatorSearchStep({
  campaignIdx,
  userName,
  mobileHeader,
}: CreatorSearchStepProps) {
  const { t } = useTranslation("pages/campaign-progress");
  const { t: tCommon } = useTranslation();
  const { term } = useCreatorTerms();
  const isTabletUp = useMediaQuery(MEDIA_QUERY.tabletUp);
  const isDesktop = useMediaQuery(MEDIA_QUERY.desktop);
  const params = useSearchStepParams();
  const categoryOptions = useMatchingCategories();
  const [tab, setTab] = useState<SearchTab>("all");
  const [detailFilter, setDetailFilter] =
    useState<DetailFilterValue>(EMPTY_DETAIL_FILTER);
  const [cost, setCost] = useState(EMPTY_COST_FILTER);
  const [openPanel, setOpenPanel] = useState<FilterPanel | null>(null);
  const [sort, setSort] = useState<SearchSort>(DEFAULT_SEARCH_SORT);

  const categoryIdxs = params.categoryIdxs.filter((idx) =>
    categoryOptions.categories.some((category) => category.categoryIdx === idx),
  );
  const search = useCampaignCreatorSearch(
    campaignIdx,
    { ...detailFilter, ...cost, keyword: params.keyword, categoryIdxs, sort },
    categoryOptions.allCategoryIdx,
  );
  const list: CreatorListView = {
    ...search,
    isLoading: search.isLoading || categoryOptions.isLoading,
    isError: search.isError || categoryOptions.isError,
    reload: () => Promise.all([search.reload(), categoryOptions.reload()]),
  };

  const selection = useRowSelection(
    list.items,
    `${categoryIdxs.join(",")}:${params.keyword}:${JSON.stringify({ ...detailFilter, ...cost })}`,
  );
  const overlays = useCreatorOverlays({
    folderIdx: null,
    onReloadList: () => void list.reload(),
    onDeselect: selection.deselect,
  });
  // 캠페인 제안은 이 캠페인 하나로 보내는 전용 API가 있어 다음 MR에서 붙임. 그 전에는 매칭 검색의 제안 창을 열지 않음.
  const showComingSoon = () => toast(tCommon("status.comingSoon"));
  const stepOverlays = { ...overlays, openPropose: undefined };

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

  function handleApplyBasicFilter(next: BasicFilterValue) {
    params.selectCategories(next.categoryIdxs);
    setCost(next.cost);
    setOpenPanel(null);
  }

  const isDetailFilterFullScreen = openPanel === "detail" && !isDesktop;
  const isBasicFilterFullScreen = openPanel === "basic" && !isTabletUp;
  const isAssistantFullScreen = openPanel === "assistant" && !isDesktop;
  const isListCovered =
    (overlays.hasPanel && !isDesktop) ||
    isDetailFilterFullScreen ||
    isAssistantFullScreen ||
    isBasicFilterFullScreen;

  const creatorList = (
    <CreatorList
      list={list}
      isDesktop={isDesktop}
      emptyContent={
        <EmptyState
          type="no-search"
          title={t("search.empty.title")}
          className="flex-1 py-10"
        />
      }
      sort={sort}
      onClickSort={(key) => setSort(toggleSearchSort(sort, key))}
      sortableKeys={SORTABLE_KEYS}
      hiddenColumnIds={isDesktop ? undefined : TABLET_HIDDEN_COLUMNS}
      selectedKeys={selection.selectedKeys}
      onChangeSelected={selection.select}
      onChangeAllSelected={selection.selectAll}
      onClickBookmark={overlays.toggleBookmark}
      onClickPropose={showComingSoon}
      onClickItem={overlays.openDetail}
    />
  );

  const allTabContent = (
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
          className="-mx-4 mt-(--ds-gap-3) flex-1"
          contentClassName="flex flex-col px-4"
        >
          {creatorList}
        </ScrollPanel>
      )}
    </>
  );

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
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
            onValueChange={(value) =>
              setTab(value === "bookmark" ? "bookmark" : "all")
            }
            className="flex min-h-0 flex-1 flex-col tablet:gap-0 desktop:gap-3"
          >
            <TabsList className="mb-(--ds-gap-3) desktop:mb-0">
              <TabsTrigger value="all">{t("search.tab.all")}</TabsTrigger>
              <TabsTrigger value="bookmark">
                {t("search.tab.bookmark")}
              </TabsTrigger>
            </TabsList>
            {/* 탭과 내용을 TabsContent로 이어 탭의 aria-controls가 실제 영역을 가리키게 함. */}
            <TabsContent
              value="all"
              className="flex min-h-0 flex-col desktop:gap-3"
            >
              {allTabContent}
            </TabsContent>
            <TabsContent value="bookmark" className="flex min-h-0 flex-col">
              <EmptyState
                type="construction"
                title={tCommon("status.comingSoon")}
                className="flex-1"
              />
            </TabsContent>
          </Tabs>
          {isDesktop ? (
            <RecommendAssistantPip userName={userName} />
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
          onClickPropose={showComingSoon}
        />
      </div>
      {isDetailFilterFullScreen && (
        <CreatorFullScreen>
          <DetailFilterPanel
            value={detailFilter}
            isTabletUp={isTabletUp}
            onApply={handleApplyDetailFilter}
            onClose={() => setOpenPanel(null)}
          />
        </CreatorFullScreen>
      )}
      {isAssistantFullScreen && (
        <RecommendAssistantFullScreen
          userName={userName}
          onClose={() => setOpenPanel(null)}
        />
      )}
      {isBasicFilterFullScreen && (
        <CreatorFullScreen>
          <BasicFilterPanel
            categories={categoryOptions.categories}
            allCategoryName={categoryOptions.allCategoryName}
            value={{ platform: undefined, categoryIdxs, cost }}
            onApply={handleApplyBasicFilter}
            onClose={() => setOpenPanel(null)}
          />
        </CreatorFullScreen>
      )}
      <DetailFilterSheet
        className="w-90.5"
        isOpen={isDesktop && openPanel === "detail"}
        value={detailFilter}
        onApply={handleApplyDetailFilter}
        onClose={() => setOpenPanel(null)}
      />
      <CreatorOverlays
        overlays={stepOverlays}
        isTabletUp={isTabletUp}
        isDesktop={isDesktop}
      />
    </div>
  );
}
