import { X } from "lucide-react";

import { useTranslation } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";

import { STATUS_BY_STAGE } from "../model/constants";

import type { CreatorChatCampaign } from "../model/types";
import type { CreatorChatFilters } from "../model/use-creator-chat-filters";

interface CreatorChatFilterChipsProps {
  filters: CreatorChatFilters;
  campaigns: CreatorChatCampaign[];
  onRemoveStage: () => void;
  onRemoveCampaign: () => void;
}

// 적용한 조건을 칩으로 보이고 ×로 하나씩 풂. 진행 유형 칩은 목록 카드 배지와 같은 이름을 씀.
export function CreatorChatFilterChips({
  filters,
  campaigns,
  onRemoveStage,
  onRemoveCampaign,
}: CreatorChatFilterChipsProps) {
  const { t } = useTranslation("widgets/creator-chat-workspace");
  const { stage, campaignIdx } = filters;

  const chips = [
    stage === undefined
      ? null
      : {
          key: "stage",
          label: t(`status.${STATUS_BY_STAGE[stage]}`),
          onRemove: onRemoveStage,
        },
    campaignIdx === undefined
      ? null
      : {
          key: "campaign",
          label:
            campaigns.find((campaign) => campaign.campaignIdx === campaignIdx)
              ?.name ?? t("filter.campaignFallback", { idx: campaignIdx }),
          onRemove: onRemoveCampaign,
        },
  ].filter((chip) => chip !== null);

  return chips.map((chip) => (
    <Button
      key={chip.key}
      type="button"
      variant="secondary"
      size="xs"
      aria-label={t("filter.removeChip", { name: chip.label })}
      onClick={chip.onRemove}
    >
      {chip.label}
      <X aria-hidden />
    </Button>
  ));
}
