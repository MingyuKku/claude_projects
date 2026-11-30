import { FloatingButton } from "@/shared/components/floating-button";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";

interface RecommendAssistantButtonProps {
  onClick: () => void;
  /** 자리를 바꿀 때(캠페인 진행 TAB은 사이드바 아래). */
  className?: string;
}

// 목록 영역(relative) 왼쪽 아래. MO는 하단 선택 바 위, TAB은 선택 바 줄에 겹침.
export function RecommendAssistantButton({
  className,
  ...props
}: RecommendAssistantButtonProps) {
  const { t } = useTranslation("features/recommend-creators");
  return (
    <FloatingButton
      aria-label={t("title")}
      className={cn(
        "absolute bottom-0 left-0 z-10 tablet:-bottom-14.5",
        className,
      )}
      {...props}
    />
  );
}
