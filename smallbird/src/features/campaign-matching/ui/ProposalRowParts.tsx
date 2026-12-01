import { SquareMenu } from "lucide-react";

import { isPayableProposal } from "@/entities/campaign-progress";
import { toMatchingPlatform } from "@/entities/platform";
import { PlatformIcon } from "@/shared/components/platform-icon";
import { useTranslation } from "@/shared/i18n";
import { Avatar, AvatarImage, AvatarPlaceholder } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui/button";
import { toggleVariants } from "@/shared/ui/toggle";

import { getProposalName } from "../lib/selection";

import type { CampaignProposal } from "@/entities/campaign-progress";

export interface ProposalRowActions {
  onOpenDetail: (proposal: CampaignProposal) => void;
  onPay: (proposal: CampaignProposal) => void;
  /** 종료된 캠페인: 결제 등 동작을 막음(조회만). */
  isReadOnly: boolean;
}

export function ProposalAvatar({
  proposal,
  size,
}: {
  proposal: CampaignProposal;
  size: "sm" | "md";
}) {
  return (
    <Avatar size={size}>
      <AvatarImage src={proposal.profileImageUrl ?? undefined} alt="" />
      <AvatarPlaceholder />
    </Avatar>
  );
}

export function ProposalPlatform({ proposal }: { proposal: CampaignProposal }) {
  const platform = toMatchingPlatform(proposal.platformIdx);
  return platform ? (
    <PlatformIcon platform={platform} className="size-6" />
  ) : (
    "-"
  );
}

/** 매칭 내역(아이콘 버튼, 시안 Toggle outline sm 모양). */
export function ProposalDetailToggle({
  proposal,
  onOpenDetail,
}: Pick<ProposalRowActions, "onOpenDetail"> & { proposal: CampaignProposal }) {
  const { t } = useTranslation("features/campaign-matching");
  return (
    // 시안은 Toggle이지만 상세를 여는 버튼이라 모양만 빌려 일반 버튼으로 그림(aria-pressed 없음).
    <button
      type="button"
      className={toggleVariants({ variant: "outline", size: "sm" })}
      aria-label={t("action.detail", { name: getProposalName(proposal) })}
      onClick={() => onOpenDetail(proposal)}
    >
      <SquareMenu aria-hidden />
    </button>
  );
}

/** 결제하기. 결제 대기 행에서만 켜짐(시안: 나머지는 흐린 버튼). */
export function ProposalPayButton({
  proposal,
  onPay,
  isReadOnly,
}: Pick<ProposalRowActions, "onPay" | "isReadOnly"> & {
  proposal: CampaignProposal;
}) {
  const { t } = useTranslation("features/campaign-matching");
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={isReadOnly || !isPayableProposal(proposal)}
      onClick={() => onPay(proposal)}
    >
      {t("action.pay")}
    </Button>
  );
}
