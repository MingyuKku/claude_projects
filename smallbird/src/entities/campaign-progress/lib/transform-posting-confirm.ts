import { isPostingStatus } from "../model/posting-confirm";

import type {
  PostingConfirmList,
  postingConfirmListSchema,
} from "../model/posting-confirm";
import type { z } from "zod";

const WEB_URL = /^https?:\/\//i;

export function transformPostingConfirmList(
  response: z.infer<typeof postingConfirmListSchema>,
): PostingConfirmList {
  return {
    counts: {
      total: response.counts?.totalCount ?? 0,
      registered: response.counts?.registeredCount ?? 0,
      confirmed: response.counts?.confirmedCount ?? 0,
    },
    isResultAvailable: response.counts?.resultPageAvailable ?? false,
    rows: response.list.map((item) => {
      const round = item.rounds[0];
      const rawStatus = round?.status ?? "";
      return {
        userIdx: item.userIdx,
        proposalIdx: item.proposalIdx,
        handle: item.influencerId,
        nickname: item.bigbirdNickname,
        profileImageUrl: item.profileImgUrl,
        publishedAt: round?.publishedDate ?? null,
        metrics: {
          view: round?.viewCount ?? null,
          engagement: round?.engagementCount ?? null,
          comment: round?.commentCount ?? null,
          interaction: round?.interactionCount ?? null,
          like: round?.likeCount ?? null,
          share: round?.shareCount ?? null,
        },
        status: isPostingStatus(rawStatus) ? rawStatus : null,
        rawStatus,
        postingMapIdx: round?.postingMapIdx ?? null,
        // 크리에이터가 넣은 주소라 http(s)만 열어 줌.
        postingUrl:
          round?.canOpenPosting &&
          round.postingUrl &&
          WEB_URL.test(round.postingUrl)
            ? round.postingUrl
            : null,
        manuscriptMapId: round?.manuscriptMapId ?? null,
      };
    }),
    hasMore: response.hasMore,
    needsAttention: response.needsAttention,
  };
}
