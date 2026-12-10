import { Pencil } from "lucide-react";

import { ManuscriptCard } from "@/entities/campaign-progress";
import { useTranslation } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";

interface ManuscriptSubmitCardProps {
  campaignIdx: number;
  /** 내려받을 회차. */
  manuscriptMapId: number;
  /** 원고 제목(없으면 기본 문구). */
  title: string | null;
  /** 내려받는 버전(ORIGINAL·CLIENT_EDIT). */
  version: string;
  /** MO는 내려받기 메뉴를 드로어로. */
  isMobile: boolean;
  isMine: boolean;
  /** 결정 전 회차만 수정·원고 승인을 보임. 지난 원고는 내려받기만. */
  isDecisionShown: boolean;
  canDecide: boolean;
  onEdit: () => void;
  onApprove: () => void;
}

// 원고 카드에 수정·원고 승인을 붙임. 결정이 끝난 지난 원고는 내려받기만.
export function ManuscriptSubmitCard({
  campaignIdx,
  manuscriptMapId,
  title,
  version,
  isMobile,
  isMine,
  isDecisionShown,
  canDecide,
  onEdit,
  onApprove,
}: ManuscriptSubmitCardProps) {
  const { t } = useTranslation("features/review-manuscript");
  return (
    <ManuscriptCard
      campaignIdx={campaignIdx}
      manuscriptMapId={manuscriptMapId}
      title={title}
      version={version}
      isMobile={isMobile}
      isMine={isMine}
    >
      {isDecisionShown && (
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="xs"
            className="flex-1"
            disabled={!canDecide}
            onClick={onEdit}
          >
            <Pencil />
            {t("detail.card.edit")}
          </Button>
          <Button
            size="xs"
            className="flex-1"
            disabled={!canDecide}
            onClick={onApprove}
          >
            {t("detail.card.approve")}
          </Button>
        </div>
      )}
    </ManuscriptCard>
  );
}
