import useSWR from "swr";

import { fetchCampaignProposalPanel, fetchProposalPanel } from "./proposal-api";
import { MATCHING_KEY } from "./use-matching";

import type { CreatorDetailTarget } from "../model/types";

/**
 * 캠페인 목록은 바뀔 수 있어 창을 열 때와 대상이 바뀔 때마다 읽음.
 * 대상이 없으면 읽지 않고 직전 목록을 그대로 둠(바뀐 대상의 응답이 오는 동안도 직전 목록을 보임).
 * `campaignIdx`를 주면 캠페인 진행의 제안 창(그 캠페인 하나만).
 */
export function useProposalPanel(
  targets: CreatorDetailTarget[],
  campaignIdx?: number,
) {
  const { data, error, isLoading, mutate } = useSWR(
    targets.length === 0
      ? null
      : [
          MATCHING_KEY,
          "proposal-panel",
          campaignIdx ?? "all",
          ...targets.map(
            (item) =>
              `${item.platformIdx}:${item.platformId}:${item.categoryIdx}`,
          ),
        ],
    () =>
      campaignIdx === undefined
        ? fetchProposalPanel(targets)
        : fetchCampaignProposalPanel(campaignIdx, targets),
    { revalidateOnFocus: false, keepPreviousData: true },
  );
  return {
    panel: data,
    isLoading,
    isError: Boolean(error),
    reload: () => mutate(),
  };
}
