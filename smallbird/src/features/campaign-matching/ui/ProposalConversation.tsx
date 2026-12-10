import { Handshake, LoaderCircle } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";

import {
  getDisplayStatus,
  isAwaitingAdvertiser,
  isProposalChatBlocked,
  ManuscriptCard,
  ProposalOfferCard,
  ProposalRoundCard,
  useProposalConversation,
} from "@/entities/campaign-progress";
import { LoadError } from "@/entities/creator";
import { ConversationFiles, groupChatMessages } from "@/entities/inquiry";
import { ChatMessage, MessageAlert } from "@/shared/components/chat-message";
import { ScrollPanel } from "@/shared/components/scroll-panel";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

import { buildTimeline } from "../lib/conversation-timeline";
import { getProposalName } from "../lib/selection";
import { useProposalDecision } from "../lib/use-proposal-decision";
import { useProposalFormat } from "../lib/use-proposal-format";
import { CounterOfferForm } from "./CounterOfferForm";
import { ProposalChatComposer } from "./ProposalChatComposer";
import { ProposalDecisionDialogs } from "./ProposalDecisionDialogs";

import type { TimelineItem } from "../lib/conversation-timeline";
import type {
  CampaignProposal,
  ProposalMessage,
} from "@/entities/campaign-progress";

interface ProposalConversationProps {
  campaignIdx: number;
  proposal: CampaignProposal;
  /** 내 메시지 이름(광고주 계정 이름). */
  myName: string;
  isReadOnly: boolean;
  /** 최종 종료: 매칭 완료 건의 자유 채팅도 닫음. */
  isChatClosed: boolean;
  /** MO는 작은 카드. */
  isCompact: boolean;
  /** 수락·거절·다시 제안 뒤 목록을 다시 읽음. */
  onChanged: () => void;
  onPayNow: () => void;
}

// 제안·협상 대화. 카드 배치는 아래 renderBody 주석과 buildTimeline.
export function ProposalConversation({
  campaignIdx,
  proposal,
  myName,
  isReadOnly,
  isChatClosed,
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
  const isMatched = proposal.status === "PAID";
  const canChat = !isProposalChatBlocked(proposal.status) && !isChatClosed;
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
      ).map((group) => {
        // 원고 제출 메시지 뒤에 첨부가 이어지면 첨부 묶음 위 글(textMessage)로 들어감.
        const source =
          group.type === "message" ? group.message : group.textMessage;
        const isMine =
          group.type === "message" ? group.message.isMine : group.row.isMine;
        const bubble =
          group.type === "message" ? (
            <ChatMessage
              side={isMine ? "me" : "other"}
              size="md"
              name={nameOf(isMine)}
              avatarSrc={avatarOf(isMine)}
              message={group.message.body}
              time={format.formatTime(group.message.writtenAt)}
            />
          ) : (
            <ConversationFiles
              row={group.row}
              name={nameOf(isMine)}
              avatarSrc={avatarOf(isMine)}
              size="md"
              time={
                group.textMessage
                  ? format.formatTime(group.textMessage.writtenAt)
                  : undefined
              }
            />
          );
        return (
          <div
            key={group.type === "message" ? group.message.key : `f-${group.id}`}
            className="flex flex-col gap-2"
          >
            {bubble}
            {source?.manuscript && (
              // 결정은 원고 컨펌 화면에서만 해 내려받기만 둠.
              <ManuscriptCard
                campaignIdx={campaignIdx}
                manuscriptMapId={source.manuscript.manuscriptMapId}
                title={source.manuscript.title}
                version={source.manuscript.version}
                isMobile={isCompact}
                isMine={isMine}
              />
            )}
          </div>
        );
      });
    // 카드 메시지나 라운드 이력이 있으면 카드를 그 자리에(buildTimeline), 둘 다 없으면(예전 응답) 지금 제안 카드만 맨 뒤에.
    if (
      offer &&
      (conversation.rounds.length > 0 ||
        conversation.messages.some((message) => message.proposal))
    ) {
      return (
        <>
          {splitMessageRuns(
            buildTimeline(conversation.messages, conversation.rounds),
          ).map((item) =>
            item.kind === "messages" ? (
              <Fragment key={item.key}>{messageRows(item.messages)}</Fragment>
            ) : (
              <ProposalRoundCard
                key={item.key}
                round={item.round}
                offer={offer}
                isLatest={item.isLatest}
                proposal={proposal}
                size={isCompact ? "sm" : "md"}
                actions={canDecide && decisionActions}
              />
            ),
          )}
          <div ref={endRef} />
        </>
      );
    }
    return (
      <>
        {messageRows(conversation.messages)}
        {offer && (
          // 라운드 이력이 없는 예전 응답: 지금 제안만 차례에 따라 놓음.
          <div
            className={cn(
              "flex",
              isFromCreator ? "justify-start" : "justify-end",
            )}
          >
            <ProposalOfferCard
              offer={offer}
              displayStatus={getDisplayStatus(proposal)}
              size={isCompact ? "sm" : "md"}
              actions={canDecide && decisionActions}
            />
          </div>
        )}
        <div ref={endRef} />
      </>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border bg-muted">
      <ScrollPanel
        className="flex-1"
        contentClassName={cn(
          "flex flex-col gap-3 px-4 pb-4 tablet:gap-4 tablet:px-5 tablet:pb-5",
          isMatched && "pt-4 tablet:pt-5",
        )}
      >
        {/* 위쪽 여백까지 같은 배경으로 함께 고정해, 스크롤된 말풍선이 카드 위 틈으로 비치지 않게 함. */}
        {!isMatched && (
          <div className="sticky top-0 z-1 bg-muted pt-4 tablet:pt-5">
            <MessageAlert
              status="loading"
              icon={<Handshake aria-hidden className="size-5" />}
              title={t("detail.notice.title")}
              description={t("detail.notice.description")}
              caption={t("detail.notice.caption")}
            />
          </div>
        )}
        {renderBody()}
      </ScrollPanel>
      {canChat && (
        <ProposalChatComposer
          key={proposal.proposalIdx}
          proposalIdx={proposal.proposalIdx}
          onSent={() => {
            void mutate();
            onChanged();
          }}
        />
      )}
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
