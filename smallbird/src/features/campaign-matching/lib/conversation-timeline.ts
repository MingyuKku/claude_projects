import { isResultType } from "@/entities/campaign-progress";

import type {
  ProposalMessage,
  ProposalRound,
} from "@/entities/campaign-progress";

export type TimelineItem =
  | { kind: "message"; key: string; message: ProposalMessage }
  | { kind: "round"; key: string; round: ProposalRound; isLatest: boolean };

function toTime(value: string | null) {
  const time = value ? Date.parse(value) : Number.NaN;
  return Number.isNaN(time) ? Number.POSITIVE_INFINITY : time;
}

/**
 * 카드 메시지(제안·재제안·수락·거절)는 그 자리에 카드로 두고, 제안 카드 메시지가 없는 라운드(카드 값 없는 예전 응답)는
 * 라운드 목록에서 보낸 시각 자리에 끼움(시각이 같으면 메시지 뒤, 모르면 맨 뒤).
 */
export function buildTimeline(
  messages: ProposalMessage[],
  rounds: ProposalRound[],
): TimelineItem[] {
  const covered = new Set(
    messages.flatMap((message) =>
      message.proposal && !isResultType(message.proposal.messageType)
        ? [message.proposal.round]
        : [],
    ),
  );
  const extraRounds = rounds.filter((round) => !covered.has(round.round));
  const lastRound = Math.max(
    -1,
    ...extraRounds.map((round) => round.round),
    ...messages.flatMap((message) =>
      message.proposal ? [message.proposal.round] : [],
    ),
  );
  const entries: { item: TimelineItem; time: number; order: number }[] = [
    ...messages.map((message, index) => ({
      item: message.proposal
        ? {
            kind: "round" as const,
            key: `r-${message.key}`,
            round: message.proposal,
            isLatest: message.proposal.round === lastRound,
          }
        : { kind: "message" as const, key: `m-${message.key}`, message },
      time: toTime(message.writtenAt),
      order: index,
    })),
    ...extraRounds.map((round, index) => ({
      item: {
        kind: "round" as const,
        key: `r-${round.round}`,
        round,
        isLatest: round.round === lastRound,
      },
      time: toTime(round.sentAt),
      order: messages.length + index,
    })),
  ];
  return entries
    .sort((a, b) => a.time - b.time || a.order - b.order)
    .map((entry) => entry.item);
}
