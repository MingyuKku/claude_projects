import useSWR from "swr";

import {
  fetchManuscriptConversation,
  fetchPostits,
} from "./manuscript-detail-api";

export function useManuscriptConversation(
  campaignIdx: number,
  manuscriptMapId: number,
) {
  const { data, error, mutate } = useSWR(
    [
      "campaign-progress",
      "manuscript-chat",
      campaignIdx,
      manuscriptMapId,
    ] as const,
    ([, , campaign, map]) => fetchManuscriptConversation(campaign, map),
  );
  return { conversation: data, error, mutate };
}

/** 포스트잇(계정 공용). 경로에 캠페인 번호가 들어가 캠페인마다 따로 읽음(캠페인 권한 오류가 섞이지 않게). */
export function usePostits(campaignIdx: number) {
  const { data, error, mutate } = useSWR(
    ["campaign-progress", "postits", campaignIdx] as const,
    ([, , idx]) => fetchPostits(idx),
  );
  return { postits: data, error, mutate };
}
