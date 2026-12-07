import type { CampaignDetail, CampaignPlatform } from "@/entities/campaign";
import type { GroupBuyMetricSet } from "@/entities/creator";

// 요구명세에 없는 페이스북은 인스타그램과 같게 둠.
const METRIC_SETS: Record<CampaignPlatform, GroupBuyMetricSet> = {
  INSTAGRAM: "social",
  REELS: "social",
  X: "social",
  FACEBOOK: "social",
  YOUTUBE: "video",
  SHORTS: "video",
  TIKTOK: "video",
  NAVER_BLOG: "blog",
};

/** 공구형 캠페인 탐색 표의 칸 구성. 브랜드형이면 undefined. */
export function getGroupBuyMetricSet(detail: CampaignDetail) {
  if (detail.productType !== "GROUP_BUY") return undefined;
  return METRIC_SETS[detail.draft.creator.platform ?? "INSTAGRAM"];
}
