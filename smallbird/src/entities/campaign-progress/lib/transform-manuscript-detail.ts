import { toManuscriptCardVersion } from "./manuscript-card-version";
import { isResultType } from "./round-status";

import type {
  ManuscriptConversation,
  Postit,
} from "../model/manuscript-detail";
import type {
  manuscriptChatAnchorSchema,
  manuscriptChatSchema,
  postitListSchema,
} from "../model/manuscript-detail-schema";
import type { z } from "zod";

const PROPOSAL_OFFER = "PROPOSAL_OFFER";

function toSubmission(
  message: z.infer<typeof manuscriptChatSchema>["messages"][number],
) {
  const version = toManuscriptCardVersion(message.messageType);
  return version && message.refId !== null
    ? {
        manuscriptMapId: message.refId,
        status: message.manuscriptCheckStatus ?? "",
        title: message.manuscriptTitle,
        version,
      }
    : null;
}

// 삭제된 메시지는 뺌(매칭 대화와 같음).
export function transformManuscriptConversation(
  chat: z.infer<typeof manuscriptChatSchema>,
  anchor: z.infer<typeof manuscriptChatAnchorSchema>,
): ManuscriptConversation {
  return {
    messages: chat.messages
      .filter((message) => !message.deleteTime)
      .map((message) => ({
        messageIdx: message.messageIdx,
        body: message.body,
        writeTime: message.writeTime,
        isMine: message.isUserMessage,
        senderName: message.identifier,
        attachment:
          message.attachmentIdx !== null && message.fileName
            ? {
                attachmentIdx: message.attachmentIdx,
                fileName: message.fileName,
                fileSize: message.fileSize,
                fileType: message.fileType,
              }
            : null,
        submission: toSubmission(message),
        proposal:
          message.refType === PROPOSAL_OFFER && message.proposalRound !== null
            ? {
                round: message.proposalRound,
                // 수락·거절 카드는 보낸 쪽에, 제안·재제안 카드는 제안한 쪽에 놓음.
                isFromCreator: isResultType(message.messageType)
                  ? !message.isUserMessage
                  : message.proposalProposedBy === "INFLUENCER",
                amount: message.proposalAmount ?? 0,
                groupBuyFeeRate: message.proposalGroupBuyFeeRate,
                uploadScheduleStart: message.proposalUploadScheduleStart,
                uploadScheduleEnd: message.proposalUploadScheduleEnd,
                action: message.proposalAction ?? "",
                sentAt: message.writeTime,
                messageType: message.messageType,
              }
            : null,
      })),
    submitMessageIdx: anchor?.messageIdx ?? null,
    isApproved: chat.approval,
    isEditing: chat.editing,
  };
}

export function transformPostits(
  list: z.infer<typeof postitListSchema>,
): Postit[] {
  return list.map((item) => ({
    memoId: item.memoId,
    title: item.title ?? "",
    memo: item.memo ?? "",
  }));
}
