import { describe, expect, it } from "vitest";

import { getBookmarkPlatformIdx } from "./bookmark-platform";

import type { CampaignDetail } from "@/entities/campaign";

const detailOf = (platform: string | null) =>
  ({ draft: { creator: { platform } } }) as unknown as CampaignDetail;

describe("getBookmarkPlatformIdx", () => {
  it.each([
    ["INSTAGRAM", 1],
    ["REELS", 1],
    ["NAVER_BLOG", 2],
    ["SHORTS", 3],
    ["X", 4],
    ["TIKTOK", 5],
    ["FACEBOOK", 11],
  ])("%s → %i", (platform, idx) => {
    expect(getBookmarkPlatformIdx(detailOf(platform))).toBe(idx);
  });

  it("플랫폼이 없으면 거르지 않는다", () => {
    expect(getBookmarkPlatformIdx(detailOf(null))).toBeUndefined();
  });
});
