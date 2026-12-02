import { LoaderCircle, Paperclip } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  approveManuscript,
  sendManuscriptAttachment,
  sendManuscriptMessage,
  useManuscriptConversation,
} from "@/entities/campaign-progress";
import { LoadError } from "@/entities/creator";
import { isApiError } from "@/shared/api";
import { ChatMessage } from "@/shared/components/chat-message";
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

function formatTime(value: string | null) {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/** 인플루언서가 제출했고 광고주가 아직 결정하지 않은 회차. */
const UNDECIDED_STATUS = "CHECK";

interface ManuscriptConversationProps {
  campaignIdx: number;
  /** 대화 상대(원고·포스팅 줄 모두 이 네 값만 씀). */
  row: Pick<ManuscriptRow, "handle" | "nickname" | "profileImageUrl"> & {
    manuscriptMapId: number;
  };
  title: string;
  myName: string;
  isReadOnly: boolean;
  /** 포스트잇에서 "메모 전송"을 누르면 입력창에 넣을 글(바뀔 때마다 덮어씀). */
  draft: { text: string; key: number } | null;
  /** 머리줄 "메모". 없으면 머리줄을 그리지 않음(포스팅 확인 문의처럼 대화만 쓸 때). */
  onClickMemo?: () => void;
  /** TAB·MO "상세 정보"(크리에이터 정보 화면으로). PC는 오른쪽에 늘 보여 없음. */
  onClickInfo?: () => void;
  /** MO 머리줄 "<"(목록으로). */
  onBack?: () => void;
  layout: "desktop" | "tablet" | "mobile";
  /** 승인·전송 뒤 목록 상태를 다시 읽음. */
  onChanged: () => void;
}

// 원고 전달 대화(매칭과 같은 통합 스레드). 메시지 메타가 있으면 제출 메시지마다 원고 카드, 없으면(예전 대화) chat-anchor의 가장 최근 제출에만.
export function ManuscriptConversation({
  campaignIdx,
  row,
  title,
  myName,
  isReadOnly,
  draft,
  onClickMemo,
  onClickInfo,
  onBack,
  layout,
  onChanged,
}: ManuscriptConversationProps) {
  const { t } = useTranslation("features/review-manuscript");
  const { t: tCommon } = useTranslation();
  const mapId = row.manuscriptMapId;
  const { conversation, error, mutate } = useManuscriptConversation(
    campaignIdx,
    mapId,
  );
  const [text, setText] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [isApprovedOpen, setIsApprovedOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const messageCount = conversation?.messages.length;
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messageCount]);
  // 포스트잇 "메모 전송": 입력창에 그 글을 넣음(보내기는 사람이 누름).
  const [lastDraftKey, setLastDraftKey] = useState(draft?.key);
  if (draft && draft.key !== lastDraftKey) {
    setLastDraftKey(draft.key);
    setText(draft.text.slice(0, MESSAGE_MAX_LENGTH));
  }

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
  const card = (submission: ManuscriptSubmission | null) => (
    <ManuscriptSubmitCard
      campaignIdx={campaignIdx}
      manuscriptMapId={submission?.manuscriptMapId ?? mapId}
      title={submission?.title ?? null}
      // 회차 정보가 없는 예전 대화는 가장 최근 제출에만 카드를 붙여 결정 버튼을 보임.
      // 결정은 지금 연 회차에만(승인·수정 API가 이 회차 기준).
      isDecisionShown={
        !submission ||
        (submission.status === UNDECIDED_STATUS &&
          submission.manuscriptMapId === mapId)
      }
      canDecide={canDecide}
      onEdit={() => toast(tCommon("status.comingSoon"))}
      onApprove={() =>
        void run(
          () => approveManuscript(campaignIdx, mapId),
          () => setIsApprovedOpen(true),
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
    const hasSubmissionMeta = conversation.messages.some(
      (message) => message.submission !== null,
    );
    return (
      <>
        {conversation.messages.map((message, index) => {
          const hasCard =
            message.submission !== null ||
            (!hasSubmissionMeta &&
              message.messageIdx !== null &&
              message.messageIdx === conversation.submitMessageIdx);
          return (
            // 시안: 원고 카드는 제출 메시지 말풍선 아래(아바타 40 + 간격 8만큼 들여 씀), 말풍선과 8.
            <div
              key={message.messageIdx ?? `i${index}`}
              className="flex flex-col gap-2"
            >
              <ChatMessage
                side={message.isMine ? "me" : "other"}
                size="md"
                name={
                  message.isMine ? myName : (row.nickname ?? `@${row.handle}`)
                }
                avatarSrc={
                  message.isMine
                    ? undefined
                    : (row.profileImageUrl ?? undefined)
                }
                message={message.body || message.attachment?.fileName}
                time={formatTime(message.writeTime)}
              />
              {hasCard && (
                <div
                  className={cn(message.isMine ? "self-end pr-12" : "pl-12")}
                >
                  {card(message.submission)}
                </div>
              )}
            </div>
          );
        })}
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
