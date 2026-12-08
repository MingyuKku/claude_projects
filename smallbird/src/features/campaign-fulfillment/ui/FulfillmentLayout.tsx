import { LoadError } from "@/entities/creator";
import { CreatorSheet } from "@/entities/creator";
import {
  ListEmptyState,
  ListPagination,
  resolveEmptyKind,
} from "@/shared/components/list-filter";
import { ScrollPanel } from "@/shared/components/scroll-panel";
import {
  SkeletonGroup,
  TableSkeleton,
} from "@/shared/components/skeleton-presets";
import { Skeleton } from "@/shared/ui/skeleton";

import type { ProgressListParams } from "@/shared/components/progress-list";
import type { ReactNode } from "react";

interface FulfillmentLayoutProps<S extends string> {
  title: string;
  layout: "desktop" | "tablet" | "mobile";
  params: ProgressListParams<S>;
  toolbar: ReactNode;
  /** 읽기 전이면 undefined. */
  rowCount: number | undefined;
  /** 조건을 바꾼 뒤 조회가 실패함. 이전 조건의 목록을 새 결과처럼 보이지 않게 오류로 바꿈. */
  isLoadFailed: boolean;
  onRetry: () => void;
  hasMore: boolean;
  list: ReactNode;
  emptyTitle: string;
  /** 연 상세(없으면 null). PC는 오른쪽 드로어, TAB·MO는 목록 자리를 덮음. */
  detail: ReactNode;
  isDetailOpen: boolean;
  detailTitle: string;
  onCloseDetail: () => void;
  mobileHeader: ReactNode;
}

const SKELETON_COLUMNS = [
  "w-40",
  "w-6",
  "w-40",
  "w-10",
  "w-20",
  "w-32",
  "w-12",
  "w-9",
];

// 배송·방문 목록 공통 틀.
// 목록 API는 전체 건수 없이 다음 쪽 여부만 줘서 쪽 이동은 지금 쪽 + 다음 쪽까지만 보임.
export function FulfillmentLayout<S extends string>({
  title,
  layout,
  params,
  toolbar,
  rowCount,
  isLoadFailed,
  onRetry,
  hasMore,
  list,
  emptyTitle,
  detail,
  isDetailOpen,
  detailTitle,
  onCloseDetail,
  mobileHeader,
}: FulfillmentLayoutProps<S>) {
  const isDesktop = layout === "desktop";

  if (detail && isDetailOpen && !isDesktop) {
    return <div className="flex min-h-0 flex-1 flex-col">{detail}</div>;
  }

  const body = isLoadFailed ? (
    <LoadError onClickRetry={onRetry} />
  ) : rowCount === undefined ? (
    <SkeletonGroup>
      {isDesktop ? (
        <TableSkeleton
          size="xs"
          rowCount={params.pageSize}
          columnClassNames={SKELETON_COLUMNS}
        />
      ) : (
        <Skeleton className="h-87 rounded-lg" />
      )}
    </SkeletonGroup>
  ) : rowCount === 0 && params.page === 1 ? (
    <ListEmptyState
      kind={resolveEmptyKind(params.keyword, params.status !== null)}
      keyword={params.keyword}
      noneTitle={emptyTitle}
    />
  ) : (
    list
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {mobileHeader}
      <ScrollPanel
        className="flex-1"
        contentClassName="flex flex-col gap-5 px-4 pt-1 pb-5 tablet:p-5 desktop:gap-4"
      >
        <h2 className="hidden ds-text-base-none-semibold tablet:block">
          {title}
        </h2>
        <section className="flex flex-col gap-5 desktop:gap-4">
          <div className="flex flex-col gap-2 tablet:gap-3">
            {toolbar}
            {body}
          </div>
          <ListPagination
            page={params.page}
            totalPages={hasMore ? params.page + 1 : params.page}
            totalCount={(params.page - 1) * params.pageSize + (rowCount ?? 0)}
            buildHref={params.buildPageHref}
            onChangePage={params.setPage}
          />
        </section>
      </ScrollPanel>
      {isDesktop && (
        <CreatorSheet
          isOpen={isDetailOpen}
          title={detailTitle}
          onClose={onCloseDetail}
          className="w-90.5"
        >
          {detail}
        </CreatorSheet>
      )}
    </div>
  );
}
