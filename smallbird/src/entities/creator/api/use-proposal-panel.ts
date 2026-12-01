import useSWR from "swr";

import { fetchCampaignProposalPanel, fetchProposalPanel } from "./proposal-api";
import { MATCHING_KEY } from "./use-matching";

import type { CreatorDetailTarget } from "../model/types";

/**
 * 캠페인 목록은 바뀔 수 있어 창을 열 때마다 읽음.
 * `campaignIdx`를 주면 캠페인 진행의 제안 창(그 캠페인 하나만).
 */
export function useProposalPanel(
  targets: CreatorDetailTarget[],
  campaignIdx?: number,
) {
  const { data, error, isLoading, mutate } = useSWR(
    [
      MATCHING_KEY,
      "proposal-panel",
      campaignIdx ?? "all",
      ...targets.map(
        (item) => `${item.platformIdx}:${item.platformId}:${item.categoryIdx}`,
      ),
    ],
    () =>
      campaignIdx === undefined
        ? fetchProposalPanel(targets)
        : fetchCampaignProposalPanel(campaignIdx, targets),
    { revalidateOnFocus: false },
  );
  return {
    panel: data,
    isLoading,
    isError: Boolean(error) && data === undefined,
    reload: () => mutate(),
  };
}
