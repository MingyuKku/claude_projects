import { useEffect, useEffectEvent, useState } from "react";

import { serverApiV3 } from "@/shared/api";
import { useInfiniteList } from "@/shared/lib";

import { transformPostingConfirmList } from "../lib/transform-posting-confirm";
import { postingConfirmListSchema } from "../model/posting-confirm";

import type {
  PostingConfirmList,
  PostingStatus,
} from "../model/posting-confirm";

export interface PostingConfirmQuery {
  campaignIdx: number;
  keyword: string;
  status: PostingStatus | null;
  page: number;
  pageSize: number;
}

export async function fetchPostingConfirms({
  campaignIdx,
  keyword,
  status,
  page,
  pageSize,
}: PostingConfirmQuery) {
  return transformPostingConfirmList(
    postingConfirmListSchema.parse(
      await serverApiV3.get(`/campaign/${campaignIdx}/posting-confirm`, {
        params: {
          ...(keyword && { keyword }),
          ...(status && { status }),
          page,
          pageSize,
        },
      }),
    ),
  );
}

/** 포스팅 1건 완료 승인. 되돌릴 수 없음(0114), 이미 승인했으면 409. */
export async function approvePosting(
  campaignIdx: number,
  postingMapIdx: number,
) {
  await serverApiV3.post(
    `/campaign/${campaignIdx}/posting-confirm/${postingMapIdx}/approve`,
  );
}

/**
 * 포스팅 확인 목록을 스크롤로 이어 읽음. 응답에 전체 쪽 수가 없고 `hasMore`만 있어,
 * 공용 `useInfinitePages`(첫 쪽의 전체 쪽 수로 판단) 대신 마지막 쪽의 `hasMore`로 이어 읽음.
 * 캐시가 있으면 SWR이 스스로 다시 읽지 않아, 단계에 다시 들어오거나 읽어 둔 조건으로 돌아오면 읽어 둔 쪽을 모두 다시 읽음.
 * 집계는 필터와 무관해 다른 조건의 목록을 받는 동안에는 직전 값을 둠.
 */
export function usePostingConfirms({
  campaignIdx,
  keyword,
  status,
  pageSize,
  onLoaded,
}: Omit<PostingConfirmQuery, "page"> & {
  /** 목록을 서버에서 읽는 데 성공한 뒤. 서버가 이 목록을 읽을 때 "새 포스팅" 표시를 끄므로, 그 뒤 LNB 값을 다시 받는 데 씀. */
  onLoaded?: () => void;
}) {
  const { data, error, isLoading, size, setSize, mutate } = useInfiniteList(
    (index: number, previous: PostingConfirmList | null) =>
      previous && !previous.hasMore
        ? null
        : ([
            "campaign-progress",
            "posting-confirm",
            campaignIdx,
            keyword,
            status,
            pageSize,
            index + 1,
          ] as const),
    ([, , idx, key, state, count, page]) =>
      fetchPostingConfirms({
        campaignIdx: idx,
        keyword: key,
        status: state,
        pageSize: count,
        page,
      }),
    // 첫 쪽만 새로 받으면 맨 위에 항목이 생긴 만큼 쪽 경계가 밀려 항목이 빠질 수 있어 끔(공용 useInfinitePages와 같음).
    { revalidateFirstPage: false, onSuccess: () => onLoaded?.() },
  );
  const reloadCached = useEffectEvent(() => {
    if (data !== undefined) void mutate();
  });
  useEffect(() => {
    reloadCached();
  }, [campaignIdx, keyword, status, pageSize]);

  const latestCounts = data?.[0]?.counts ?? null;
  const [keptCounts, setKeptCounts] = useState(latestCounts);
  if (latestCounts && latestCounts !== keptCounts) setKeptCounts(latestCounts);

  const loadedPages = data?.length ?? 0;
  const hasMore = Boolean(data?.at(-1)?.hasMore);
  // 다시 읽어 쪽이 줄어도 size는 그대로라 hasMore를 함께 봄.
  const isLoadingMore = !isLoading && hasMore && size > loadedPages && !error;
  return {
    rows: data?.flatMap((page) => page.rows) ?? [],
    counts: latestCounts ?? keptCounts,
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
