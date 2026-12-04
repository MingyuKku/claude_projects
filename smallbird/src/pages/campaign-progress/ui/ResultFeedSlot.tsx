import { useState } from "react";

import { FeedTab } from "@/widgets/creator-detail";

import type { CampaignPlatform } from "@/entities/campaign";
import type { CreatorFeedPost } from "@/entities/creator";
import type { SnsPlatform } from "@/shared/components/cards";

// 매칭 플랫폼 번호(1~5, 서버 고정값)와 코드. 캠페인 결과 피드는 주소가 캠페인·크리에이터라 번호는 캐시 키에만 씀.
const MATCHING_PLATFORMS: Record<
  CampaignPlatform,
  { code: SnsPlatform; platformIdx: number }
> = {
  INSTAGRAM: { code: "instagram", platformIdx: 1 },
  REELS: { code: "instagram", platformIdx: 1 },
  // ponytail: 페이스북은 매칭 플랫폼에 없어 인스타그램 모양으로 그림. 생기면 바꿈.
  FACEBOOK: { code: "instagram", platformIdx: 1 },
  NAVER_BLOG: { code: "naver", platformIdx: 2 },
  YOUTUBE: { code: "youtube", platformIdx: 3 },
  SHORTS: { code: "youtube", platformIdx: 3 },
  X: { code: "x", platformIdx: 4 },
  TIKTOK: { code: "tiktok", platformIdx: 5 },
};

interface ResultFeedSlotProps {
  campaignIdx: number;
  userIdx: number;
  handle: string;
  platform: CampaignPlatform | null;
}

/** 캠페인 결과 크리에이터 상세의 최근 포스팅: 크리에이터 상세의 피드 화면을 그 캠페인·크리에이터로 읽음. */
export function ResultFeedSlot({
  campaignIdx,
  userIdx,
  handle,
  platform,
}: ResultFeedSlotProps) {
  const [post, setPost] = useState<CreatorFeedPost | null>(null);
  const matching = MATCHING_PLATFORMS[platform ?? "INSTAGRAM"];
  return (
    <FeedTab
      target={{ platformIdx: matching.platformIdx, platformId: handle }}
      platformCode={matching.code}
      post={post}
      isCovered={false}
      onSelectPost={setPost}
      scope={{ campaignIdx, userIdx }}
    />
  );
}
