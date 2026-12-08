import { ExternalLink, X } from "lucide-react";
import { useState } from "react";

import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";

import type { PostingRow } from "@/entities/campaign-progress";
import type { ReactNode } from "react";

/** 크리에이터 정보 패널(매칭 상세와 같은 부품, 페이지가 넘김). */
export type RenderCreatorInfo = (
  proposalIdx: number,
  hasHeader: boolean,
  className?: string,
) => ReactNode;

interface PostingInquiryProps {
  row: PostingRow;
  canApprove: boolean;
  layout: "desktop" | "tablet" | "mobile";
  renderConversation: (
    row: PostingRow & { manuscriptMapId: number },
    layout: "desktop" | "tablet" | "mobile",
  ) => ReactNode;
  renderCreatorInfo: RenderCreatorInfo;
  onOpenPosting: () => void;
  onApprove: () => void;
  onClose: () => void;
}

// 포스팅 확인 문의하기(5단계와 같은 통합 채팅 + 포스팅 확인·완료 승인하기).
// PC는 오른쪽에 크리에이터 정보, TAB·MO는 "크리에이터 채팅 / 크리에이터 정보" 탭(시안 13709:349757). 정보는 제안 번호가 있을 때만.
export function PostingInquiry({
  row,
  layout,
  canApprove,
  renderConversation,
  renderCreatorInfo,
  onOpenPosting,
  onApprove,
  onClose,
}: PostingInquiryProps) {
  const { t } = useTranslation("features/confirm-posting");
  const { t: tCommon } = useTranslation();
  const manuscriptMapId = row.manuscriptMapId;
  const isDesktop = layout === "desktop";
  const isMobile = layout === "mobile";
  const [tab, setTab] = useState<"chat" | "info">("chat");
  const info =
    row.proposalIdx === null
      ? null
      : renderCreatorInfo(
          row.proposalIdx,
          isDesktop,
          isDesktop ? "w-69.25 shrink-0" : "flex-1",
        );
  const chat = (
    <div className="flex min-h-0 flex-1 flex-col gap-5">
      {manuscriptMapId !== null && (
        // MO 대화 부품은 원고 화면용이라 테두리가 없어, 문의 화면은 바깥에서 상자를 그림.
        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col",
            isMobile && "overflow-hidden rounded-lg border",
          )}
        >
          {renderConversation({ ...row, manuscriptMapId }, layout)}
        </div>
      )}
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
        <Button className="flex-1" disabled={!canApprove} onClick={onApprove}>
          {t("approve.actionLong")}
        </Button>
      </div>
    </div>
  );
  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <header
        className={cn(
          "flex shrink-0 items-center border-b py-1.5",
          isMobile ? "h-13.5 gap-2 pr-1 pl-4" : "h-15 gap-3 pr-2 pl-5",
        )}
      >
        <h2 className="min-w-0 flex-1 truncate ds-text-base-none-semibold">
          {t("inquiry.title")}
        </h2>
        <Button
          variant="ghost-foreground"
          size="icon"
          className={
            isMobile
              ? "size-10 [&_svg:not([class*='size-'])]:size-4"
              : "size-12 [&_svg:not([class*='size-'])]:size-6"
          }
          aria-label={tCommon("action.close")}
          onClick={onClose}
        >
          <X />
        </Button>
      </header>
      {isDesktop || !info ? (
        <div
          className={cn(
            "flex min-h-0 flex-1 gap-4 pb-5",
            isMobile ? "px-4 pt-2" : "px-5 pt-4",
          )}
        >
          {chat}
          {isDesktop && info}
        </div>
      ) : (
        <Tabs
          value={tab}
          onValueChange={(next) => setTab(next === "info" ? "info" : "chat")}
          className={cn(
            "flex min-h-0 flex-1 flex-col gap-4 pb-5 tablet:gap-5",
            isMobile ? "px-4 pt-2" : "px-5 pt-1",
          )}
        >
          <TabsList variant="line" className="w-full justify-start">
            <TabsTrigger value="chat" className="flex-none">
              {t("inquiry.tab.chat")}
            </TabsTrigger>
            <TabsTrigger value="info" className="flex-none">
              {t("inquiry.tab.info")}
            </TabsTrigger>
          </TabsList>
          {/* 탭을 바꿔도 입력 중인 메시지·메모와 대화 스크롤이 남게 숨기기만 함(매칭 상세와 같음). */}
          <TabsContent
            value="chat"
            forceMount
            hidden={tab !== "chat"}
            className="flex min-h-0 flex-1 flex-col"
          >
            {chat}
          </TabsContent>
          <TabsContent
            value="info"
            forceMount
            hidden={tab !== "info"}
            className="flex min-h-0 flex-1 flex-col"
          >
            {info}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
