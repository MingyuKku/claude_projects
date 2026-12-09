import { ProposalRoundCard } from "@/entities/campaign-progress";

import {
  groupWithProposals,
  lastProposalRound,
} from "../../lib/group-with-proposals";
import { useProposalCardOffer } from "../../lib/use-proposal-card-offer";
import { ManuscriptChatGroup } from "./ManuscriptChatGroup";

import type {
  ManuscriptConversation,
  ManuscriptRow,
  ManuscriptSubmission,
} from "@/entities/campaign-progress";
import type { ReactNode } from "react";

interface ManuscriptChatListProps {
  conversation: ManuscriptConversation;
  row: Pick<ManuscriptRow, "handle" | "nickname" | "profileImageUrl"> & {
    proposalIdx?: number | null;
  };
  myName: string;
  /** 제안 카드 정보를 못 읽었을 때 카드 제목. */
  title: string;
  isMobile: boolean;
  /** 제출 메시지 아래 원고 카드. */
  renderSubmitCard: (
    submission: ManuscriptSubmission | null,
    isMine: boolean,
  ) => ReactNode;
}

function formatTime(value: string | null) {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/** 원고 대화의 말풍선·첨부·제안 카드(보기만)·원고 카드. */
export function ManuscriptChatList({
  conversation,
  row,
  myName,
  title,
  isMobile,
  renderSubmitCard,
}: ManuscriptChatListProps) {
  const offer = useProposalCardOffer(row.proposalIdx ?? null, title);
  const hasSubmissionMeta = conversation.messages.some(
    (message) => message.submission !== null,
  );
  // 원고 컨펌은 매칭(결제)이 끝난 뒤에만 열려 제안 카드에 결정 버튼이 없음.
  const lastRound = lastProposalRound(conversation.messages);
  return groupWithProposals(conversation.messages).map((group, index) => {
    const message =
      group.type === "message" ? group.message : group.textMessage;
    if (group.type === "message" && group.message.proposal) {
      return (
        <ProposalRoundCard
          key={group.message.messageIdx ?? `i${index}`}
          round={group.message.proposal}
          offer={offer}
          isLatest={group.message.proposal.round === lastRound}
          size={isMobile ? "sm" : "md"}
        />
      );
    }
    const hasCard =
      message !== null &&
      (message.submission !== null ||
        (!hasSubmissionMeta &&
          message.messageIdx !== null &&
          message.messageIdx === conversation.submitMessageIdx));
    const isMine =
      group.type === "message" ? group.message.isMine : group.row.isMine;
    return (
      // 시안: 원고 카드는 제출 메시지 말풍선 아래, 말풍선과 8.
      <div
        key={
          // 구간마다 따로 묶어 대체 id가 겹칠 수 있어 목록 순번을 붙임.
          group.type === "files"
            ? `f-${group.id}-${index}`
            : (group.message.messageIdx ?? `i${index}`)
        }
        className="flex flex-col gap-2"
      >
        <ManuscriptChatGroup
          group={group}
          name={isMine ? myName : (row.nickname ?? `@${row.handle}`)}
          avatarSrc={isMine ? undefined : (row.profileImageUrl ?? undefined)}
          formatTime={formatTime}
        />
        {hasCard && renderSubmitCard(message.submission, isMine)}
      </div>
    );
  });
}
