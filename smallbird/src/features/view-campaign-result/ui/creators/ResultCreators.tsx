import { Link2, Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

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

import { RatingPanel } from "./RatingPanel";
import { useCreatorColumns } from "./use-creator-columns";

import type { CampaignPlatform } from "@/entities/campaign";
import type { CreatorPerformanceRow } from "@/entities/campaign-progress";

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
}

// 크리에이터별 성과 탭: 검색·N개 보기, 표(PC)·카드(TAB·MO), 포스팅 확인·상세 보기·평가하기.
export function ResultCreators({ campaignIdx, platform }: ResultCreatorsProps) {
  const { t } = useTranslation("features/view-campaign-result");
  const { t: tCommon } = useTranslation();
  const isDesktop = useMediaQuery(MEDIA_QUERY.desktop);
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
  const ratingRow =
    opened &&
    (list?.rows.find((row) => row.userIdx === opened.userIdx) ?? opened);
  const showComingSoon = () => toast(tCommon("status.comingSoon"));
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
      <Link2 />
    </button>
  );
  const detailButton = (
    <Button variant="outline-foreground" size="sm" onClick={showComingSoon}>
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
      onOpenDetail={showComingSoon}
      profileClassName="w-62"
      detailClassName="w-24"
      renderDetail={(row, isTable) =>
        isTable ? (
          postingButton(row)
        ) : (
          <div className="flex items-center gap-2">
            {postingButton(row)}
            {detailButton}
            {ratingButton(row)}
          </div>
        )
      }
      trailingColumns={[
        {
          id: "detail",
          header: "",
          className: "w-25",
          isCentered: true,
          render: () => detailButton,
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
      onClose={() => setIsRatingOpen(false)}
      onRated={() => {
        setIsRatingOpen(false);
        void mutate();
      }}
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
          <PageSizePicker
            pageSize={{
              value: params.pageSize,
              options: PAGE_SIZE_OPTIONS,
              onChange: params.setPageSize,
            }}
            isShort={!isDesktop}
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
        isRatingOpen && <CreatorFullScreen>{ratingPanel}</CreatorFullScreen>
      )}
    </section>
  );
}
