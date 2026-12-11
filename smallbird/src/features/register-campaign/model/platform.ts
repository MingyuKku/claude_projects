import type {
  CampaignPlatform,
  CampaignProductType,
} from "@/entities/campaign";

export const PLATFORM_LABEL_KEYS = {
  INSTAGRAM: "platform.INSTAGRAM",
  NAVER_BLOG: "platform.NAVER_BLOG",
  FACEBOOK: "platform.FACEBOOK",
  YOUTUBE: "platform.YOUTUBE",
  TIKTOK: "platform.TIKTOK",
  X: "platform.X",
  SHORTS: "platform.SHORTS",
  REELS: "platform.REELS",
} as const satisfies Record<CampaignPlatform, string>;

/** 3단계 플랫폼 순서. 브랜드형·공구형이 같음. */
export const CAMPAIGN_PLATFORM_OPTIONS = [
  "INSTAGRAM",
  "NAVER_BLOG",
  "FACEBOOK",
  "YOUTUBE",
  "TIKTOK",
  "X",
  "SHORTS",
  "REELS",
] as const satisfies readonly CampaignPlatform[];

/** 공구형은 "네이버 블로그", 그 밖은 "블로그"로 보임. */
export function getPlatformLabelKey(
  platform: CampaignPlatform,
  productType: CampaignProductType | null,
) {
  if (productType === "GROUP_BUY" && platform === "NAVER_BLOG") {
    return "platformGroupBuy.NAVER_BLOG";
  }
  return PLATFORM_LABEL_KEYS[platform];
}
