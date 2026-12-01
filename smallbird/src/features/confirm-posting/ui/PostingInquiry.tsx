import { ExternalLink, X } from "lucide-react";

import { useTranslation } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";

import type { PostingRow } from "@/entities/campaign-progress";
import type { ReactNode } from "react";

interface PostingInquiryProps {
  row: PostingRow;
  canApprove: boolean;
  layout: "desktop" | "tablet" | "mobile";
  renderConversation: (
    row: PostingRow & { manuscriptMapId: number },
    layout: "desktop" | "tablet" | "mobile",
  ) => ReactNode;
  onOpenPosting: () => void;
  onApprove: () => void;
  onClose: () => void;
}

// 포스팅 확인 문의하기(5단계와 같은 통합 채팅 + 포스팅 확인·완료 승인하기).
// 오른쪽 크리에이터 정보는 목록에 제안 번호가 없어(B-40) 아직 두지 않음.
export function PostingInquiry({
  row,
  layout,
  canApprove,
  renderConversation,
  onOpenPosting,
  onApprove,
  onClose,
}: PostingInquiryProps) {
  const { t } = useTranslation("features/confirm-posting");
  const { t: tCommon } = useTranslation();
  const manuscriptMapId = row.manuscriptMapId;
  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <header className="flex h-15 shrink-0 items-center gap-3 border-b py-1.5 pr-2 pl-5">
        <h2 className="min-w-0 flex-1 truncate ds-text-base-none-semibold">
          {t("inquiry.title")}
        </h2>
        <Button
          variant="ghost-foreground"
          size="icon"
          className="size-12 [&_svg:not([class*='size-'])]:size-6"
          aria-label={tCommon("action.close")}
          onClick={onClose}
        >
          <X />
        </Button>
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-5 px-5 pt-4 pb-5">
        {manuscriptMapId !== null &&
          renderConversation({ ...row, manuscriptMapId }, layout)}
        <div className="flex shrink-0 gap-3">
          <Button
            variant="outline"
            className="flex-1"
            disabled={!row.postingUrl}
            onClick={onOpenPosting}
          >
            {t("action.openPostingLabel")}
            <ExternalLink />
          </Button>
          <Button
            className="flex-1 desktop:flex-[1.5]"
            disabled={!canApprove}
            onClick={onApprove}
          >
            {t("approve.actionLong")}
          </Button>
        </div>
      </div>
    </div>
  );
}
