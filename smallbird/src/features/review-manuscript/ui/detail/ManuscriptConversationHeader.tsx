import { ChevronLeft, NotepadText } from "lucide-react";

import { FullTextHint } from "@/shared/components/full-text-hint";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

interface ManuscriptConversationHeaderProps {
  title: string;
  isMobile: boolean;
  /** MO "<"(목록으로). */
  onBack?: () => void;
  onClickMemo: () => void;
  /** TAB·MO "상세 정보". PC는 오른쪽에 늘 보여 없음. */
  onClickInfo?: () => void;
}

// 원고 대화 머리줄. PC·TAB은 [제목 … 메모 (상세 정보)], MO 시안은 [< 제목] 줄 → [메모 · 상세 정보] 반반 줄(위 8·좌우 16·아래 12, 줄 사이 8).
export function ManuscriptConversationHeader({
  title,
  isMobile,
  onBack,
  onClickMemo,
  onClickInfo,
}: ManuscriptConversationHeaderProps) {
  const { t } = useTranslation("features/review-manuscript");
  const { t: tCommon } = useTranslation();
  const memoButton = (
    <Button variant="outline-foreground" size="sm" onClick={onClickMemo}>
      <NotepadText />
      {t("detail.memo")}
    </Button>
  );
  const infoButton = onClickInfo && (
    <Button variant="outline-foreground" size="sm" onClick={onClickInfo}>
      {t("detail.info")}
    </Button>
  );

  if (!isMobile) {
    return (
      <header className="flex h-15 shrink-0 items-center gap-3 border-b bg-background px-5">
        <h3 className="min-w-0 flex-1 ds-text-base-7-semibold">
          <FullTextHint text={title} overflow="ellipsis" />
        </h3>
        {memoButton}
        {infoButton}
      </header>
    );
  }
  return (
    <header className="flex shrink-0 flex-col gap-2 border-b bg-background px-4 pt-2 pb-3">
      <div className="flex items-center gap-2">
        {onBack && (
          <Button
            variant="outline-foreground"
            size="icon-sm"
            aria-label={tCommon("action.back")}
            onClick={onBack}
          >
            <ChevronLeft />
          </Button>
        )}
        <h3 className="min-w-0 flex-1 ds-text-base-7-semibold">
          <FullTextHint text={title} overflow="ellipsis" />
        </h3>
      </div>
      {/* 상세 정보가 없으면(제안 번호 없음) 메모 하나로 폭 전체. */}
      <div
        className={cn("grid gap-2", infoButton ? "grid-cols-2" : "grid-cols-1")}
      >
        {memoButton}
        {infoButton}
      </div>
    </header>
  );
}
