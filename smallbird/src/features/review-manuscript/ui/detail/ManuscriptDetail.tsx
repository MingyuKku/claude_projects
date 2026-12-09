import { ChevronLeft, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { useReloadManuscriptConversation } from "@/entities/campaign-progress";
import { EmptyState } from "@/shared/components/empty-state";
import { FullTextHint } from "@/shared/components/full-text-hint";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

import { ManuscriptEditor } from "../editor/ManuscriptEditor";
import { ManuscriptEditorDialogs } from "../editor/ManuscriptEditorDialogs";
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
  /** PC에서 원고 수정 에디터를 열고 닫을 때(시안 드로어 719, 메모와 함께 1018). */
  onEditorOpenChange?: (isOpen: boolean) => void;
  /** 에디터에 고친 내용이 있는지(드로어를 닫을 때 묻기 위해). */
  onEditorDirtyChange?: (isDirty: boolean) => void;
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
  onEditorOpenChange,
  onEditorDirtyChange,
  onChanged,
}: ManuscriptDetailProps) {
  const { t } = useTranslation("features/review-manuscript");
  const { t: tCommon } = useTranslation();
  const reloadConversation = useReloadManuscriptConversation(campaignIdx);
  const isDesktop = layout === "desktop";
  const [side, setSide] = useState<Side>("info");
  const [view, setView] = useState<CompactView>("chat");
  // 직권 수정 에디터. 대화 자리를 덮고, 대화는 숨기기만 해 입력 중인 글을 남김.
  const [editor, setEditor] = useState<{ isEditing: boolean } | null>(null);
  const changeEditor = (next: { isEditing: boolean } | null) => {
    setEditor(next);
    onEditorOpenChange?.(next !== null);
  };
  useEffect(() => () => onEditorOpenChange?.(false), [onEditorOpenChange]);
  // TAB·MO는 에디터 위에도 상세 머리줄의 닫기가 있어, 고친 내용이 있으면 닫기 전에 물음.
  const [isEditorDirty, setIsEditorDirty] = useState(false);
  const [isLeaveOpen, setIsLeaveOpen] = useState(false);
  const changeEditorDirty = useCallback(
    (isDirty: boolean) => {
      setIsEditorDirty(isDirty);
      onEditorDirtyChange?.(isDirty);
    },
    [onEditorDirtyChange],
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
        onClickMemo={openMemo}
        onClickInfo={onClickInfo}
        onBack={onBack}
        layout={layout}
        onChanged={onChanged}
        onEdit={
          isReadOnly ? undefined : (isEditing) => changeEditor({ isEditing })
        }
      />
    );
  const editorView = editor && manuscriptMapId !== null && (
    <ManuscriptEditor
      campaignIdx={campaignIdx}
      manuscriptMapId={manuscriptMapId}
      platform={row.platform}
      isEditing={editor.isEditing}
      layout={layout}
      onClickMemo={openMemo}
      onDirtyChange={changeEditorDirty}
      onClose={() => {
        changeEditor(null);
        if (isDesktop) changeSide("info");
      }}
      onChanged={() => {
        onChanged();
        // 대화는 숨은 채 남아 있어 다시 읽어야 원고 카드 상태(수정 중·결정됨)가 맞음.
        void reloadConversation(manuscriptMapId);
      }}
    />
  );
  const postit = (
    <PostitPanel
      campaignIdx={campaignIdx}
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
        onClick={() => (isEditorDirty ? setIsLeaveOpen(true) : onClose())}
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
      <h3 className="min-w-0 flex-1 ds-text-base-7-semibold">
        <FullTextHint text={title} overflow="ellipsis" />
      </h3>
    </div>
  );

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      {/* PC 에디터는 자기 머리줄(뒤로·메모·임시 저장)만 씀. */}
      {!(isDesktop && editorView) && header}
      {isDesktop ? (
        // 대화는 에디터가 열려도 같은 자리에 숨겨 두어 입력 중인 글을 남김.
        <div
          className={cn(
            "flex min-h-0 flex-1",
            !editorView && "gap-4 px-5 pt-4 pb-5",
          )}
        >
          {editorView}
          <div className={editorView ? "hidden" : "contents"}>
            {conversation}
          </div>
          {editorView
            ? side === "memo" && <div className="flex py-5 pr-5">{postit}</div>
            : side === "memo"
              ? postit
              : info}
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
            hidden={view !== "chat" || editorView !== null}
            className="flex min-h-0 flex-1 flex-col"
          >
            {conversation}
          </div>
          {/* 에디터도 메모·정보를 볼 때 숨기기만 해 고치던 내용을 남김. */}
          {editorView && (
            <div
              hidden={view !== "chat"}
              className="flex min-h-0 flex-1 flex-col"
            >
              {editorView}
            </div>
          )}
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
      <ManuscriptEditorDialogs
        isLeaveOpen={isLeaveOpen}
        onCancelLeave={() => setIsLeaveOpen(false)}
        onLeave={() => {
          setIsLeaveOpen(false);
          onClose();
        }}
      />
    </div>
  );
}
