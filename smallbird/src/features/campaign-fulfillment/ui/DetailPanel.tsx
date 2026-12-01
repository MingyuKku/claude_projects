import { ChevronLeft, X } from "lucide-react";

import { ScrollPanel } from "@/shared/components/scroll-panel";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

import type { ReactNode } from "react";

interface DetailPanelProps {
  title: string;
  onClose: () => void;
  /** 있으면 제목 앞 "<"(송장 입력에서 조회로 돌아감). */
  onBack?: () => void;
  footer?: ReactNode;
  /** MO 본문 여백·섹션 간격 16, 머리줄 왼쪽 16(매장 방문 상세 시안). 없으면 20. */
  isNarrowOnMobile?: boolean;
  children: ReactNode;
}

// 시안 Drawer(PC 362)·TAB·MO 전체 화면 공통 틀: 헤더 60 · 내용(여백·섹션 간격 20) · 아래 버튼.
export function DetailPanel({
  title,
  onClose,
  onBack,
  footer,
  isNarrowOnMobile = false,
  children,
}: DetailPanelProps) {
  const { t: tCommon } = useTranslation();
  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <header
        className={cn(
          "flex h-15 shrink-0 items-center gap-2 border-b py-1.5 pr-2 pl-5",
          isNarrowOnMobile && "pl-4 tablet:pl-5",
        )}
      >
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
        <h2 className="min-w-0 flex-1 truncate ds-text-base-none-semibold">
          {title}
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
      <ScrollPanel
        className="flex-1"
        contentClassName={cn(
          "flex flex-col gap-5 p-5",
          isNarrowOnMobile && "gap-4 p-4 tablet:gap-5 tablet:p-5",
        )}
      >
        {children}
      </ScrollPanel>
      {footer && (
        <footer
          className={cn("shrink-0 p-5", isNarrowOnMobile && "p-4 tablet:p-5")}
        >
          {footer}
        </footer>
      )}
    </div>
  );
}

/** 제목 + 내용 묶음(시안 Heading3 14/600, 간격 16). */
export function DetailSection({
  title,
  action,
  className,
  children,
}: {
  title: string;
  action?: ReactNode;
  /** 간격이 시안마다 다를 때(기본 16). */
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("flex flex-col gap-4", className)}>
      <div
        className={cn(
          "flex items-center justify-between gap-2",
          action && "min-h-7",
        )}
      >
        <h3 className="ds-text-sm-none-semibold">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/** "항목 … 값" 한 줄(14/500 회색 · 14/400). */
export function DetailInfoRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-5 items-center justify-between gap-4">
      <span className="shrink-0 ds-text-sm-none-medium text-muted-foreground">
        {label}
      </span>
      <span className="min-w-0 text-right ds-text-sm-none-normal wrap-anywhere break-keep">
        {children}
      </span>
    </div>
  );
}
