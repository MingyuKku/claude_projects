import type { CampaignDetail, CampaignPlatform } from "@/entities/campaign";

// 매칭 API의 platformIdx(서버 고정값). 릴스·쇼츠는 같은 계정 플랫폼으로 찾음.
const MATCHING_PLATFORM_IDX: Record<CampaignPlatform, number> = {
  INSTAGRAM: 1,
  REELS: 1,
  NAVER_BLOG: 2,
  YOUTUBE: 3,
  SHORTS: 3,
  X: 4,
  TIKTOK: 5,
  FACEBOOK: 11,
};

/** 즐겨찾기 탭을 캠페인 플랫폼으로 거르는 매칭 platformIdx. 플랫폼이 없으면 거르지 않음. */
export function getBookmarkPlatformIdx(detail: CampaignDetail) {
  const platform = detail.draft.creator.platform;
  return platform ? MATCHING_PLATFORM_IDX[platform] : undefined;
}
