import useSWR from "swr";

import { fetchManuscriptFiles } from "./manuscript-download-api";

/** 원고 파일 정보(원본·직권 수정본). 메뉴를 연 동안만 읽음(`isEnabled`). */
export function useManuscriptFiles(
  campaignIdx: number,
  manuscriptMapId: number,
  isEnabled: boolean,
) {
  const { data, error, mutate } = useSWR(
    isEnabled
      ? ([
          "campaign-progress",
          "manuscript-files",
          campaignIdx,
          manuscriptMapId,
        ] as const)
      : null,
    ([, , idx, mapId]) => fetchManuscriptFiles(idx, mapId),
  );
  return {
    files: data,
    isError: Boolean(error) && data === undefined,
    reload: () => mutate(),
  };
}
