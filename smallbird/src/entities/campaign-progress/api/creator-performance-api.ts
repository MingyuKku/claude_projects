import { isApiError, serverApiV3 } from "@/shared/api";

import { transformCreatorPerformances } from "../lib/transform-creator-performance";
import { creatorPerformanceListSchema } from "../model/creator-performance-schema";

import type {
  CreatorPerformanceList,
  CreatorPerformanceQuery,
} from "../model/creator-performance";

const CONFLICT_STATUS = 409;

function performancePath(campaignIdx: number, rest = "") {
  return `/campaign/${campaignIdx}/result/creator-performance${rest}`;
}

/** 크리에이터별 성과 한 쪽. 완료 승인 0건(409)은 빈 목록. */
export async function fetchCreatorPerformances({
  campaignIdx,
  keyword,
  page,
  pageSize,
}: CreatorPerformanceQuery): Promise<CreatorPerformanceList> {
  try {
    return transformCreatorPerformances(
      creatorPerformanceListSchema.parse(
        await serverApiV3.get(performancePath(campaignIdx), {
          params: { keyword: keyword || undefined, page, pageSize },
        }),
      ),
    );
  } catch (error) {
    if (isApiError(error) && error.status === CONFLICT_STATUS)
      return { rows: [], hasMore: false };
    throw error;
  }
}

/** 평가 등록. 한 번만 되고 이미 평가했으면 409. */
export async function rateCreator(
  campaignIdx: number,
  userIdx: number,
  rating: { score: number; feedback: string },
) {
  await serverApiV3.post(performancePath(campaignIdx, `/${userIdx}/rating`), {
    rating: rating.score,
    feedback: rating.feedback.trim() || undefined,
  });
}
