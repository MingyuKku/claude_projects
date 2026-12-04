import useSWR, { useSWRConfig } from "swr";

import {
  fetchManuscriptConversation,
  fetchPostits,
} from "./manuscript-detail-api";

export function useManuscriptConversation(
  campaignIdx: number,
  manuscriptMapId: number,
) {
  const { data, error, mutate } = useSWR(
    conversationKey(campaignIdx, manuscriptMapId),
    ([, , campaign, map]) => fetchManuscriptConversation(campaign, map),
  );
  return { conversation: data, error, mutate };
}

const conversationKey = (campaignIdx: number, manuscriptMapId: number) =>
  [
    "campaign-progress",
    "manuscript-chat",
    campaignIdx,
    manuscriptMapId,
  ] as const;

/** 대화를 다시 읽음(원고 편집기 저장·수정 요청 뒤, 대화가 숨은 채 남아 있을 때). */
export function useReloadManuscriptConversation(campaignIdx: number) {
  const { mutate } = useSWRConfig();
  return (manuscriptMapId: number) =>
    mutate(conversationKey(campaignIdx, manuscriptMapId));
}

/** 포스트잇(계정 공용). 경로에 캠페인 번호가 들어가 캠페인마다 따로 읽음(캠페인 권한 오류가 섞이지 않게). */
export function usePostits(campaignIdx: number) {
  const { data, error, mutate } = useSWR(
    ["campaign-progress", "postits", campaignIdx] as const,
    ([, , idx]) => fetchPostits(idx),
  );
  return { postits: data, error, mutate };
}
