import { SquareArrowOutUpRight, Star } from "lucide-react";
import { useState } from "react";

import { useCreatorPerformances } from "@/entities/campaign-progress";
import { CreatorFullScreen, CreatorSheet, LoadError } from "@/entities/creator";
import {
  ListEmptyState,
  ListPagination,
  ListSearch,
  PageSizePicker,
  resolveEmptyKind,
} from "@/shared/components/list-filter";
import {
  PAGE_SIZE_OPTIONS,
  ProgressList,
  SEARCH_MAX_LENGTH,
  useProgressListParams,
} from "@/shared/components/progress-list";
import {
  SkeletonGroup,
  TableSkeleton,
} from "@/shared/components/skeleton-presets";
import { MEDIA_QUERY } from "@/shared/config";
import { useTranslation } from "@/shared/i18n";
import { useMediaQuery } from "@/shared/lib";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import { toggleVariants } from "@/shared/ui/toggle";

import { CreatorPerformanceDetail } from "./CreatorPerformanceDetail";
import { RatingPanel } from "./RatingPanel";
import { useCreatorColumns } from "./use-creator-columns";

import type { CampaignPlatform } from "@/entities/campaign";
import type { CreatorPerformanceRow } from "@/entities/campaign-progress";
import type { ReactNode } from "react";

// 상태 필터가 없는 목록이라 상태 쿼리는 늘 무시함.
const STATUSES: readonly string[] = [];

function isNoStatus(value: string): value is never {
  return STATUSES.includes(value);
}

const SKELETON_COLUMNS = [
  "w-40",
  "w-8",
  "w-12",
  "w-12",
  "w-12",
  "w-16",
  "w-12",
  "w-12",
  "w-9",
  "w-16",
  "w-16",
];

interface ResultCreatorsProps {
  campaignIdx: number;
  platform: CampaignPlatform | null;
  /** TAB·MO에서 상세·평가 전체 화면이 덮을 영역(`relative`·`data-flush-screen`). */
  overlayRoot: HTMLElement | null;
  /** 상세의 최근 포스팅(크리에이터 피드 화면, 다른 레이어라 페이지가 넘김). */
  renderRecentPostings: (row: CreatorPerformanceRow) => ReactNode;
}

