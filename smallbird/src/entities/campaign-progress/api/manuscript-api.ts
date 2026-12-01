import { serverApiV3 } from "@/shared/api";

import { transformManuscriptList } from "../lib/transform-manuscript";
import { manuscriptListSchema } from "../model/manuscript-schema";

export interface ManuscriptListQuery {
  campaignIdx: number;
  keyword: string;
  /** 서버 `status` 쿼리 값(형식 확인 전, 스펙 §5). 없으면 전체. */
  status: string | null;
  page: number;
  pageSize: number;
}

export async function fetchManuscripts({
  campaignIdx,
  keyword,
  status,
  page,
  pageSize,
}: ManuscriptListQuery) {
  return transformManuscriptList(
    manuscriptListSchema.parse(
      await serverApiV3.get(`/campaign/${campaignIdx}/posting`, {
        params: {
          ...(keyword && { keyword }),
          ...(status && { status }),
          page,
          pageSize,
        },
      }),
    ),
  );
}
