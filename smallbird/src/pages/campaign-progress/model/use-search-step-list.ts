import { useBookmarkList, useCampaignCreatorSearch } from "@/entities/creator";

import type {
  CreatorListView,
  SearchSort,
  useMatchingCategories,
} from "@/entities/creator";
import type {
  CostFilterValue,
  DetailFilterValue,
} from "@/features/filter-creators";

interface SearchStepListOptions {
  campaignIdx: number;
  isBookmarkTab: boolean;
  folderIdx: number | null;
  bookmarkPlatformIdx?: number;
  filters: DetailFilterValue &
    CostFilterValue & { keyword: string; categoryIdxs: number[] };
  sort: SearchSort;
  categoryOptions: ReturnType<typeof useMatchingCategories>;
}

/** 탐색 단계 목록. 전체 탭은 캠페인 탐색 API, 즐겨찾기 탭은 bookmark API이고 보고 있는 탭만 읽음. */
export function useSearchStepList({
  campaignIdx,
  isBookmarkTab,
  folderIdx,
  bookmarkPlatformIdx,
  filters,
  sort,
  categoryOptions,
}: SearchStepListOptions): CreatorListView {
  const search = useCampaignCreatorSearch(
    campaignIdx,
    isBookmarkTab ? null : { ...filters, sort },
    categoryOptions.allCategoryIdx,
  );
  const bookmarks = useBookmarkList(
    isBookmarkTab && !categoryOptions.isLoading
      ? { ...filters, folderIdx, platformIdx: bookmarkPlatformIdx }
      : null,
  );
  const source = isBookmarkTab ? bookmarks : search;
  return {
    ...source,
    isLoading: source.isLoading || categoryOptions.isLoading,
    isError: source.isError || categoryOptions.isError,
    reload: () => Promise.all([source.reload(), categoryOptions.reload()]),
  };
}
