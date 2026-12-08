import { X } from "lucide-react";

import { SubHeader } from "@/shared/components/app-header";
import { useTranslation } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";

import type { ReactNode } from "react";

const HEADER_CLASS_NAME = {
  default: undefined,
  large: "h-15 pr-2",
};

const CLOSE_BUTTON_CLASS_NAME = {
  default: "tablet:size-12 tablet:[&_svg:not([class*='size-'])]:size-6",
  large: "size-12 [&_svg:not([class*='size-'])]:size-6",
};

interface CreatorPanelProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** large: 모바일에서도 태블릿 이상과 같은 크기의 머리줄·닫기 버튼. */
  headerSize?: keyof typeof HEADER_CLASS_NAME;
}

// 매칭 드로어·전체 화면 패널의 공통 틀(제목 + 닫기). 본문과 하단 버튼은 children이 정함.
export function CreatorPanel({
  title,
  onClose,
  children,
  headerSize = "default",
}: CreatorPanelProps) {
  const { t } = useTranslation();

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <SubHeader
        className={HEADER_CLASS_NAME[headerSize]}
        title={<h2 className="truncate">{title}</h2>}
        actions={
          <Button
            variant="ghost-foreground"
            size="icon"
            className={CLOSE_BUTTON_CLASS_NAME[headerSize]}
            aria-label={t("action.close")}
            onClick={onClose}
          >
            <X />
          </Button>
        }
      />
      {children}
    </div>
  );
}
