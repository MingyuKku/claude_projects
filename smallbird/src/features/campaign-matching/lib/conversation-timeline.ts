import type {
  ProposalMessage,
  ProposalOffer,
  ProposalRound,
  ProposalStatus,
} from "@/entities/campaign-progress";

export type TimelineItem =
  | { kind: "message"; key: string; message: ProposalMessage }
  | { kind: "round"; key: string; round: ProposalRound; isLatest: boolean };

function toTime(value: string | null) {
  const time = value ? Date.parse(value) : Number.NaN;
  return Number.isNaN(time) ? Number.POSITIVE_INFINITY : time;
}

/** 메시지 사이에 라운드 카드를 보낸 시각 순으로 끼움. 시각이 같으면 카드가 메시지 뒤, 시각을 모르면 맨 뒤. */
export function buildTimeline(
  messages: ProposalMessage[],
  rounds: ProposalRound[],
): TimelineItem[] {
  const lastRound = rounds.at(-1)?.round;
  const entries: { item: TimelineItem; time: number; order: number }[] = [
    ...messages.map((message, index) => ({
      item: { kind: "message" as const, key: `m-${message.key}`, message },
      time: toTime(message.writtenAt),
      order: index,
    })),
    ...rounds.map((round, index) => ({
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

/** 지난 라운드 카드의 배지 상태. 지금 라운드는 화면이 서버 상태(`offer.status`)를 그대로 씀. */
export function toRoundStatus(
  round: ProposalRound,
  offer: ProposalOffer,
): ProposalStatus {
  if (round.action === "REJECTED") return "REJECTED";
  if (round.action === "EXPIRED") return "EXPIRED";
  if (round.action === "ACCEPTED")
    return offer.status === "PAID" ? "PAID" : "ACCEPTED";
  // 대기·지난 제안: 크리에이터가 보낸 라운드는 재협상 요청, 광고주가 보낸 라운드는 캠페인 제안.
  return round.isFromCreator ? "NEGOTIATING" : "PROPOSED";
}
