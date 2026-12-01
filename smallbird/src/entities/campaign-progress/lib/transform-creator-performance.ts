import type { CreatorPerformanceList } from "../model/creator-performance";
import type { creatorPerformanceListSchema } from "../model/creator-performance-schema";
import type { z } from "zod";

const WEB_URL = /^https?:\/\//i;

export function transformCreatorPerformances(
  response: z.infer<typeof creatorPerformanceListSchema>,
): CreatorPerformanceList {
  return {
    rows: response.list.map((item) => {
      // PICK형은 회차가 하나라 첫 회차 포스팅을 엶.
      const url = item.rounds[0]?.postingUrl ?? null;
      return {
        userIdx: item.userIdx,
        handle: item.influencerId,
        nickname: item.bigbirdNickname,
        profileImageUrl: item.profileImgUrl,
        platform: item.platform,
        metrics: {
          view: item.viewCount,
          engagement: item.engagementCount,
          comment: item.commentCount,
          interaction: item.interactionCount,
          like: item.likeCount,
          share: item.shareCount,
        },
        postingUrl: url && WEB_URL.test(url) ? url : null,
        rating:
          item.rated && item.rating !== null
            ? { score: item.rating, feedback: item.feedback }
            : null,
      };
    }),
    hasMore: response.hasMore,
  };
}
