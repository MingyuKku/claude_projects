import { Pencil } from "lucide-react";

import { useTranslation } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";

import { ManuscriptDownloadMenu } from "./ManuscriptDownloadMenu";

interface ManuscriptSubmitCardProps {
  campaignIdx: number;
  /** 내려받을 회차. */
  manuscriptMapId: number;
  /** 원고 제목(없으면 기본 문구). */
  title: string | null;
  /** MO는 내려받기 메뉴를 드로어로. */
  isMobile: boolean;
  /** 결정 전 회차만 수정·원고 승인을 보임. 지난 원고는 내려받기만. */
  isDecisionShown: boolean;
  canDecide: boolean;
  onEdit: () => void;
  onApprove: () => void;
}

// 대화 안 원고 카드(시안 190): 제목·내려받기 + 수정·원고 승인. 결정이 끝난 지난 원고는 내려받기만(시안 주석).
export function ManuscriptSubmitCard({
  campaignIdx,
  manuscriptMapId,
  title,
  isMobile,
  isDecisionShown,
  canDecide,
  onEdit,
  onApprove,
}: ManuscriptSubmitCardProps) {
  const { t } = useTranslation("features/review-manuscript");
  return (
    <div className="flex w-47.5 flex-col gap-4 rounded-md border bg-background p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 truncate ds-text-sm-none-medium">
          {title ?? t("detail.card.title")}
        </p>
        <ManuscriptDownloadMenu
          campaignIdx={campaignIdx}
          manuscriptMapId={manuscriptMapId}
          isDrawer={isMobile}
        />
      </div>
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
    </div>
  );
}
