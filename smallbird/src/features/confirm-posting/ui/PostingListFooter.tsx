import {
  InfiniteScrollSentinel,
  LoadMoreSpinner,
} from "@/shared/components/infinite-list";
import { useTranslation } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";

interface PostingListFooterProps {
  /** 지금까지 읽은 건수. 표식을 쪽마다 새로 그리는 키로 씀. */
  loadedCount: number;
  hasMore: boolean;
  isLoadingMore: boolean;
  isLoadMoreError: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
}

// 목록 아래에서 다음 묶음을 이어 읽는 표식·로딩·재시도.
export function PostingListFooter({
  loadedCount,
  hasMore,
  isLoadingMore,
  isLoadMoreError,
  onLoadMore,
  onRetry,
}: PostingListFooterProps) {
  const { t } = useTranslation();

  return (
    <>
      {isLoadingMore && <LoadMoreSpinner />}
      {isLoadMoreError && (
        <div className="flex justify-center">
          <Button variant="outline" onClick={onRetry}>
            {t("action.retry")}
          </Button>
        </div>
      )}
      {/* 표식이 계속 화면 안에 있으면 관찰자가 다시 알리지 못해, 읽은 건수가 바뀔 때마다 새로 그림. */}
      {hasMore && !isLoadMoreError && (
        <InfiniteScrollSentinel key={loadedCount} onReach={onLoadMore} />
      )}
    </>
  );
}
