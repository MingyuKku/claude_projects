import { PlatformIcon } from "@/shared/components/platform-icon";
import { useTranslation } from "@/shared/i18n";
import { EMPTY_VALUE } from "@/shared/lib";

import { CAMPAIGN_PLATFORM_ICON_NAMES } from "../model/platform-icons";

import type { CampaignSummary } from "../model/types";

interface CampaignPlatformTextProps {
  campaign: Pick<CampaignSummary, "platform" | "rawPlatform">;
}

// 플랫폼 로고 + 이름. 모르는 코드는 서버 값을 그대로, 입력 전이면 "-".
export function CampaignPlatformText({ campaign }: CampaignPlatformTextProps) {
  const { t } = useTranslation("entities/campaign");

  if (!campaign.platform) return <>{campaign.rawPlatform ?? EMPTY_VALUE}</>;

  return (
    <span className="flex items-center gap-2">
      <PlatformIcon
        platform={CAMPAIGN_PLATFORM_ICON_NAMES[campaign.platform]}
        className="size-6"
      />
      {t(`platform.${campaign.platform}`)}
    </span>
  );
}
