import { tryit } from "radash";
import { useState } from "react";
import { toast } from "sonner";

import { sendProposalMessage } from "@/entities/campaign-progress";
import {
  AttachmentTextField,
  uploadInquiryAttachment,
  useInquiryAttachments,
} from "@/entities/inquiry";
import { useTranslation } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";

const MAX_LENGTH = 3000;

interface ProposalChatComposerProps {
  proposalIdx: number;
  /** 원고 컨펌 단계 채팅방이면 수정 요청 안내 문구(시안 14104:218298). */
  isRevision?: boolean;
  /** 보낸 뒤 대화·목록을 다시 받음. */
  onSent: () => void;
}

/**
 * 제안 자유 채팅 입력창. 매칭 API로 보내야 서버가 제안 상태·캠페인 완료로 막고 채팅방 스레드가 바뀌지 않음.
 * 이 API는 한 메시지에 첨부 하나라 글을 먼저 보내고 파일은 한 건씩 올려 보냄.
 */
export function ProposalChatComposer({
  proposalIdx,
  isRevision = false,
  onSent,
}: ProposalChatComposerProps) {
  const { t } = useTranslation("features/campaign-matching");
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const attachments = useInquiryAttachments();
  const hasContent = Boolean(text.trim()) || attachments.files.length > 0;
  const canSend = !isSending && hasContent;

  async function send() {
    const body = text.trim();
    if (body) {
      await sendProposalMessage(proposalIdx, { body, attachmentIdx: null });
      setText("");
    }
    for (const file of [...attachments.files]) {
      const { attachmentIdx } = await uploadInquiryAttachment(file);
      await sendProposalMessage(proposalIdx, { body: "", attachmentIdx });
      attachments.removeSent(file);
    }
  }

  async function handleSubmit() {
    if (!canSend) return;
    setIsSending(true);
    const [error] = await tryit(send)();
    setIsSending(false);
    if (error) {
      console.error("크리에이터 채팅 전송 실패", error);
      toast.error(t("composer.sendFailed"));
    }
    onSent();
  }

  return (
    <form
      data-keyboard-anchor
      className="shrink-0 bg-muted p-4 in-data-[keyboard=open]:pb-(--keyboard-anchor-gap)"
      onSubmit={(event) => {
        event.preventDefault();
        void handleSubmit();
      }}
    >
      <AttachmentTextField
        attachments={attachments}
        maxLength={MAX_LENGTH}
        value={text}
        onChange={(event) => setText(event.target.value)}
        // Enter로 전송, Shift+Enter로 줄바꿈. 한글 조합 중의 Enter는 글자 확정이라 보내지 않음.
        onKeyDown={(event) => {
          if (
            event.key === "Enter" &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing
          ) {
            event.preventDefault();
            void handleSubmit();
          }
        }}
        aria-label={t("composer.messagePlaceholder")}
        placeholder={t(
          isRevision
            ? "composer.revisionPlaceholder"
            : "composer.messagePlaceholder",
        )}
        submit={
          <Button type="submit" size="sm" disabled={!canSend}>
            {t("composer.send")}
          </Button>
        }
      />
    </form>
  );
}
