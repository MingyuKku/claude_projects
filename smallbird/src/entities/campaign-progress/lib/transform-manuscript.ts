import { toManuscriptStatus } from "../model/manuscript";

import type { ManuscriptList } from "../model/manuscript";
import type { ManuscriptListResponse } from "../model/manuscript-schema";

// PICK형은 회차가 1개라 첫 회차를 그 크리에이터의 줄로 씀(모집형 회차 펼침은 유형 추가 때).
export function transformManuscriptList(
  response: ManuscriptListResponse,
): ManuscriptList {
  return {
    counts: {
      selected: response.counts?.selectedCount ?? 0,
      inProgress: response.counts?.inProgressCount ?? 0,
      approved: response.counts?.approvedCount ?? 0,
    },
    rows: response.list.map((item) => {
      const round = item.rounds[0];
      const rawStatus = round?.postingCheckStatus ?? "";
      return {
        userIdx: item.userIdx,
        proposalIdx: item.proposalIdx,
        handle: item.influencerId,
        nickname: item.bigbirdNickname,
        profileImageUrl: item.influencerProfileImgUrl,
        platform: item.postingPlatform,
        manuscriptMapId: round?.manuscriptMapId ?? null,
        status: toManuscriptStatus(rawStatus),
        rawStatus,
        postingExpectDate: round?.postingExpectDate ?? null,
        submittedAt: round?.submittedAt ?? null,
        hasUnread: round?.isNew ?? false,
      };
    }),
    hasMore: response.hasMore,
    isAddOnApplied: response.addOnApplied,
    needsAttention: response.needsAttention,
  };
}
