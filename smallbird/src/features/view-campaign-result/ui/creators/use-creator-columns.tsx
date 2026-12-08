import { PlatformIcon } from "@/shared/components/platform-icon";
import { formatNumber, useTranslation } from "@/shared/i18n";

import type { CampaignPlatform } from "@/entities/campaign";
import type {
  CreatorPerformanceMetrics,
  CreatorPerformanceRow,
} from "@/entities/campaign-progress";
import type { PlatformIconName } from "@/shared/components/platform-icon";
import type { ProgressListColumn } from "@/shared/components/progress-list";

const METRIC_KEYS: (keyof CreatorPerformanceMetrics)[] = [
  "view",
  "engagement",
  "comment",
  "interaction",
  "like",
  "share",
];

const METRIC_COLUMN_CLASS_NAME = "w-21.75";
const INTERACTION_COLUMN_CLASS_NAME = "w-27.25";

// ponytail: 플랫폼 칸은 캠페인 등록 플랫폼 로고(서버 플랫폼 이름은 형식 미정). 행마다 다르면 서버 값으로 바꿈.
export const PLATFORM_ICONS: Record<CampaignPlatform, PlatformIconName> = {
  INSTAGRAM: "instagram",
  REELS: "instagram",
  NAVER_BLOG: "naver",
  FACEBOOK: "facebook",
  YOUTUBE: "youtube",
  SHORTS: "youtube",
  TIKTOK: "tiktok",
  X: "x",
};

/** 크리에이터별 성과 표 칸. 수집 안 된 값은 "-", 실제 0은 "0". */
export function useCreatorColumns(
  platform: CampaignPlatform | null,
): ProgressListColumn<CreatorPerformanceRow>[] {
  const { t } = useTranslation("features/view-campaign-result");
  return [
    {
      id: "platform",
      header: t("creators.column.platform"),
      className: METRIC_COLUMN_CLASS_NAME,
      isCentered: true,
      render: () =>
        platform ? (
          <PlatformIcon
            platform={PLATFORM_ICONS[platform]}
            // 시안 24.
            className="inline-block size-6"
          />
        ) : (
          "-"
        ),
    },
    ...METRIC_KEYS.map((key) => ({
      id: key,
      header: t(`creators.column.${key}`),
      className:
        key === "interaction"
          ? INTERACTION_COLUMN_CLASS_NAME
          : METRIC_COLUMN_CLASS_NAME,
      isCentered: true,
      render: (row: CreatorPerformanceRow) => {
        const value = row.metrics[key];
        return value === null ? "-" : formatNumber(value);
      },
    })),
  ];
}
