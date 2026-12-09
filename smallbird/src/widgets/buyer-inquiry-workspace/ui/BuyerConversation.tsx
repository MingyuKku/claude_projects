import { LoaderCircle } from "lucide-react";
import { useEffect, useRef } from "react";

import {
  ManuscriptCard,
  ProposalRoundCard,
  toFallbackOffer,
} from "@/entities/campaign-progress";
import {
  ConversationFiles,
  groupAttachments,
  insertRealtimeLines,
  markReadByLaterReply,
  useInquiryUserImage,
  usePurchaserConversation,
  useRealtimeSessionLines,
} from "@/entities/inquiry";
import { EditableChatMessage } from "@/features/edit-inquiry-message";
import { ChatDivider } from "@/shared/components/chat-message";
import { EmptyState } from "@/shared/components/empty-state";
import { MEDIA_QUERY } from "@/shared/config";
import { useTranslation } from "@/shared/i18n";
import { useRefreshListOnRead } from "@/shared/lib";
import { useMediaQuery } from "@/shared/lib/use-media-query";

import { formatDividerDate, formatMessageTime } from "../lib/format";
import { useCreatorProposal } from "../lib/use-creator-proposal";
import { IS_BUYER_WRITE_ENABLED } from "../model/constants";
import { isQnaSource } from "../model/menu";
import { QnaConversation } from "./QnaConversation";

import type { BuyerInquiryViewModel } from "@/entities/inquiry";

const TABLET_ONLY_QUERY = "(min-width: 768px) and (max-width: 1439.98px)";

interface BuyerConversationProps {
  inquiry: BuyerInquiryViewModel;
  /** 다른 기기가 이 실시간 상담을 쥐고 있어 읽기가 막힘(채팅방 잠금). */
  isOtherDevice?: boolean;
  /** 안 읽은 문의의 대화를 받아 읽음 처리된 뒤 목록을 다시 받을 때 부름(파란 점 갱신). */
  onRead?: () => void;
  /** 내 말풍선의 프로필 이미지(광고주가 등록한 이미지). 없으면 기본 프로필. */
  myAvatarSrc?: string;
}

/** 대화 영역의 메시지 부분. 구매자·크리에이터 문의는 상대↔광고주 스레드, 상품·캠페인 Q&A는 질문과 답변. */
export function BuyerConversation({
  inquiry,
  isOtherDevice = false,
  onRead,
  myAvatarSrc,
}: BuyerConversationProps) {
  return isQnaSource(inquiry.source) ? (
    <QnaConversation
      inquiry={inquiry}
      onRead={onRead}
      myAvatarSrc={myAvatarSrc}
    />
  ) : (
    <PurchaserConversation
      inquiry={inquiry}
      isOtherDevice={isOtherDevice}
      onRead={onRead}
      myAvatarSrc={myAvatarSrc}
    />
  );
}

