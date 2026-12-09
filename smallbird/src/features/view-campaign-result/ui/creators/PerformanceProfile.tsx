import { SquareArrowOutUpRight } from "lucide-react";

import { CreatorChannelButton } from "@/entities/creator";
import { FullTextHint } from "@/shared/components/full-text-hint";
import { getCreatorName } from "@/shared/components/progress-list";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Avatar, AvatarImage, AvatarPlaceholder } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui/button";

import { PLATFORM_ICONS } from "./use-creator-columns";

import type { CampaignPlatform } from "@/entities/campaign";
import type { CreatorPerformanceRow } from "@/entities/campaign-progress";

interface PerformanceProfileProps {
  row: CreatorPerformanceRow;
  platform: CampaignPlatform | null;
  /** 폭이 좁은 PC 드로어에서 버튼을 이름 아래 한 줄로 둠. */
  isStackedOnDesktop?: boolean;
}

// 상세·평가 패널의 프로필과 SNS 채널·포스팅 바로가기. 채널 주소는 API에 없어 꺼 둠.
export function PerformanceProfile({
  row,
  platform,
  isStackedOnDesktop = false,
}: PerformanceProfileProps) {
  const { t } = useTranslation("features/view-campaign-result");

  return (
    <section
      className={cn(
        "flex flex-col tablet:flex-row tablet:items-center tablet:justify-between tablet:gap-4",
        isStackedOnDesktop &&
          "desktop:flex-col desktop:items-stretch desktop:gap-0",
      )}
    >
      <div className="flex h-19 min-w-0 items-center gap-3 desktop:h-20">
        <Avatar size="xl">
          <AvatarImage src={row.profileImageUrl ?? undefined} alt="" />
          <AvatarPlaceholder />
        </Avatar>
        <div className="flex min-w-0 flex-col gap-1.5">
          <FullTextHint
            text={getCreatorName(row)}
            overflow="ellipsis"
            className="ds-text-lg-none-semibold"
          />
          <FullTextHint
            text={`@${row.handle}`}
            overflow="ellipsis"
            className="ds-text-base-none-normal text-muted-foreground"
          />
        </div>
      </div>
      <div
        className={cn(
          "flex gap-2 *:flex-1 tablet:shrink-0 tablet:flex-col tablet:*:flex-none",
          isStackedOnDesktop && "desktop:flex-row desktop:*:flex-1",
        )}
      >
        {platform && (
          <CreatorChannelButton
            platform={{ code: PLATFORM_ICONS[platform], name: "" }}
            url={null}
            size="sm"
          />
        )}
        <Button
          variant="outline-foreground"
          size="sm"
          className="h-8.5 desktop:h-9"
          disabled={!row.postingUrl}
          onClick={() =>
            row.postingUrl &&
            window.open(row.postingUrl, "_blank", "noopener,noreferrer")
          }
        >
          {t("rating.openPosting")}
          <SquareArrowOutUpRight />
        </Button>
      </div>
    </section>
  );
}
