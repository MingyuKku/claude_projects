import useSWR from "swr";

import { serverApiV3 } from "@/shared/api";

import { transformPostingConfirmList } from "../lib/transform-posting-confirm";
import { postingConfirmListSchema } from "../model/posting-confirm";

import type { PostingStatus } from "../model/posting-confirm";

export interface PostingConfirmQuery {
  campaignIdx: number;
  keyword: string;
  status: PostingStatus | null;
  page: number;
  pageSize: number;
}

export async function fetchPostingConfirms({
  campaignIdx,
  keyword,
  status,
  page,
  pageSize,
}: PostingConfirmQuery) {
  return transformPostingConfirmList(
    postingConfirmListSchema.parse(
      await serverApiV3.get(`/campaign/${campaignIdx}/posting-confirm`, {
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

/** 포스팅 1건 완료 승인. 되돌릴 수 없음(0114), 이미 승인했으면 409. */
export async function approvePosting(
  campaignIdx: number,
  postingMapIdx: number,
) {
  await serverApiV3.post(
    `/campaign/${campaignIdx}/posting-confirm/${postingMapIdx}/approve`,
  );
}

export function usePostingConfirms(query: PostingConfirmQuery) {
  const { data, error, mutate } = useSWR(
    ["campaign-progress", "posting-confirm", JSON.stringify(query)] as const,
    () => fetchPostingConfirms(query),
    { keepPreviousData: true },
  );
  return { list: data, error, mutate };
}
