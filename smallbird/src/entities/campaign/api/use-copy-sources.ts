import { useInfinitePages } from "@/shared/lib";

import { fetchCopySources } from "./campaign-api";
import { useCampaignChangeSync } from "./use-campaign-change-sync";

import type { CopySourceQuery } from "../model/types";

/**
 * 이전 캠페인 불러오기 목록. 끝에 닿으면 다음 페이지를 이어 읽고, 조건(검색어)이 바뀌면 처음부터 다시 읽음.
 * 캐시가 있으면 다시 열 때 읽지 않고, 캠페인의 직접 변경(생성·삭제·저장 등)만 반영함(`useCampaignChangeSync`).
 */
export function useCopySources(query: CopySourceQuery) {
  const list = useInfinitePages(["campaign", "copy-sources", query], (page) =>
    fetchCopySources(query, page),
  );
  return useCampaignChangeSync(
    list,
    `copy-sources:${JSON.stringify(query)}`,
    Boolean(query.keyword.trim()),
  );
}
