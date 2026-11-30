import { serverApiV3 } from "@/shared/api";

import { transformCreatorToViewModel } from "../lib/transform";
import { creatorSearchSchema } from "../model/schema";
import { toSearchQueryParams } from "../model/search-query";
import { CREATOR_PAGE_SIZE } from "./matching-api";

import type { CreatorSearchFilters } from "../model/search-query";
import type { CreatorViewModel, OffsetPage } from "../model/types";

/**
 * 캠페인 진행의 크리에이터 탐색. 플랫폼은 서버가 캠페인 등록 플랫폼으로 고정해 보내지 않음(필터에 플랫폼 없음).
 * 나머지 조건·응답은 매칭 검색과 같음(stage Swagger `GET /v3/campaign/{campaignIdx}/influencer-search`).
 */
export async function fetchCampaignCreatorSearchPage(
  campaignIdx: number,
  filters: CreatorSearchFilters,
  allCategoryIdx: number,
  offset: number,
): Promise<OffsetPage<CreatorViewModel>> {
  const response = creatorSearchSchema.parse(
    await serverApiV3.get(`/campaign/${campaignIdx}/influencer-search`, {
      params: {
        ...toSearchQueryParams(filters, allCategoryIdx),
        offset,
        limit: CREATOR_PAGE_SIZE,
      },
    }),
  );
  return {
    items: response.list.map(transformCreatorToViewModel),
    hasMore: response.hasMore,
  };
}