// 크리에이터별 성과 탭: 검색·N개 보기, 표(PC)·카드(TAB·MO), 포스팅 확인·상세 보기·평가하기.
export function ResultCreators({
  campaignIdx,
  platform,
  overlayRoot,
  renderRecentPostings,
}: ResultCreatorsProps) {
  const { t } = useTranslation("features/view-campaign-result");
  const isDesktop = useMediaQuery(MEDIA_QUERY.desktop);
  const isTabletUp = useMediaQuery(MEDIA_QUERY.tabletUp);
  const params = useProgressListParams(isNoStatus);
  const { list, error, mutate } = useCreatorPerformances({
    campaignIdx,
    keyword: params.keyword,
    page: params.page,
    pageSize: params.pageSize,
  });
  const columns = useCreatorColumns(platform);
  // 연 줄. 다시 읽은 뒤 평가 결과가 보이도록 목록에서 다시 찾음.
  const [opened, setOpened] = useState<CreatorPerformanceRow | null>(null);
  const [isRatingOpen, setIsRatingOpen] = useState(false);
  const [detailOpened, setDetailOpened] =
    useState<CreatorPerformanceRow | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const openDetail = (row: CreatorPerformanceRow) => {
    setDetailOpened(row);
    setIsDetailOpen(true);
  };
  const ratingRow =
    opened &&
    (list?.rows.find((row) => row.userIdx === opened.userIdx) ?? opened);
  const openRating = (row: CreatorPerformanceRow) => {
    setOpened(row);
    setIsRatingOpen(true);
  };

  const postingButton = (row: CreatorPerformanceRow) => (
    <button
      type="button"
      className={toggleVariants({ variant: "outline", size: "sm" })}
      aria-label={t("creators.openPosting", {
        name: row.nickname ?? row.handle,
      })}
      disabled={!row.postingUrl}
      onClick={() =>
        row.postingUrl &&
        window.open(row.postingUrl, "_blank", "noopener,noreferrer")
      }
    >
      <SquareArrowOutUpRight />
    </button>
  );
  const detailButton = (row: CreatorPerformanceRow) => (
    <Button
      variant="outline-foreground"
      size="sm"
      onClick={() => openDetail(row)}
    >
      {t("creators.detail")}
    </Button>
  );
  // 평가한 크리에이터는 버튼 대신 등록 별점(누르면 조회, 0136).
  const ratingButton = (row: CreatorPerformanceRow) =>
    row.rating ? (
      <Button
        variant="outline-foreground"
        size="sm"
        aria-label={t("creators.ratedLabel", { score: row.rating.score })}
        onClick={() => openRating(row)}
      >
        <Star className="fill-current" aria-hidden />
        {row.rating.score}
      </Button>
    ) : (
      // 평가는 캠페인 종료와 무관해 종료 캠페인에서도 받음(0135).
      <Button variant="outline" size="sm" onClick={() => openRating(row)}>
        {t("creators.rate")}
      </Button>
    );

  const body = error ? (
    <LoadError onClickRetry={() => void mutate()} />
  ) : !list ? (
    <SkeletonGroup>
      {isDesktop ? (
        <TableSkeleton
          size="xs"
          rowCount={params.pageSize}
          columnClassNames={SKELETON_COLUMNS}
        />
      ) : (
        <Skeleton className="h-75 rounded-lg" />
      )}
    </SkeletonGroup>
  ) : list.rows.length === 0 && params.page === 1 ? (
    <ListEmptyState
      kind={resolveEmptyKind(params.keyword, false)}
      keyword={params.keyword}
      noneTitle={t("creators.empty")}
    />
  ) : (
    <ProgressList
      rows={list.rows}
      getKey={(row) => row.userIdx}
      columns={columns}
      detailHeader={t("creators.column.posting")}
      isDesktop={isDesktop}
      label={t("creators.label")}
      onOpenDetail={openDetail}
      profileClassName="w-62"
      detailClassName="w-24"
      renderDetail={(row, isTable) =>
        isTable ? (
          postingButton(row)
        ) : isTabletUp ? (
          <div className="flex items-center gap-2">
            {postingButton(row)}
            {detailButton(row)}
            {ratingButton(row)}
          </div>
        ) : null
      }
      // MO 시안: 이름 아래 한 줄 [평가하기 · 포스팅 확인 · 상세 보기], 양쪽 버튼이 남는 폭을 나눔.
      renderCardFooter={
        isTabletUp
          ? undefined
          : (row) => (
              <div className="flex items-center gap-2 [&>*:not(:nth-child(2))]:flex-1">
                {ratingButton(row)}
                {postingButton(row)}
                {detailButton(row)}
              </div>
            )
      }
      trailingColumns={[
        {
          id: "detail",
          header: "",
          className: "w-25",
          isCentered: true,
          render: detailButton,
        },
        {
          id: "rating",
          header: "",
          className: "w-25",
          isCentered: true,
          render: ratingButton,
        },
      ]}
    />
  );

  const ratingPanel = ratingRow && (
    <RatingPanel
      key={ratingRow.userIdx}
      campaignIdx={campaignIdx}
      row={ratingRow}
      platform={platform}
      onClose={() => setIsRatingOpen(false)}
      onRated={() => {
        setIsRatingOpen(false);
        void mutate();
      }}
    />
  );

  const detail = detailOpened && (
    <CreatorPerformanceDetail
      key={detailOpened.userIdx}
      row={detailOpened}
      platform={platform}
      recentPostings={renderRecentPostings(detailOpened)}
      onClose={() => setIsDetailOpen(false)}
    />
  );

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <ListSearch
            key={params.keyword}
            keyword={params.keyword}
            onSubmitKeyword={params.setKeyword}
            maxLength={SEARCH_MAX_LENGTH}
            className="min-w-0 flex-1 desktop:w-71.75 desktop:flex-none"
          />
          {/* 시안: PC·TAB 120, MO 100(오른쪽 끝). */}
          <PageSizePicker
            className="w-25 shrink-0 tablet:w-30"
            pageSize={{
              value: params.pageSize,
              options: PAGE_SIZE_OPTIONS,
              onChange: params.setPageSize,
            }}
            isShort={!isTabletUp}
          />
        </div>
        {body}
      </div>
      {list && !error && (
        <ListPagination
          page={params.page}
          totalPages={list.hasMore ? params.page + 1 : params.page}
          totalCount={(params.page - 1) * params.pageSize + list.rows.length}
          buildHref={params.buildPageHref}
          onChangePage={params.setPage}
        />
      )}
      {isDesktop ? (
        <CreatorSheet
          isOpen={isDetailOpen}
          title={t("detail.title")}
          onClose={() => setIsDetailOpen(false)}
          className="w-129.75"
        >
          {detail}
        </CreatorSheet>
      ) : (
        isDetailOpen && (
          <CreatorFullScreen container={overlayRoot}>
            {detail}
          </CreatorFullScreen>
        )
      )}
      {isDesktop ? (
        <CreatorSheet
          isOpen={isRatingOpen}
          title={t(
            ratingRow?.rating ? "rating.viewTitle" : "rating.panelTitle",
          )}
          onClose={() => setIsRatingOpen(false)}
          className="w-90.5"
        >
          {ratingPanel}
        </CreatorSheet>
      ) : (
        isRatingOpen && (
          <CreatorFullScreen container={overlayRoot}>
            {ratingPanel}
          </CreatorFullScreen>
        )
      )}
    </section>
  );
}
