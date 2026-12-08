import { Handshake, LoaderCircle } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";

import {
  getDisplayStatus,
  isAwaitingAdvertiser,
  useProposalConversation,
} from "@/entities/campaign-progress";
import { LoadError } from "@/entities/creator";
import { ConversationFiles, groupChatMessages } from "@/entities/inquiry";
import { ChatMessage, MessageAlert } from "@/shared/components/chat-message";
import { ScrollPanel } from "@/shared/components/scroll-panel";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

import { buildTimeline, toRoundStatus } from "../lib/conversation-timeline";
import { getProposalName } from "../lib/selection";
import { useProposalDecision } from "../lib/use-proposal-decision";
import { useProposalFormat } from "../lib/use-proposal-format";
import { CounterOfferForm } from "./CounterOfferForm";
import { ProposalDecisionDialogs } from "./ProposalDecisionDialogs";
import { ProposalOfferCard } from "./ProposalOfferCard";

import type { TimelineItem } from "../lib/conversation-timeline";
import type {
  CampaignProposal,
  ProposalMessage,
  ProposalOffer,
} from "@/entities/campaign-progress";

interface ProposalConversationProps {
  proposal: CampaignProposal;
  /** 내 메시지 이름(광고주 계정 이름). */
  myName: string;
  isReadOnly: boolean;
  /** MO는 작은 카드. */
  isCompact: boolean;
  /** 수락·거절·다시 제안 뒤 목록을 다시 읽음. */
  onChanged: () => void;
  onPayNow: () => void;
}

