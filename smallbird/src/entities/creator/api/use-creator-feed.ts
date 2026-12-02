import useSWR from "swr";

import {
  fetchCreatorFeedCommentPage,
  fetchCreatorFeedDetail,
  fetchCreatorFeedPage,
} from "./feed-api";
import { COMMENT_PAGE_SIZE, CREATOR_PAGE_SIZE } from "./matching-api";
import { MATCHING_KEY } from "./use-matching";
import { useOffsetPages } from "./use-offset-pages";

import type {
  CreatorFeedScope,
  CreatorFeedTarget,
  CreatorTarget,
} from "../model/types";

/** 캐시 키에 넣는 읽는 곳(매칭 또는 캠페인 결과의 크리에이터). */
function scopeKey(scope: CreatorFeedScope | undefined) {
  return scope ? `campaign:${scope.campaignIdx}:${scope.userIdx}` : "matching";
}

export function useCreatorFeed(
  target: CreatorTarget,
  scope?: CreatorFeedScope,
) {
  return useOffsetPages(
    [
      MATCHING_KEY,
      "feed",
      scopeKey(scope),
      target.platformIdx,
      target.platformId,
    ],
    CREATOR_PAGE_SIZE,
    (offset) => fetchCreatorFeedPage(target, offset, scope),
  );
}

export function useCreatorFeedDetail(
  target: CreatorFeedTarget,
  scope?: CreatorFeedScope,
) {
  const { data, error, isLoading, mutate } = useSWR(
    [
      MATCHING_KEY,
      "feed-detail",
      scopeKey(scope),
      target.platformIdx,
      target.tmiIdx,
      target.articleUrl,
    ],
    () => fetchCreatorFeedDetail(target, scope),
  );
  return {
    post: data,
    isLoading,
    isError: Boolean(error) && data === undefined,
    reload: () => mutate(),
  };
}

export function useCreatorFeedComments(
  target: CreatorFeedTarget,
  scope?: CreatorFeedScope,
) {
  return useOffsetPages(
    [
      MATCHING_KEY,
      "feed-comment",
      scopeKey(scope),
      target.platformIdx,
      target.tmiIdx,
      target.articleUrl,
    ],
    COMMENT_PAGE_SIZE,
    (offset) => fetchCreatorFeedCommentPage(target, offset, scope),
  );
}
