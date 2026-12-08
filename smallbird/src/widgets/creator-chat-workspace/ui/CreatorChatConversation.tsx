import { LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import {
  getDisplayStatus,
  isAwaitingAdvertiser,
  useProposalConversation,
} from "@/entities/campaign-progress";
import { ConversationFiles } from "@/entities/inquiry";
import {
  CounterOfferForm,
  ProposalDecisionDialogs,
  ProposalOfferCard,
  toRoundStatus,
  useProposalDecision,
} from "@/features/campaign-matching";
import { ChatDivider, ChatMessage } from "@/shared/components/chat-message";
import { EmptyState } from "@/shared/components/empty-state";
import { MEDIA_QUERY } from "@/shared/config";
import { useTranslation } from "@/shared/i18n";
import { useMediaQuery, useRefreshListOnRead } from "@/shared/lib";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

import { useCreatorTimeline } from "../api/creator-chat-api";
import { formatDividerDate, formatMessageTime } from "../lib/format";
import { toSegments } from "../lib/timeline-segments";

import type { Segment } from "../lib/timeline-segments";
import type { CreatorChatViewModel } from "../model/types";
import type { ConversationRow } from "@/entities/inquiry";
import type { ReactNode } from "react";

// 크리에이터 채팅 제안 카드 시안(14104:218298·219226): 구분선은 좌우 16 안쪽, 구분선 아래 14.
// MO는 카드가 폭을 채우고 배지 줄 높이 16(머리 48)·금액 18·금액↔진행 내용 8.
const OFFER_CARD_CLASS_NAME =
  "[&>header]:mx-3.75 [&>header]:px-0 [&>header+div]:pt-3.5";
const MOBILE_OFFER_CARD_CLASS_NAME =
  "w-full [&>header_[data-slot=badge]]:leading-4 [&>header+div_.text-xl]:text-lg [&>div:has(>dl)]:gap-2";

interface CreatorChatConversationProps {
  chat: CreatorChatViewModel;
  myAvatarSrc?: string;
  /** 수락·거절·다시 제안 뒤 목록을 다시 받음. */
  onChanged: () => void;
  onPayNow: () => void;
}

export function CreatorChatConversation({
  chat,
  myAvatarSrc,
  onChanged,
  onPayNow,
}: CreatorChatConversationProps) {
  const { t } = useTranslation("widgets/creator-chat-workspace");
  const isTabletUp = useMediaQuery(MEDIA_QUERY.tabletUp);
  const { t: tCommon } = useTranslation();
  const { proposal } = chat;
  const { items, isLoading, isError, mutate } = useCreatorTimeline(chat);
  // 카드 제목·진행 내용·남은 재제안 횟수는 매칭 대화 API의 지금 카드에만 있음.
  const { conversation, mutate: mutateOffer } = useProposalConversation(
    proposal.proposalIdx,
  );
  // 읽음 처리는 매칭 대화 API가 하므로, 열어 둔 방이 안 읽음이면 대화를 다시 받은 뒤 목록을 받음.
  useRefreshListOnRead(
    chat.key,
    chat.hasUnread,
    conversation !== undefined,
    () => void mutateOffer().then(onChanged),
  );
  const decision = useProposalDecision(proposal.proposalIdx, () => {
    void mutate();
    void mutateOffer();
    onChanged();
  });
  const [isCounterOpen, setIsCounterOpen] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const itemCount = items?.length ?? 0;
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "end" });
  }, [itemCount, chat.key]);

  const offer = conversation?.offer ?? null;
  const canDecide = isAwaitingAdvertiser(proposal);
  const canCounter = offer?.remainingRenegotiations !== 0;
  const creatorName = proposal.nickname ?? proposal.handle;
  const creatorAvatar = proposal.profileImageUrl ?? undefined;

  if (chat.creatorThreadUserIdx !== null && isLoading) {
    return (
      <LoaderCircle
        role="status"
        aria-label={tCommon("status.loading")}
        className="m-auto size-6 animate-spin text-muted-foreground"
      />
    );
  }
  if (isError || chat.creatorThreadUserIdx === null) {
    return (
      <EmptyState
        type="no-message"
        title={t("conversationError")}
        className="flex-1"
      />
    );
  }
  const segments = toSegments(items ?? []);
  if (segments.length === 0) {
    return (
      <EmptyState
        type="no-message"
        title={t("noMessages")}
        className="flex-1"
      />
    );
  }

  // 매칭 대화를 받기 전에는 목록 값으로 카드를 먼저 그려 대화가 늦게 밀려 내려가지 않게 함.
  const baseOffer = offer ?? {
    campaignName: chat.campaignName ?? "",
    campaignType: null,
    status: proposal.status,
    round: 0,
    amount: proposal.amount,
    groupBuyFeeRate: null,
    uploadScheduleStart: null,
    uploadScheduleEnd: null,
    remainingRenegotiations: null,
  };

  function renderOffer(segment: Extract<Segment, { kind: "offer" }>) {
    const { round, isLatest } = segment;
    const card = isLatest
      ? {
          ...baseOffer,
          amount: round.amount,
          groupBuyFeeRate: round.groupBuyFeeRate,
        }
      : {
          ...baseOffer,
          status: toRoundStatus(round, baseOffer),
          round: round.round,
          amount: round.amount,
          groupBuyFeeRate: round.groupBuyFeeRate,
          uploadScheduleStart: round.uploadScheduleStart,
          uploadScheduleEnd: round.uploadScheduleEnd,
        };
    const hasActions = isLatest && canDecide;
    return (
      <div
        className={cn(
          "flex",
          round.isFromCreator ? "justify-start" : "justify-end",
        )}
      >
        <ProposalOfferCard
          offer={card}
          displayStatus={isLatest ? getDisplayStatus(proposal) : null}
          size="md"
          className={cn(
            OFFER_CARD_CLASS_NAME,
            !isTabletUp && MOBILE_OFFER_CARD_CLASS_NAME,
          )}
          actions={
            hasActions && (
              <>
                <Button
                  variant="outline-foreground"
                  className="w-20"
                  onClick={() => decision.open("reject")}
                >
                  {t("decision.reject")}
                </Button>
                <Button
                  variant="outline"
                  className="w-20"
                  disabled={!canCounter}
                  onClick={() => setIsCounterOpen(true)}
                >
                  {t("decision.counter")}
                </Button>
                <Button
                  className="w-20"
                  onClick={() => decision.open("accept")}
                >
                  {t("decision.accept")}
                </Button>
              </>
            )
          }
        />
      </div>
    );
  }

  function renderRow(row: ConversationRow) {
    const isMine = row.type === "files" ? row.isMine : row.message.isMine;
    const senderId =
      row.type === "files"
        ? (row.text ?? row.messages[0])?.senderId
        : row.message.senderId;
    const name = isMine ? senderId || t("advertiser") : creatorName;
    const avatarSrc = isMine ? myAvatarSrc : creatorAvatar;
    if (row.type === "files") {
      return (
        <ConversationFiles
          row={row}
          name={name}
          avatarSrc={avatarSrc}
          hasAvatarBorder={isMine}
          size="md"
          time={row.text ? formatMessageTime(row.text.createdAt) : undefined}
        />
      );
    }
    if (row.message.isDeleted) {
      return (
        <ChatDivider className="self-center">{t("deletedMessage")}</ChatDivider>
      );
    }
    if (row.message.kind === "notice") {
      return (
        <ChatDivider className="self-center">{row.message.body}</ChatDivider>
      );
    }
    return (
      <ChatMessage
        name={name}
        avatarSrc={avatarSrc}
        hasAvatarBorder={isMine}
        side={isMine ? "me" : "other"}
        size="md"
        // 시안: 말풍선 최대 폭 PC 340, TAB·MO는 행 폭(아바타·시각 뺀 나머지)을 채움. 내 메시지 아바타 간격 PC·TAB 12.
        bubbleClassName="max-w-full desktop:[&>p]:max-w-85"
        rowClassName={isMine ? "tablet:gap-3" : undefined}
        message={row.message.body}
        time={formatMessageTime(row.message.createdAt)}
      />
    );
  }

  // 날짜가 바뀌는 곳마다 구분선. 카드는 보낸 시각, 시각을 모르면 앞 항목의 날짜를 따름.
  const entries: { key: string; at: Date | undefined; node: ReactNode }[] = [];
  for (const segment of segments) {
    if (segment.kind === "offer") {
      const sentAt = segment.round.sentAt
        ? new Date(segment.round.sentAt)
        : undefined;
      entries.push({
        key: segment.key,
        at:
          sentAt && !Number.isNaN(sentAt.getTime())
            ? sentAt
            : entries.at(-1)?.at,
        node: renderOffer(segment),
      });
    } else {
      for (const row of segment.rows) {
        entries.push({
          key: `row-${row.id}`,
          at: row.type === "files" ? row.createdAt : row.message.createdAt,
          node: renderRow(row),
        });
      }
    }
  }
  return (
    <>
      <ol className="flex flex-col gap-3 tablet:gap-4">
        {entries.map((entry, index) => {
          const day = entry.at ? formatDividerDate(entry.at) : null;
          const previous = entries[index - 1]?.at;
          const isNewDay =
            day !== null && (!previous || formatDividerDate(previous) !== day);
          return (
            <li key={entry.key} className="flex flex-col gap-3 tablet:gap-4">
              {isNewDay && (
                <ChatDivider className="self-center">{day}</ChatDivider>
              )}
              {entry.node}
            </li>
          );
        })}
      </ol>
      <div ref={endRef} />
      {isCounterOpen && offer && canDecide && (
        <div className="sticky bottom-0 mt-4">
          <CounterOfferForm
            currentAmount={offer.amount}
            isSending={decision.isBusy}
            onClose={() => setIsCounterOpen(false)}
            onSubmit={(amount) =>
              void decision.counter(amount).then((isDone) => {
                if (isDone) setIsCounterOpen(false);
              })
            }
          />
        </div>
      )}
      <ProposalDecisionDialogs
        dialog={decision.dialog}
        isBusy={decision.isBusy}
        onAccept={() => void decision.accept()}
        onReject={() => void decision.reject()}
        onPayNow={() => {
          decision.close();
          onPayNow();
        }}
        onClose={decision.close}
      />
    </>
  );
}
