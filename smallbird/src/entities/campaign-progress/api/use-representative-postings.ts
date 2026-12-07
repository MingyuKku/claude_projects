import { useInfiniteList } from "@/shared/lib";

import { fetchRepresentativePostings } from "./representative-posting-api";

import type { RepresentativePostingPage } from "./representative-posting-api";

/**
 * 대표 포스팅을 스크롤로 이어 읽음. 응답에 전체 쪽 수가 없고 `hasMore`만 있어,
 * 공용 `useInfinitePages`(첫 쪽의 전체 쪽 수로 판단) 대신 마지막 쪽의 `hasMore`로 이어 읽음.
 */
export function useRepresentativePostings(campaignIdx: number) {
  const { data, error, isLoading, size, setSize, mutate } = useInfiniteList(
    (index: number, previous: RepresentativePostingPage | null) =>
      previous && !previous.hasMore
        ? null
        : ([
            "campaign-progress",
            "result-postings",
            campaignIdx,
            index + 1,
          ] as const),
    ([, , idx, page]) => fetchRepresentativePostings(idx, page),
    // 첫 쪽만 새로 받으면 맨 위에 항목이 생긴 만큼 쪽 경계가 밀려 항목이 빠질 수 있어 끔(공용 useInfinitePages와 같음).
    { revalidateFirstPage: false },
  );
  const loadedPages = data?.length ?? 0;
  const hasMore = Boolean(data?.at(-1)?.hasMore);
  const isLoadingMore =
    !isLoading && size > loadedPages && data !== undefined && !error;
  return {
    records: data?.flatMap((page) => page.records) ?? [],
    hasData: data !== undefined,
    hasMore,
    isLoadingMore,
    isError: Boolean(error) && data === undefined,
    isLoadMoreError: Boolean(error) && data !== undefined,
    loadMore: () => {
      if (hasMore && !isLoadingMore && !error && size === loadedPages)
        void setSize(size + 1);
    },
    reload: () => mutate(),
  };
}
