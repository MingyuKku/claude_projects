import type { CampaignPlatform } from "./input-codes";
import type { PlatformIconName } from "@/shared/components/platform-icon";

/** 캠페인 플랫폼 코드 → 공용 플랫폼 아이콘. 숏츠는 유튜브, 릴스는 인스타그램 로고를 씀. */
export const CAMPAIGN_PLATFORM_ICON_NAMES = {
  INSTAGRAM: "instagram",
  NAVER_BLOG: "naver",
  FACEBOOK: "facebook",
  YOUTUBE: "youtube",
  TIKTOK: "tiktok",
  X: "x",
  SHORTS: "youtube",
  REELS: "instagram",
} as const satisfies Record<CampaignPlatform, PlatformIconName>;
