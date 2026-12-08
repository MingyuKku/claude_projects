import { Pencil } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { deleteInquiryMessage, editInquiryMessage } from "@/entities/inquiry";
import { isApiError } from "@/shared/api";
import { ChatMessage, MessageEditor } from "@/shared/components/chat-message";
import { TrashIcon } from "@/shared/components/icons";
import { useTranslation } from "@/shared/i18n";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { Button } from "@/shared/ui/button";

import type {
  DeletedInquiryMessage,
  InquiryMessageViewModel,
} from "@/entities/inquiry";
import type { MessageSize } from "@/shared/components/chat-message";
import type { ReactNode } from "react";

const MAX_LENGTH = 3000;

interface EditableChatMessageProps {
  message: InquiryMessageViewModel;
  name: string;
  avatarSrc?: string;
  avatarClassName?: string;
  hasAvatarBorder?: boolean;
  time: string;
  /** 말풍선 크기(여백·글자 크기). 최대 폭은 크기와 상관없이 메시지 행 폭의 비율입니다. */
  size?: MessageSize;
  /** ChatMessage의 rowClassName(아바타 간격). */
  rowClassName?: string;
  /** 말풍선 아래에 붙는 첨부 묶음(텍스트와 함께 보낸 파일). 수정·삭제는 텍스트 메시지에만 적용되고 첨부는 그대로 둡니다. */
  attachments?: ReactNode;
  /** 이 대화에서 메시지 수정·삭제를 허용하는지(REST 대화만. 실시간 상담은 Firestore라 허용하지 않습니다). */
  canModify: boolean;
  /** 수정이 끝나거나 서버 상태와 어긋났을 때(읽힌 메시지 409 등) 대화를 다시 받습니다. */
  onChanged: () => void;
  /**
   * 삭제 API가 삭제된 메시지를 돌려주면 대화를 다시 받지 않고 그 자리만 바꾸도록 알립니다. 없거나 응답을 못 받으면
   * `onChanged`로 대화를 다시 받습니다.
   */
  onDeleted?: (deleted: DeletedInquiryMessage) => void;
  /** 수정 저장·삭제 확인을 다른 API로 처리하는 대화(상품 Q&A 답변). 없으면 문의 메시지 API를 씁니다. 삭제 뒤 화면 갱신도 이 함수가 맡습니다. */
  onSubmitEdit?: (body: string) => Promise<void>;
  onConfirmDelete?: () => Promise<void>;
}

// 서버 규칙: 본인이 보낸 메시지를 상대가 읽기 전에만 고치거나 지울 수 있습니다. 첨부·캠페인 카드·자동 메시지는
// 본문 수정 대상이 아니라 텍스트 메시지만 다룹니다. 서버 id가 아닌 임시 메시지(id ≤ 0)도 제외합니다.
function isModifiable(message: InquiryMessageViewModel) {
  return (
    message.isMine &&
    message.kind === "text" &&
    !message.isRead &&
    !message.isDeleted &&
    message.id > 0
  );
}

// Figma 메시지 수정·삭제(6772:53815): 내 말풍선 hover(터치는 탭) 툴바의 수정·삭제, 수정 시 말풍선이 편집 입력으로 바뀝니다.
// 답장 아이콘은 API가 없어 그리지 않습니다.
export function EditableChatMessage({
  message,
  name,
  avatarSrc,
  avatarClassName,
  hasAvatarBorder,
  time,
  size,
  rowClassName,
  attachments,
  canModify,
  onChanged,
  onDeleted,
  onSubmitEdit = (body) => editInquiryMessage(message.id, body),
  onConfirmDelete,
}: EditableChatMessageProps) {
  const { t } = useTranslation("features/edit-inquiry-message");
  const [isEditing, setIsEditing] = useState(false);
  const [text, setText] = useState(message.body);
  const [isBusy, setIsBusy] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const side = message.isMine ? "me" : "other";
  const editedLabel = message.isEdited ? t("edited") : undefined;

  async function confirmDelete() {
    if (onConfirmDelete) return onConfirmDelete();
    const deleted = await deleteInquiryMessage(message.id);
    if (deleted && onDeleted) onDeleted(deleted);
    else onChanged();
  }

  async function run(action: () => Promise<void>, onSucceeded: () => void) {
    setIsBusy(true);
    try {
      await action();
      setIsEditing(false);
      onSucceeded();
    } catch (error) {
      console.error("메시지 수정·삭제 실패", error);
      // 읽힌 메시지(409)는 서버 상태와 화면이 어긋난 것이라 안내 없이 대화를 다시 받아 수정·삭제 버튼이 사라지게 합니다.
      if (isApiError(error) && error.status === 409) {
        onChanged();
        return;
      }
      toast.error(t("failed"));
    } finally {
      setIsBusy(false);
    }
  }

  function handleSubmitEdit() {
    const body = text.trim();
    if (!body || isBusy) return;
    if (body === message.body) {
      setIsEditing(false);
      return;
    }
    void run(() => onSubmitEdit(body), onChanged);
  }

  if (!canModify || !isModifiable(message)) {
    return (
      <ChatMessage
        name={name}
        avatarSrc={avatarSrc}
        avatarClassName={avatarClassName}
        hasAvatarBorder={hasAvatarBorder}
        side={side}
        message={message.body}
        time={time}
        size={size}
        rowClassName={rowClassName}
        editedLabel={editedLabel}
        attachments={attachments}
      />
    );
  }

  if (isEditing) {
    const editor = (
      <MessageEditor
        name={name}
        avatarSrc={avatarSrc}
        hasAvatarBorder={hasAvatarBorder}
        value={text}
        onChangeValue={setText}
        maxLength={MAX_LENGTH}
        inputLabel={t("editLabel")}
        cancelLabel={t("cancel")}
        onClickCancel={() => setIsEditing(false)}
        submitLabel={t("save")}
        onClickSubmit={handleSubmitEdit}
        className="w-full self-end"
      />
    );
    // 첨부는 수정 대상이 아니라 편집 말풍선 아래에 그대로 보임.
    return attachments ? (
      <div className="flex w-full flex-col items-end gap-1">
        {editor}
        {attachments}
      </div>
    ) : (
      editor
    );
  }

  return (
    <>
      <ChatMessage
        name={name}
        avatarSrc={avatarSrc}
        avatarClassName={avatarClassName}
        hasAvatarBorder={hasAvatarBorder}
        side={side}
        message={message.body}
        time={time}
        size={size}
        rowClassName={rowClassName}
        editedLabel={editedLabel}
        attachments={attachments}
        toolbar={
          <>
            <Button
              variant="ghost-foreground"
              size="icon"
              aria-label={t("edit")}
              onClick={() => {
                setText(message.body);
                setIsEditing(true);
              }}
            >
              <Pencil />
            </Button>
            <Button
              variant="ghost-foreground"
              size="icon"
              aria-label={t("delete")}
              onClick={() => setIsDeleteOpen(true)}
            >
              <TrashIcon />
            </Button>
          </>
        }
      />
      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("deleteDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                // 삭제가 끝나면 공통 토스트로 알림(REQ-24-0045, REQ-34-0031). 수정에는 띄우지 않음.
                void run(confirmDelete, () => toast(t("deleted")))
              }
            >
              {t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
