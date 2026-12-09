import { CreatorChannelButton } from "@/entities/creator";
import { toMatchingPlatform } from "@/entities/platform";
import { FullTextHint } from "@/shared/components/full-text-hint";
import {
  CreatorAvatar,
  getCreatorName,
} from "@/shared/components/progress-list";
import { Separator } from "@/shared/ui/separator";

import type { FulfillmentCreator } from "@/entities/campaign-progress";
import type { ReactNode } from "react";

interface CreatorInfoCardProps {
  creator: FulfillmentCreator & { platformUrl?: string | null };
  statusLabel: string;
  status: ReactNode;
}

// 시안 InfluencerSummary: 프로필(아바타 64 · 이름 · 핸들 · 채널 버튼) / 구분선 / 상태 한 줄.
// 원본 채널 주소가 API에 없어 채널 버튼은 꺼 둠.
export function CreatorInfoCard({
  creator,
  statusLabel,
  status,
}: CreatorInfoCardProps) {
  return (
    <div className="flex flex-col gap-4 rounded-md border p-4">
      <div className="flex items-center gap-4 py-2">
        <CreatorAvatar creator={creator} size="2xl" />
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
          <FullTextHint
            text={getCreatorName(creator)}
            overflow="ellipsis"
            className="ds-text-sm-none-semibold"
          />
          <FullTextHint
            text={`@${creator.handle}`}
            overflow="ellipsis"
            className="ds-text-sm-none-normal text-muted-foreground"
          />
          <CreatorChannelButton
            platform={{
              platformIdx: creator.platformIdx,
              code: toMatchingPlatform(creator.platformIdx),
              name: "",
            }}
            url={creator.platformUrl ?? null}
            size="xs"
          />
        </div>
      </div>
      <Separator />
      <div className="flex items-center justify-between gap-2">
        <span className="ds-text-sm-none-medium text-muted-foreground">
          {statusLabel}
        </span>
        {status}
      </div>
    </div>
  );
}
