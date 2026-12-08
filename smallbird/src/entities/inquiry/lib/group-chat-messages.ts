import { groupAttachments } from "./group-attachments";
import { transformInquiryMessagesToViewModels } from "./transform-inquiry";

import type { InquiryMessage } from "../model/schema";
import type { ConversationRow } from "./group-attachments";

type FilesRow = Extract<ConversationRow, { type: "files" }>;

/** 제안·원고 대화처럼 고객센터와 같은 메시지 형식을 쓰는 대화의 메시지. */
export interface ChatMessageSource {
  messageIdx: number | null;
  body: string;
  isMine: boolean;
  writeTime: string | null;
  attachment: {
    attachmentIdx: number;
    fileName: string | null;
    fileSize: number | null;
    fileType: string | null;
  } | null;
}

export type ChatMessageGroup<T extends ChatMessageSource> =
  | { type: "message"; message: T }
  /** `textMessage`: 첨부 위 말풍선의 원래 메시지(없으면 null). */
  | { type: "files"; id: number; row: FilesRow; textMessage: T | null };

function toInquiryMessage(message: ChatMessageSource): InquiryMessage {
  return {
    messageIdx: message.messageIdx,
    threadIdx: 0,
    body: message.body,
    userIdx: null,
    attachmentIdx: message.attachment?.attachmentIdx ?? null,
    writeTime: message.writeTime,
    readTime: null,
    modifyTime: null,
    deleteTime: null,
    identifier: "",
    isUserMessage: message.isMine,
    fileName: message.attachment?.fileName ?? null,
    fileSize: message.attachment?.fileSize ?? null,
    fileType: message.attachment?.fileType ?? null,
    auto: false,
  };
}

/** 같은 쪽이 이어 보낸 첨부를 고객센터 대화처럼 한 묶음(`ConversationFiles`)으로 묶음. 글 메시지는 원래 메시지를 그대로 돌려줌. */
export function groupChatMessages<T extends ChatMessageSource>(
  messages: readonly T[],
): ChatMessageGroup<T>[] {
  const viewModels = transformInquiryMessagesToViewModels(
    messages.map(toInquiryMessage),
  );
  // id는 대체 id(음수)끼리 겹칠 수 있어 뷰모델 객체로 원본을 찾음.
  const sourceOf = new Map(
    viewModels.map((viewModel, index) => [viewModel, messages[index]!]),
  );
  return groupAttachments(viewModels).map((row) => {
    if (row.type === "message")
      return { type: "message", message: sourceOf.get(row.message)! };
    // 글과 첨부가 한 메시지면 말풍선은 첫 첨부 메시지를 복사해 만들어짐.
    const textMessage = row.text
      ? (sourceOf.get(row.text) ?? sourceOf.get(row.messages[0]!)!)
      : null;
    return { type: "files", id: row.id, row, textMessage };
  });
}
