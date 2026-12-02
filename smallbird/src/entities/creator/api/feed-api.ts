import { serverApiV3 } from "@/shared/api";

import {
  transformFeedComment,
  transformFeedDetail,
  transformFeedPost,
} from "../lib/transform";
import {
  creatorFeedCommentSchema,
  creatorFeedDetailSchema,
  creatorFeedSchema,
} from "../model/schema";
import { COMMENT_PAGE_SIZE, CREATOR_PAGE_SIZE } from "./matching-api";

import type {
  CreatorFeedComment,
  CreatorFeedPost,
  CreatorFeedScope,
  CreatorFeedTarget,
  CreatorTarget,
  OffsetPage,
} from "../model/types";

// 최근 피드·게시물 상세·댓글. 매칭은 플랫폼·핸들로, 캠페인 결과는 그 캠페인 참여 크리에이터(`scope`)로 읽음. 응답 모양은 같음.

function feedPath(scope: CreatorFeedScope | undefined, rest: string) {
  return scope
    ? `/campaign/${scope.campaignIdx}/result/creator-performance/${scope.userIdx}/recent-postings${rest}`
    : `/matching/influencer/merged/feed${rest}`;
}

export async function fetchCreatorFeedPage(
  { platformIdx, platformId }: CreatorTarget,
  offset: number,
  scope?: CreatorFeedScope,
): Promise<OffsetPage<CreatorFeedPost>> {
  const page = { offset, limit: CREATOR_PAGE_SIZE };
  const { list, hasMore } = creatorFeedSchema.parse(
    await serverApiV3.get(feedPath(scope, ""), {
      params: scope ? page : { platformIdx, platformId, ...page },
    }),
  );
  return {
    items: list.map((item) => transformFeedPost(item, platformIdx)),
    hasMore,
  };
}

function toFeedParams(
  { platformIdx, articleUrl, tmiIdx }: CreatorFeedTarget,
  scope: CreatorFeedScope | undefined,
) {
  const post = { articleUrl, tmiIdx: tmiIdx ?? undefined };
  return scope ? post : { platformIdx, ...post };
}

export async function fetchCreatorFeedDetail(
  target: CreatorFeedTarget,
  scope?: CreatorFeedScope,
) {
  return transformFeedDetail(
    creatorFeedDetailSchema.parse(
      await serverApiV3.get(feedPath(scope, "/detail"), {
        params: toFeedParams(target, scope),
      }),
    ),
  );
}

export async function fetchCreatorFeedCommentPage(
  target: CreatorFeedTarget,
  offset: number,
  scope?: CreatorFeedScope,
): Promise<OffsetPage<CreatorFeedComment>> {
  const { list, hasMore } = creatorFeedCommentSchema.parse(
    await serverApiV3.get(feedPath(scope, scope ? "/comment" : "/comments"), {
      params: {
        ...toFeedParams(target, scope),
        offset,
        limit: COMMENT_PAGE_SIZE,
      },
    }),
  );
  return { items: list.map(transformFeedComment), hasMore };
}
