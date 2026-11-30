import useSWR, { useSWRConfig } from "swr";

import { useInfinitePages } from "@/shared/lib";

import { fetchCampaigns } from "./campaign-api";
import { useCampaignChangeSync } from "./use-campaign-change-sync";

import type { CampaignListQuery } from "../model/types";

const CAMPAIGNS_KEY = ["campaign", "list"] as const;
/** MO 스크롤 목록의 페이지 번호를 뺀 키 앞부분. 페이지네이션 목록의 키와 겹치지 않게 다른 이름을 씀. */
const CAMPAIGNS_SCROLL_KEY = ["campaign", "list-scroll"] as const;

type CampaignBaseQuery = Omit<CampaignListQuery, "page">;

/**
 * 현황 목록 한 페이지. 페이지를 넘기는 동안에는 이전 페이지를 보여 깜빡이지 않게 함. `null`이면 읽지 않음.
 * 보이는 페이지가 하나라 다시 읽어도 페이지 경계가 어긋나지 않아, 다시 보일 때마다 그 페이지를 다시 읽음(SWR 기본값, 다른 곳의 변경도 반영).
 */
export function useCampaignPage(query: CampaignListQuery | null) {
  const { data, error, isLoading, mutate } = useSWR(
    query === null ? null : [...CAMPAIGNS_KEY, query],
    () => fetchCampaigns(query as CampaignListQuery),
    { keepPreviousData: true },
  );
  return { list: data, isLoading, isError: Boolean(error), mutate };
}

/**
 * 현황 목록을 페이지 이동 없이 이어 읽는 스크롤 목록. 조건이 바뀌면 처음부터 다시 읽음.
 * 캐시가 있으면 다시 보일 때 읽지 않고, 캠페인의 직접 변경만 반영함(`useCampaignChangeSync`).
 */
export function useCampaignScrollList(baseQuery: CampaignBaseQuery) {
  const list = useInfinitePages(
    [...CAMPAIGNS_SCROLL_KEY, baseQuery],
    (page) => fetchCampaigns({ ...baseQuery, page }),
    { revalidateFirstPage: false },
  );
  return useCampaignChangeSync(
    list,
    JSON.stringify(baseQuery),
    Boolean(baseQuery.keyword),
  );
}

/**
 * 캠페인을 지운 뒤 지금 그려진 페이지네이션 목록을 다시 읽게 함. 이어 읽는 목록은 다시 보일 때 변경 기록으로 맞추고
 * (`takePendingCampaignChanges`), 지금 보이는 목록은 호출하는 쪽이 `reload`로 읽음.
 */
export function useRevalidateCampaignList() {
  const { mutate } = useSWRConfig();

  return () =>
    mutate(
      (key) =>
        Array.isArray(key) &&
        key[0] === CAMPAIGNS_KEY[0] &&
        key[1] === CAMPAIGNS_KEY[1],
    );
}
