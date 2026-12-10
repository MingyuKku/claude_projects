import { LoaderCircle, Paperclip } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useRefreshCampaignDetail } from "@/entities/campaign";
import {
  approveManuscript,
  sendManuscriptAttachment,
  sendManuscriptMessage,
  useManuscriptConversation,
} from "@/entities/campaign-progress";
import { LoadError } from "@/entities/creator";
import { isApiError } from "@/shared/api";
import { ScrollPanel } from "@/shared/components/scroll-panel";
import { TextField } from "@/shared/components/text-field";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { Button } from "@/shared/ui/button";

import { ManuscriptChatList } from "./ManuscriptChatList";
import { ManuscriptConversationHeader } from "./ManuscriptConversationHeader";
import { ManuscriptSubmitCard } from "./ManuscriptSubmitCard";

import type {
  ManuscriptRow,
  ManuscriptSubmission,
} from "@/entities/campaign-progress";

const MESSAGE_MAX_LENGTH = 3000;
const CONFLICT_STATUS = 409;
const ATTACH_ACCEPT =
  "image/*,.pdf,.doc,.docx,.hwp,.hwpx,.xls,.xlsx,.ppt,.pptx,.txt";

/**
 * 광고주가 아직 결정하지 않은 회차: 제출됨(CHECK), 직권 수정을 시작해 임시 저장만 한 상태(EDITING).
 * 수정 요청을 보낸 뒤(PROCEEDING)·승인 뒤는 결정이 끝난 것(B-9).
 */
const UNDECIDED_STATUSES = ["CHECK", "EDITING"];

interface ManuscriptConversationProps {
  campaignIdx: number;
  /** 대화 상대(원고·포스팅 줄 모두 이 값만 씀). */
  row: Pick<ManuscriptRow, "handle" | "nickname" | "profileImageUrl"> & {
    manuscriptMapId: number;
    /** 대화 속 제안 카드의 제목·진행 내용을 채움. 없으면 카드 제목은 화면 제목. */
    proposalIdx?: number | null;
  };
  title: string;
  myName: string;
  isReadOnly: boolean;
  /** 머리줄 "메모". 없으면 머리줄을 그리지 않음(포스팅 확인 문의처럼 대화만 쓸 때). */
  onClickMemo?: () => void;
  /** TAB·MO "상세 정보"(크리에이터 정보 화면으로). PC는 오른쪽에 늘 보여 없음. */
  onClickInfo?: () => void;
  /** MO 머리줄 "<"(목록으로). */
  onBack?: () => void;
  layout: "desktop" | "tablet" | "mobile";
  /** 승인·전송 뒤 목록 상태를 다시 읽음. */
  onChanged: () => void;
  /** 원고 카드 "수정"(직권 수정 편집기). 없으면 준비 중 안내(포스팅 확인 문의). */
  onEdit?: (isEditing: boolean) => void;
}

