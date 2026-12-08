import { ConversationFiles } from "@/entities/inquiry";
import { ChatMessage } from "@/shared/components/chat-message";

import type { ManuscriptMessage } from "@/entities/campaign-progress";
import type { ChatMessageGroup } from "@/entities/inquiry";

interface ManuscriptChatGroupProps {
  group: ChatMessageGroup<ManuscriptMessage>;
  name: string;
  avatarSrc?: string;
  formatTime: (value: string | null) => string | undefined;
}

/** 글 메시지는 말풍선, 이어 보낸 첨부는 썸네일·내려받기 묶음. */
export function ManuscriptChatGroup({
  group,
  name,
  avatarSrc,
  formatTime,
}: ManuscriptChatGroupProps) {
  if (group.type === "files") {
    return (
      <ConversationFiles
        row={group.row}
        name={name}
        avatarSrc={avatarSrc}
        size="md"
        time={formatTime(group.textMessage?.writeTime ?? null)}
      />
    );
  }
  return (
    <ChatMessage
      side={group.message.isMine ? "me" : "other"}
      size="md"
      name={name}
      avatarSrc={avatarSrc}
      message={group.message.body}
      time={formatTime(group.message.writeTime)}
    />
  );
}
