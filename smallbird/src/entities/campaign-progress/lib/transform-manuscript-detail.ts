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
