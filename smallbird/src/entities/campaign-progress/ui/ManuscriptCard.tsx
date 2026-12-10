import { FullTextHint } from "@/shared/components/full-text-hint";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";

import { ManuscriptDownloadMenu } from "./ManuscriptDownloadMenu";

import type { ReactNode } from "react";

interface ManuscriptCardProps {
  campaignIdx: number;
  /** 내려받을 회차. */
  manuscriptMapId: number;
  /** 원고 제목(없으면 기본 문구). */
  title: string | null;
  /** 내려받는 버전(크리에이터 제출은 ORIGINAL, 광고주 직권 수정 완료는 CLIENT_EDIT). */
  version: string;
  /** MO는 내려받기 메뉴를 드로어로. */
  isMobile: boolean;
  /** 내 메시지 아래면 오른쪽에 붙임. */
  isMine: boolean;
  /** 화면별 말풍선 아바타 폭이 달라 들여쓰기를 덮을 때(기본 아바타 40 + 간격 8). */
  className?: string;
  /** 카드 아래 버튼 줄(원고 상세의 수정·원고 승인). 없으면 내려받기만. */
  children?: ReactNode;
}

export function ManuscriptCard({
  campaignIdx,
  manuscriptMapId,
  title,
  version,
  isMobile,
  isMine,
  className,
  children,
}: ManuscriptCardProps) {
  const { t } = useTranslation("entities/campaign-progress");
  // 제출 말풍선 아래, 아바타 자리만큼 들여 씀.
  return (
    <div className={cn(isMine ? "self-end pr-12" : "pl-12", className)}>
      <div className="flex w-47.5 flex-col gap-4 rounded-md border bg-background p-4">
        <div className="flex items-center justify-between gap-2">
          <FullTextHint
            text={title ?? t("card.title")}
            overflow="ellipsis"
            className="min-w-0 ds-text-sm-none-medium"
          />
          <ManuscriptDownloadMenu
            campaignIdx={campaignIdx}
            manuscriptMapId={manuscriptMapId}
            isDrawer={isMobile}
            version={version}
          />
        </div>
        {children}
      </div>
    </div>
  );
}
