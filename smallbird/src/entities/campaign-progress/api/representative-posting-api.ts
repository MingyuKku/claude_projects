import { isApiError, serverApiV3 } from "@/shared/api";

import { transformRepresentativePostings } from "../lib/transform-representative-posting";
import { representativePostingListSchema } from "../model/representative-posting-schema";

import type { RepresentativePosting } from "../model/representative-posting";

const CONFLICT_STATUS = 409;
export const REPRESENTATIVE_PAGE_SIZE = 20;

export interface RepresentativePostingPage {
  records: RepresentativePosting[];
  hasMore: boolean;
}

/** 대표 포스팅 한 쪽(1부터). 완료 승인 0건(409)은 빈 목록으로 받음. */
export async function fetchRepresentativePostings(
  campaignIdx: number,
  page: number,
): Promise<RepresentativePostingPage> {
  try {
    const response = representativePostingListSchema.parse(
      await serverApiV3.get(
        `/campaign/${campaignIdx}/result/representative-postings`,
        { params: { page, pageSize: REPRESENTATIVE_PAGE_SIZE } },
      ),
    );
    return {
      records: transformRepresentativePostings(response, page),
      hasMore: response.hasMore,
    };
  } catch (error) {
    if (isApiError(error) && error.status === CONFLICT_STATUS)
      return { records: [], hasMore: false };
    throw error;
  }
}