// 원고 전달 대화(매칭과 같은 통합 스레드). 메시지 메타가 있으면 제출 메시지마다 원고 카드, 없으면(예전 대화) chat-anchor의 가장 최근 제출에만.
export function ManuscriptConversation({
  campaignIdx,
  row,
  title,
  myName,
  isReadOnly,
  onClickMemo,
  onClickInfo,
  onBack,
  layout,
  onChanged,
  onEdit,
}: ManuscriptConversationProps) {
  const { t } = useTranslation("features/review-manuscript");
  const { t: tCommon } = useTranslation();
  const mapId = row.manuscriptMapId;
  const { conversation, error, mutate } = useManuscriptConversation(
    campaignIdx,
    mapId,
  );
  const refreshCampaignDetail = useRefreshCampaignDetail(campaignIdx);
  const [text, setText] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [isApprovedOpen, setIsApprovedOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const messageCount = conversation?.messages.length;
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messageCount]);

  async function run(action: () => Promise<void>, onDone?: () => void) {
    setIsBusy(true);
    try {
      await action();
      onDone?.();
      await mutate();
      onChanged();
    } catch (actionError) {
      // 미신청 캠페인·스레드 없음·이미 결정된 원고는 서버가 409로 막음.
      toast.error(
        t(
          isApiError(actionError) && actionError.status === CONFLICT_STATUS
            ? "detail.conflict"
            : "detail.failed",
        ),
      );
    } finally {
      setIsBusy(false);
    }
  }

  const canWrite = !isReadOnly && !isBusy;
  const canDecide =
    canWrite && conversation !== undefined && !conversation.isApproved;
  const send = () => {
    const body = text.trim();
    if (!body || !canWrite) return;
    void run(
      () => sendManuscriptMessage(campaignIdx, mapId, body),
      () => setText(""),
    );
  };

  const isMobile = layout === "mobile";
  const card = (submission: ManuscriptSubmission | null, isMine: boolean) => (
    <ManuscriptSubmitCard
      campaignIdx={campaignIdx}
      manuscriptMapId={submission?.manuscriptMapId ?? mapId}
      title={submission?.title ?? null}
      // 회차 정보 없는 예전 대화의 카드는 크리에이터 제출이라 원본.
      version={submission?.version ?? "ORIGINAL"}
      isMobile={isMobile}
      isMine={isMine}
      // 회차 정보가 없는 예전 대화는 가장 최근 제출에만 카드를 붙여 결정 버튼을 보임.
      // 결정은 지금 연 회차에만(승인·수정 API가 이 회차 기준).
      isDecisionShown={
        !submission ||
        // 광고주 직권 수정 완료 카드는 내려받기만(결정은 크리에이터 제출 카드에서).
        (submission.version === "ORIGINAL" &&
          UNDECIDED_STATUSES.includes(submission.status) &&
          submission.manuscriptMapId === mapId)
      }
      canDecide={canDecide}
      onEdit={() =>
        onEdit
          ? onEdit(conversation?.isEditing ?? false)
          : toast(tCommon("status.comingSoon"))
      }
      onApprove={() =>
        void run(
          () => approveManuscript(campaignIdx, mapId),
          () => {
            setIsApprovedOpen(true);
            refreshCampaignDetail();
          },
        )
      }
    />
  );

  function renderBody() {
    if (error && !conversation) {
      return <LoadError onClickRetry={() => void mutate()} />;
    }
    if (!conversation) {
      return (
        <LoaderCircle
          aria-label={t("detail.loading")}
          className="m-auto size-6 animate-spin text-muted-foreground"
        />
      );
    }
    return (
      <>
        <ManuscriptChatList
          conversation={conversation}
          row={row}
          myName={myName}
          title={title}
          isMobile={isMobile}
          renderSubmitCard={card}
        />
        <div ref={endRef} />
      </>
    );
  }

  return (
    <section
      aria-label={title}
      className={cn(
        "flex min-h-0 flex-1 flex-col overflow-hidden bg-muted",
        // MO 시안: 테두리 상자 없이 화면 폭 가득.
        !isMobile && "rounded-lg border",
      )}
    >
      {onClickMemo && (
        <ManuscriptConversationHeader
          title={title}
          isMobile={isMobile}
          onBack={onBack}
          onClickMemo={onClickMemo}
          onClickInfo={onClickInfo}
        />
      )}
      <ScrollPanel
        className="flex-1"
        contentClassName="flex flex-col gap-4 px-5 pt-5 pb-4"
      >
        {renderBody()}
      </ScrollPanel>
      <form
        className="shrink-0 px-4 pb-4"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <TextField
          variant="count"
          isWide
          maxLength={MESSAGE_MAX_LENGTH}
          value={text}
          disabled={isReadOnly}
          onChange={(event) => setText(event.target.value)}
          aria-label={t("detail.placeholder")}
          placeholder={t("detail.placeholder")}
          leading={
            <Button
              type="button"
              variant="outline-muted"
              size="sm"
              disabled={!canWrite}
              onClick={() => fileRef.current?.click()}
            >
              <Paperclip />
              {t("detail.attach")}
            </Button>
          }
          submit={
            <Button
              type="submit"
              size="sm"
              disabled={!canWrite || !text.trim()}
            >
              {t("detail.send")}
            </Button>
          }
        />
        <input
          ref={fileRef}
          type="file"
          accept={ATTACH_ACCEPT}
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) {
              void run(() =>
                sendManuscriptAttachment(campaignIdx, mapId, file),
              );
            }
          }}
        />
      </form>
      <AlertDialog open={isApprovedOpen} onOpenChange={setIsApprovedOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("detail.approved.title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("detail.approved.description")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction>
              {t("detail.approved.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
