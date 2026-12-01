import useSWR from "swr";

import { fetchCreatorPerformances } from "./creator-performance-api";

import type { CreatorPerformanceQuery } from "../model/creator-performance";

/** 조건을 바꾸는 동안 이전 목록을 남겨 둠. */
export function useCreatorPerformances(query: CreatorPerformanceQuery) {
  const { data, error, mutate } = useSWR(
    ["campaign-progress", "result-creators", query] as const,
    ([, , value]) => fetchCreatorPerformances(value),
    { keepPreviousData: true },
  );
  return { list: data, error, mutate };
}
