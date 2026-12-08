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
import { groupChatMessages } from "@/entities/inquiry";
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

import { ManuscriptChatGroup } from "./ManuscriptChatGroup";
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

/**
 * 광고주가 아직 결정하지 않은 회차: 제출됨(CHECK), 직권 수정을 시작해 임시 저장만 한 상태(EDITING).
 * 수정 요청을 보낸 뒤(PROCEEDING)·승인 뒤는 결정이 끝난 것(B-9).
 */
const UNDECIDED_STATUSES = ["CHECK", "EDITING"];

interface ManuscriptConversationProps {
  campaignIdx: number;
  /** 대화 상대(원고·포스팅 줄 모두 이 네 값만 씀). */
  row: Pick<ManuscriptRow, "handle" | "nickname" | "profileImageUrl"> & {
    manuscriptMapId: number;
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
  const card = (submission: ManuscriptSubmission | null) => (
    <ManuscriptSubmitCard
      campaignIdx={campaignIdx}
      manuscriptMapId={submission?.manuscriptMapId ?? mapId}
      title={submission?.title ?? null}
      isMobile={isMobile}
      // 회차 정보가 없는 예전 대화는 가장 최근 제출에만 카드를 붙여 결정 버튼을 보임.
      // 결정은 지금 연 회차에만(승인·수정 API가 이 회차 기준).
      isDecisionShown={
        !submission ||
        (UNDECIDED_STATUSES.includes(submission.status) &&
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
        {groupChatMessages(conversation.messages).map((group, index) => {
          const message =
            group.type === "message" ? group.message : group.textMessage;
          const hasCard =
            message !== null &&
            (message.submission !== null ||
              (!hasSubmissionMeta &&
                message.messageIdx !== null &&
                message.messageIdx === conversation.submitMessageIdx));
          const isMine =
            group.type === "message" ? group.message.isMine : group.row.isMine;
          const name = isMine ? myName : (row.nickname ?? `@${row.handle}`);
          const avatarSrc = isMine
            ? undefined
            : (row.profileImageUrl ?? undefined);
          return (
            // 시안: 원고 카드는 제출 메시지 말풍선 아래(아바타 40 + 간격 8만큼 들여 씀), 말풍선과 8.
            <div
              key={
                group.type === "files"
                  ? `f-${group.id}`
                  : (group.message.messageIdx ?? `i${index}`)
              }
              className="flex flex-col gap-2"
            >
              <ManuscriptChatGroup
                group={group}
                name={name}
                avatarSrc={avatarSrc}
                formatTime={formatTime}
              />
              {hasCard && (
                <div className={cn(isMine ? "self-end pr-12" : "pl-12")}>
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
