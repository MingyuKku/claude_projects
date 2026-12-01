import { Download, Pencil } from "lucide-react";

import { useTranslation } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";

interface ManuscriptSubmitCardProps {
  canDecide: boolean;
  onEdit: () => void;
  onApprove: () => void;
}

// 대화 안 원고 카드(시안 190): 제목·내려받기 + 수정·원고 승인.
export function ManuscriptSubmitCard({
  canDecide,
  onEdit,
  onApprove,
}: ManuscriptSubmitCardProps) {
  const { t } = useTranslation("features/review-manuscript");
  return (
    <div className="flex w-47.5 flex-col gap-4 rounded-md border bg-background p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 truncate ds-text-sm-none-medium">
          {t("detail.card.title")}
        </p>
        {/* 무엇을 받는지·API가 없음(B-37). */}
        <Button
          variant="ghost-foreground"
          size="icon-xs"
          disabled
          aria-label={t("detail.card.download")}
        >
          <Download />
        </Button>
      </div>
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
    </div>
  );
}
