import useSWR from "swr";

import { fetchCampaignResult } from "./campaign-result-api";

/** `result`가 null이면 결과 없음(승인 0건), undefined면 읽는 중. */
export function useCampaignResult(campaignIdx: number) {
  const { data, error, mutate } = useSWR(
    ["campaign-progress", "result", campaignIdx] as const,
    ([, , idx]) => fetchCampaignResult(idx),
  );
  return { result: data, error, mutate };
}
