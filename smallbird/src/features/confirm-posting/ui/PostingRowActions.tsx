import { ExternalLink, MessageSquareText } from "lucide-react";

import { getCreatorName } from "@/shared/components/progress-list";
import { useTranslation } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";

import type { PostingRow } from "@/entities/campaign-progress";

/** 줄의 포스팅 열기·문의하기 아이콘 버튼. */
export function PostingRowActions({
  row,
  onOpenPosting,
  onOpenInquiry,
}: {
  row: PostingRow;
  onOpenPosting: () => void;
  onOpenInquiry: () => void;
}) {
  const { t } = useTranslation("features/confirm-posting");
  const name = getCreatorName(row);
  return (
    <div className="flex items-center justify-center gap-2">
      <Button
        variant="outline-foreground"
        size="icon-sm"
        aria-label={t("action.openPostingOf", { name })}
        disabled={!row.postingUrl}
        onClick={onOpenPosting}
      >
        <ExternalLink />
      </Button>
      <Button
        variant="outline-foreground"
        size="icon-sm"
        aria-label={t("action.inquiryOf", { name })}
        disabled={row.manuscriptMapId === null}
        onClick={onOpenInquiry}
      >
        <MessageSquareText />
      </Button>
    </div>
  );
}