function PurchaserConversation({
  inquiry,
  isOtherDevice = false,
  onRead,
  myAvatarSrc,
}: BuyerConversationProps) {
  const { t } = useTranslation("widgets/buyer-inquiry-workspace");
  const { t: tCommon } = useTranslation();
  // Figma 구매자 대화 말풍선: TAB(6791:59549)은 작은 형태(아바타 32·최대 200), MO·PC는 최대 340입니다.
  const isTablet = useMediaQuery(TABLET_ONLY_QUERY);
  const isMobile = !useMediaQuery(MEDIA_QUERY.tabletUp);
  const {
    messages: fetchedMessages,
    isLoading,
    isError,
    mutate,
    markDeleted,
    realtimeFinishedAt,
  } = usePurchaserConversation(inquiry);
  // 임시: 크리에이터 앱이 읽음을 서버에 알리지 않아 상대가 뒤에 답한 내 메시지를 읽은 것으로 봄(백엔드 확인 대기, 지울 때는 이 줄과 함수).
  const messages =
    inquiry.source === "creator" && fetchedMessages
      ? markReadByLaterReply(fetchedMessages)
      : fetchedMessages;
  const writerName = inquiry.writerName ?? t("unknownWriter");
  const avatarSrc = useInquiryUserImage(inquiry.threadUserIdx);
  useRefreshListOnRead(
    inquiry.key,
    inquiry.hasUnread,
    messages !== undefined,
    onRead,
  );
  const { proposal, offer } = useCreatorProposal(inquiry, !isOtherDevice);
  const realtimeLines = useRealtimeSessionLines(inquiry, realtimeFinishedAt);
  const shownMessages = messages
    ? insertRealtimeLines(messages, realtimeLines, {
        start: t("realtime.started"),
        end: t("realtime.ended"),
      })
    : undefined;
  const endRef = useRef<HTMLDivElement>(null);
  // 새 메시지(보낸 것·받은 것)가 생기거나 문의를 바꿔 처음 들어오면 맨 아래로 내림(빅버드 문의와 같음).
  const messageCount = shownMessages?.length ?? 0;
  useEffect(() => {
    if (isLoading) return;
    endRef.current?.scrollIntoView?.({ block: "end" });
  }, [messageCount, isLoading, inquiry.key]);

  if (isLoading) {
    return (
      <LoaderCircle
        role="status"
        aria-label={tCommon("status.loading")}
        className="m-auto size-6 animate-spin text-muted-foreground"
      />
    );
  }
  if (isError || isOtherDevice) {
    return (
      <EmptyState
        type="no-message"
        title={t(isOtherDevice ? "realtime.otherDevice" : "conversationError")}
        className="flex-1"
      />
    );
  }
  // 구매자 앱이 문의를 시작할 때 보내는 캠페인 JSON auto 메시지는 상세 패널과 내용이 겹쳐 숨깁니다.
  // 크리에이터 문의는 크리에이터 채팅과 같게 자동 메시지(제안·수락·원고 제출 안내)도 보임.
  // 삭제된 메시지는 서버가 소프트삭제로 행을 돌려주므로 그 자리에 삭제 안내 칩으로 남김.
  const isCreator = inquiry.source === "creator";
  const rows = groupAttachments(
    (shownMessages ?? []).filter(
      (message) =>
        !message.campaign && (isCreator || message.kind !== "system"),
    ),
  );
  const lastRound = Math.max(
    -1,
    ...(shownMessages ?? []).flatMap((message) =>
      message.proposal ? [message.proposal.round] : [],
    ),
  );
  const baseOffer = offer ?? toFallbackOffer(proposal, inquiry.campaignName);
  if (rows.length === 0) {
    return (
      <EmptyState
        type="no-message"
        title={t("noMessages")}
        className="flex-1"
      />
    );
  }

  return (
    <>
      <ol className="flex flex-col gap-3 tablet:gap-4">
        {rows.map((row, index) => {
          const createdAt =
            row.type === "files" ? row.createdAt : row.message.createdAt;
          const previous = rows[index - 1];
          const previousCreatedAt =
            previous?.type === "files"
              ? previous.createdAt
              : previous?.message.createdAt;
          const day = formatDividerDate(createdAt);
          const isNewDay =
            !previousCreatedAt || formatDividerDate(previousCreatedAt) !== day;
          const isMine = row.type === "files" ? row.isMine : row.message.isMine;
          const senderId =
            row.type === "files"
              ? (row.text ?? row.messages[0])?.senderId
              : row.message.senderId;
          // 내 말풍선에는 보낸 광고주 계정 id를 보입니다(v2와 같음, Figma "광고주명"). 모를 때만 "광고주"입니다.
          const name = isMine ? (senderId ?? t("advertiser")) : writerName;
          // 내 텍스트+첨부 묶음의 앞 텍스트. 텍스트만 있는 메시지와 같은 수정·삭제 툴바를 붙임(첨부는 그대로).
          const groupedText = row.type === "files" && isMine ? row.text : null;
          return (
            <li key={row.id} className="flex flex-col gap-3 tablet:gap-4">
              {isNewDay && (
                <ChatDivider className="self-center">{day}</ChatDivider>
              )}
              {row.type === "files" ? (
                <ConversationFiles
                  row={row}
                  name={name}
                  // 텍스트만 있는 말풍선과 같은 프로필 이미지. 빠지면 첨부가 붙은 메시지만 기본 아바타로 보임.
                  avatarSrc={isMine ? myAvatarSrc : avatarSrc}
                  hasAvatarBorder={isMine}
                  size={isTablet ? "sm" : "md"}
                  rowClassName={isMine ? "desktop:gap-3" : undefined}
                  time={
                    row.text ? formatMessageTime(row.text.createdAt) : undefined
                  }
                  renderText={
                    groupedText
                      ? (attachments) => (
                          <EditableChatMessage
                            message={groupedText}
                            name={name}
                            avatarSrc={myAvatarSrc}
                            hasAvatarBorder
                            time={formatMessageTime(groupedText.createdAt)}
                            size={isTablet ? "sm" : "md"}
                            // Figma 구매자 PC 내 메시지(6756:28994)는 아바타와 12px, 나머지는 8px입니다. 텍스트만 보낸 말풍선(아래)과 같습니다.
                            rowClassName="desktop:gap-3"
                            canModify={
                              IS_BUYER_WRITE_ENABLED && groupedText.id > 0
                            }
                            onChanged={() => void mutate()}
                            onDeleted={(deleted) => void markDeleted(deleted)}
                            attachments={attachments}
                          />
                        )
                      : undefined
                  }
                />
              ) : row.message.isDeleted ? (
                <ChatDivider className="self-center">
                  {t("deletedMessage")}
                </ChatDivider>
              ) : row.message.kind === "notice" ? (
                <ChatDivider className="self-center">
                  {row.message.body}
                </ChatDivider>
              ) : row.message.proposal ? (
                // 제안 결정은 크리에이터 채팅·매칭 상세에서 하므로 여기서는 보기만.
                <ProposalRoundCard
                  round={row.message.proposal}
                  offer={baseOffer}
                  isLatest={row.message.proposal.round === lastRound}
                  proposal={proposal}
                  size={isMobile ? "sm" : "md"}
                />
              ) : (
                <div className="flex flex-col gap-2">
                  <EditableChatMessage
                    message={row.message}
                    name={name}
                    avatarSrc={isMine ? myAvatarSrc : avatarSrc}
                    hasAvatarBorder={isMine}
                    time={formatMessageTime(row.message.createdAt)}
                    size={isTablet ? "sm" : "md"}
                    // Figma 구매자 PC 내 메시지(6756:28994)는 아바타와 12px, 나머지는 8px입니다.
                    rowClassName={isMine ? "desktop:gap-3" : undefined}
                    // 음수 id는 실시간 상담 Firestore 메시지라 REST 수정·삭제를 쓸 수 없음.
                    canModify={IS_BUYER_WRITE_ENABLED && row.message.id > 0}
                    onChanged={() => void mutate()}
                    onDeleted={(deleted) => void markDeleted(deleted)}
                  />
                  {row.message.manuscript && inquiry.campaignIdx !== null && (
                    // 결정은 원고 컨펌 화면에서만 해 내려받기만 둠.
                    <ManuscriptCard
                      campaignIdx={inquiry.campaignIdx}
                      manuscriptMapId={row.message.manuscript.manuscriptMapId}
                      title={row.message.manuscript.title}
                      isMobile={isMobile}
                      isMine={isMine}
                      className={manuscriptIndent(isMine, isTablet)}
                    />
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <div ref={endRef} />
    </>
  );
}

// TAB 말풍선은 아바타 32라 들여쓰기가 작고, PC 내 말풍선은 아바타 간격이 12라 한 칸 더 들임.
function manuscriptIndent(isMine: boolean, isTablet: boolean) {
  if (isTablet) return isMine ? "pr-10" : "pl-10";
  return isMine ? "desktop:pr-13" : undefined;
}
