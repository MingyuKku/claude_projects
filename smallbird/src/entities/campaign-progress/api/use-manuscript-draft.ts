import useSWR from "swr";

import { fetchManuscriptDraft } from "./manuscript-draft-api";

/** 편집기에 여는 원고. 고치는 중 다시 읽어 입력을 덮지 않게 자동 재조회는 끔. */
export function useManuscriptDraft(
  campaignIdx: number,
  manuscriptMapId: number,
) {
  const { data, error, mutate } = useSWR(
    [
      "campaign-progress",
      "manuscript-draft",
      campaignIdx,
      manuscriptMapId,
    ] as const,
    ([, , idx, mapId]) => fetchManuscriptDraft(idx, mapId),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      revalidateIfStale: false,
    },
  );
  return { draft: data, error, reload: mutate };
}
