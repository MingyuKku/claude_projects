import { ChevronLeft, X } from "lucide-react";
import { useEffect, useState } from "react";

import { EmptyState } from "@/shared/components/empty-state";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

import { ManuscriptConversation } from "./ManuscriptConversation";
import { ManuscriptConversationHeader } from "./ManuscriptConversationHeader";
import { PostitPanel } from "./PostitPanel";

import type { ManuscriptRow } from "@/entities/campaign-progress";
import type { ReactNode } from "react";

type Side = "info" | "memo";
type CompactView = "chat" | Side;

interface ManuscriptDetailProps {
  campaignIdx: number;
  row: ManuscriptRow;
  campaignName: string;
  myName: string;
  isReadOnly: boolean;
  layout: "desktop" | "tablet" | "mobile";
  /** 크리에이터 정보 패널(매칭 상세와 같은 부품, 페이지가 넘김). 제안 번호가 없으면 null. */
  renderCreatorInfo: (
    proposalIdx: number,
    hasHeader: boolean,
    className?: string,
  ) => ReactNode;
  onClose: () => void;
  /** PC에서 응대 메모를 열고 닫을 때(시안: 메모가 열리면 드로어 810 → 918). */
  onMemoOpenChange?: (isOpen: boolean) => void;
  onChanged: () => void;
}

// 원고 상세보기(PC 드로어 810: 대화 + 오른쪽 크리에이터 정보/응대 메모, TAB·MO 목록을 덮는 전체 화면).
export function ManuscriptDetail({
  campaignIdx,
  row,
  campaignName,
  myName,
  isReadOnly,
  layout,
  renderCreatorInfo,
  onClose,
  onMemoOpenChange,
  onChanged,
}: ManuscriptDetailProps) {
  const { t } = useTranslation("features/review-manuscript");
  const { t: tCommon } = useTranslation();
  const isDesktop = layout === "desktop";
  const [side, setSide] = useState<Side>("info");
  const [view, setView] = useState<CompactView>("chat");
  const [draft, setDraft] = useState<{ text: string; key: number } | null>(
    null,
  );
  const isMobile = layout === "mobile";
  const changeSide = (next: Side) => {
    setSide(next);
    onMemoOpenChange?.(next === "memo");
  };
  // 화면 폭이 바뀌어 다시 그려지거나 닫히면 메모 폭도 되돌림(side는 "info"로 다시 시작).
  useEffect(() => () => onMemoOpenChange?.(false), [onMemoOpenChange]);
  const openMemo = () => (isDesktop ? changeSide("memo") : setView("memo"));
  const backToInfo = () => (isDesktop ? changeSide("info") : setView("chat"));

  const manuscriptMapId = row.manuscriptMapId;
  const onClickInfo =
    !isDesktop && row.proposalIdx !== null ? () => setView("info") : undefined;
  const onBack = isMobile ? onClose : undefined;
  const conversation =
    manuscriptMapId === null ? (
      // 운영이 아직 원고를 전달하지 않아 상세 키가 없음. 머리줄(메모·상세 정보)은 남김.
      <section
        aria-label={campaignName}
        className={cn(
          "flex min-h-0 flex-1 flex-col overflow-hidden",
          !isMobile && "rounded-lg border",
        )}
      >
        <ManuscriptConversationHeader
          title={campaignName}
          isMobile={isMobile}
          onBack={onBack}
          onClickMemo={openMemo}
          onClickInfo={onClickInfo}
        />
        <div className="flex flex-1 items-center justify-center">
          <EmptyState type="no-list" title={t("detail.notDelivered")} />
        </div>
      </section>
    ) : (
      <ManuscriptConversation
        campaignIdx={campaignIdx}
        row={{ ...row, manuscriptMapId }}
        title={campaignName}
        myName={myName}
        isReadOnly={isReadOnly}
        draft={draft}
        onClickMemo={openMemo}
        onClickInfo={onClickInfo}
        onBack={onBack}
        layout={layout}
        onChanged={onChanged}
      />
    );
  const postit = (
    <PostitPanel
      campaignIdx={campaignIdx}
      myName={myName}
      onSend={(text) => {
        setDraft((prev) => ({ text, key: (prev?.key ?? 0) + 1 }));
        if (!isDesktop) setView("chat");
      }}
      onClose={backToInfo}
      isPlain={!isDesktop}
      className={isDesktop ? "w-94.75 shrink-0" : "flex-1"}
    />
  );
  const info =
    row.proposalIdx === null
      ? null
      : renderCreatorInfo(
          row.proposalIdx,
          isDesktop,
          // TAB·MO 시안: 머리줄 아래 구분선만 있고 테두리 상자 없음.
          isDesktop ? undefined : "rounded-none border-0 border-t",
        );

  // MO 시안 머리줄 54, PC·TAB 60.
  const header = (
    <header className="flex h-13.5 shrink-0 items-center gap-3 border-b py-1.5 pr-1 pl-4 tablet:h-15 tablet:pr-2 tablet:pl-5">
      <h2 className="min-w-0 flex-1 truncate ds-text-base-none-semibold">
        {t("detail.title")}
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
  );
  // TAB·MO 크리에이터 정보·응대 메모: [< 제목] 줄(시안 MO 위 8·좌우 16·아래 12). TAB 시안은 없어 MO와 같게 둠.
  const subHeader = (title: string) => (
    <div className="flex shrink-0 items-center gap-2 bg-background px-4 pt-2 pb-3">
      <Button
        variant="outline-foreground"
        size="icon-sm"
        aria-label={tCommon("action.back")}
        onClick={() => setView("chat")}
      >
        <ChevronLeft />
      </Button>
      <h3 className="min-w-0 flex-1 truncate ds-text-base-7-semibold">
        {title}
      </h3>
    </div>
  );

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      {header}
      {isDesktop ? (
        <div className="flex min-h-0 flex-1 gap-4 px-5 pt-4 pb-5">
          {conversation}
          {side === "memo" ? postit : info}
        </div>
      ) : (
        <div
          className={cn(
            "flex min-h-0 flex-1 flex-col",
            // MO 시안: 대화·정보·메모 모두 화면 폭 가득.
            view === "chat" && "tablet:p-5",
          )}
        >
          {/* 대화는 숨기기만 해 스크롤·입력 중인 글을 남김. */}
          <div
            hidden={view !== "chat"}
            className="flex min-h-0 flex-1 flex-col"
          >
            {conversation}
          </div>
          {view === "info" && (
            <>
              {subHeader(t("detail.creatorInfo"))}
              {info}
            </>
          )}
          {view === "memo" && (
            <>
              {subHeader(t("postit.title"))}
              {postit}
            </>
          )}
        </div>
      )}
    </div>
  );
}
