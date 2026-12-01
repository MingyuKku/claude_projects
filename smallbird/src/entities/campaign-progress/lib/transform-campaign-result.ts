import type { CampaignResult } from "../model/campaign-result";
import type { campaignResultSchema } from "../model/campaign-result-schema";
import type { z } from "zod";

export function transformCampaignResult(
  response: z.infer<typeof campaignResultSchema>,
): CampaignResult {
  const counts = response.counts;
  return {
    metrics: {
      participant: counts?.participantCount ?? null,
      posting: counts?.postingCount ?? null,
      view: counts?.viewCount ?? null,
      engagement: counts?.engagementCount ?? null,
      comment: counts?.commentCount ?? null,
      interaction: counts?.interactionCount ?? null,
      like: counts?.likeCount ?? null,
      share: counts?.shareCount ?? null,
    },
    lastUpdatedAt: counts?.lastUpdatedAt ?? null,
  };
}