// 제안·협상 대화. 라운드 이력(B-25)이 있으면 라운드마다 카드를 보낸 시각 자리에 끼우고 버튼은 지금 라운드에만, 없으면 지금 카드 하나를 끝에 둠.
export function ProposalConversation({
  proposal,
  myName,
  isReadOnly,
  isCompact,
  onChanged,
  onPayNow,
}: ProposalConversationProps) {
  const { t } = useTranslation("features/campaign-matching");
  const format = useProposalFormat();
  const { conversation, error, mutate } = useProposalConversation(
    proposal.proposalIdx,
  );
  const decision = useProposalDecision(proposal.proposalIdx, () => {
    void mutate();
    onChanged();
  });
  const [isCounterOpen, setIsCounterOpen] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const messageCount = conversation?.messages.length;
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messageCount]);

  const isFromCreator = isAwaitingAdvertiser(proposal);
  const canDecide = isFromCreator && !isReadOnly;
  const creatorName = getProposalName(proposal);
  const offer = conversation?.offer;
  // MO 작은 카드는 버튼 셋이 카드 폭을 나눠 가짐.
  const actionClassName = isCompact ? "flex-1" : "w-20";
  // 재제안을 다 쓴 경우(남은 횟수 0) 다시 제안은 끔.
  const canCounter = offer?.remainingRenegotiations !== 0;
  const decisionActions = (
    <>
      <Button
        variant="outline-foreground"
        size={isCompact ? "sm" : "default"}
        className={actionClassName}
        onClick={() => decision.open("reject")}
      >
        {t("decision.reject.action")}
      </Button>
      <Button
        variant="outline"
        size={isCompact ? "sm" : "default"}
        className={actionClassName}
        disabled={!canCounter}
        onClick={() => setIsCounterOpen(true)}
      >
        {t("counter.action")}
      </Button>
      <Button
        size={isCompact ? "sm" : "default"}
        className={actionClassName}
        onClick={() => decision.open("accept")}
      >
        {t("decision.accept.action")}
      </Button>
    </>
  );

  function renderBody() {
    if (error && !conversation) {
      return <LoadError onClickRetry={() => void mutate()} />;
    }
    if (!conversation) {
      return (
        <LoaderCircle
          aria-label={t("detail.loading")}
          className="m-auto size-6 animate-spin text-muted-foreground"
        />
      );
    }
    const offerCard = (
      card: ProposalOffer,
      isFromSender: boolean,
      isCurrent: boolean,
      key?: string,
    ) => (
      <div
        key={key}
        className={cn("flex", isFromSender ? "justify-start" : "justify-end")}
      >
        <ProposalOfferCard
          offer={card}
          displayStatus={isCurrent ? getDisplayStatus(proposal) : null}
          size={isCompact ? "sm" : "md"}
          actions={isCurrent && canDecide && decisionActions}
        />
      </div>
    );
    const nameOf = (isMine: boolean) => (isMine ? myName : creatorName);
    const avatarOf = (isMine: boolean) =>
      isMine ? undefined : (proposal.profileImageUrl ?? undefined);
    // 같은 쪽이 이어 보낸 첨부는 고객센터 대화처럼 썸네일 묶음으로 그림.
    const messageRows = (messages: ProposalMessage[]) =>
      groupChatMessages(
        messages.map((message) => ({
          ...message,
          writeTime: message.writtenAt,
        })),
      ).map((group) =>
        group.type === "message" ? (
          <ChatMessage
            key={group.message.key}
            side={group.message.isMine ? "me" : "other"}
            size="md"
            name={nameOf(group.message.isMine)}
            avatarSrc={avatarOf(group.message.isMine)}
            message={group.message.body}
            time={format.formatTime(group.message.writtenAt)}
          />
        ) : (
          <ConversationFiles
            key={`f-${group.id}`}
            row={group.row}
            name={nameOf(group.row.isMine)}
            avatarSrc={avatarOf(group.row.isMine)}
            size="md"
            time={
              group.textMessage
                ? format.formatTime(group.textMessage.writtenAt)
                : undefined
            }
          />
        ),
      );
    // 라운드 이력이 있으면 라운드마다 카드를 보낸 시각 자리에, 없으면(예전 응답) 지금 라운드 카드만 맨 뒤에.
    if (offer && conversation.rounds.length > 0) {
      return (
        <>
          {splitMessageRuns(
            buildTimeline(conversation.messages, conversation.rounds),
          ).map((item) =>
            item.kind === "messages" ? (
              <Fragment key={item.key}>{messageRows(item.messages)}</Fragment>
            ) : (
              offerCard(
                item.isLatest
                  ? offer
                  : {
                      ...offer,
                      status: toRoundStatus(item.round, offer),
                      round: item.round.round,
                      amount: item.round.amount,
                      groupBuyFeeRate: item.round.groupBuyFeeRate,
                      uploadScheduleStart: item.round.uploadScheduleStart,
                      uploadScheduleEnd: item.round.uploadScheduleEnd,
                    },
                item.round.isFromCreator,
                item.isLatest,
                item.key,
              )
            ),
          )}
          <div ref={endRef} />
        </>
      );
    }
    return (
      <>
        {messageRows(conversation.messages)}
        {offer && offerCard(offer, isFromCreator, true)}
        <div ref={endRef} />
      </>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border bg-muted">
      <ScrollPanel
        className="flex-1"
        contentClassName="flex flex-col gap-3 px-4 pb-4 tablet:gap-4 tablet:px-5 tablet:pb-5"
      >
        {/* 위쪽 여백까지 같은 배경으로 함께 고정해, 스크롤된 말풍선이 카드 위 틈으로 비치지 않게 함. */}
        <div className="sticky top-0 z-1 bg-muted pt-4 tablet:pt-5">
          <MessageAlert
            status="loading"
            icon={<Handshake aria-hidden className="size-5" />}
            title={t("detail.notice.title")}
            description={t("detail.notice.description")}
            caption={t("detail.notice.caption")}
          />
        </div>
        {renderBody()}
      </ScrollPanel>
      {isCounterOpen && offer && canDecide && (
        <div className="shrink-0 px-4 pb-4 tablet:px-5 tablet:pb-5">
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
    </div>
  );
}

type TimelineRun =
  | { kind: "messages"; key: string; messages: ProposalMessage[] }
  | Extract<TimelineItem, { kind: "round" }>;

/** 라운드 카드 사이의 이어진 메시지를 한 묶음으로(첨부 묶음이 카드를 넘지 않게). */
function splitMessageRuns(items: TimelineItem[]): TimelineRun[] {
  const runs: TimelineRun[] = [];
  for (const item of items) {
    if (item.kind === "round") {
      runs.push(item);
      continue;
    }
    const last = runs.at(-1);
    if (last?.kind === "messages") last.messages.push(item.message);
    else
      runs.push({ kind: "messages", key: item.key, messages: [item.message] });
  }
  return runs;
}
