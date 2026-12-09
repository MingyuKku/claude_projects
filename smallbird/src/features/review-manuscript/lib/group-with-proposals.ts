import { groupChatMessages } from "@/entities/inquiry";

import type { ManuscriptMessage } from "@/entities/campaign-progress";
import type { ChatMessageGroup } from "@/entities/inquiry";

/** 제안 메시지는 첨부 묶음에 흡수되지 않게 따로 두고(카드), 나머지만 말풍선·첨부로 묶음. */
export function groupWithProposals(
  messages: readonly ManuscriptMessage[],
): ChatMessageGroup<ManuscriptMessage>[] {
  const groups: ChatMessageGroup<ManuscriptMessage>[] = [];
  let run: ManuscriptMessage[] = [];
  const flush = () => {
    groups.push(...groupChatMessages(run));
    run = [];
  };
  for (const message of messages) {
    if (message.proposal) {
      flush();
      groups.push({ type: "message", message });
    } else run.push(message);
  }
  flush();
  return groups;
}

/** 대화의 마지막 제안 라운드(없으면 -1). */
export function lastProposalRound(messages: readonly ManuscriptMessage[]) {
  return Math.max(
    -1,
    ...messages.flatMap((message) =>
      message.proposal ? [message.proposal.round] : [],
    ),
  );
}
