import { isProposalStatus } from "../model/proposal";
import { toManuscriptCardVersion } from "./manuscript-card-version";
import { isResultType } from "./round-status";

import type {
  ProposalConversation,
  ProposalInfo,
} from "../model/proposal-detail";
import type {
  ProposalInfoResponse,
  ProposalMessagesResponse,
} from "../model/proposal-detail-schema";

const PROPOSAL_OFFER = "PROPOSAL_OFFER";
const OFFER_MESSAGE_TYPES = new Set([
  "PROPOSAL_INITIAL",
  "PROPOSAL_RENEGOTIATE",
]);

function toManuscript(message: ProposalMessagesResponse["messages"][number]) {
  const version = toManuscriptCardVersion(message.messageType);
  return version && message.refId !== null
    ? {
        manuscriptMapId: message.refId,
        title: message.manuscriptTitle,
        version,
      }
    : null;
}

export function transformProposalConversation(
  response: ProposalMessagesResponse,
): ProposalConversation {
  const card = response.proposalCard;
  // 제안·재제안·수락·거절 메시지는 서버가 준 카드 값으로 그 자리에 카드 한 장씩 그림.
  // 카드 값 없는 예전 제안·재제안 메시지는 라운드 카드로 대신 그려 글로는 보이지 않음.
  return {
    messages: response.messages
      .filter((message) => message.deleteTime === null)
      .filter(
        (message) =>
          !(
            card &&
            message.refType !== PROPOSAL_OFFER &&
            OFFER_MESSAGE_TYPES.has(message.messageType ?? "")
          ),
      )
      .map((message, index) => ({
        key: String(message.messageIdx ?? `i${index}`),
        messageIdx: message.messageIdx,
        body: message.body,
        isMine: message.isUserMessage,
        writtenAt: message.writeTime,
        attachment:
          message.attachmentIdx === null
            ? null
            : {
                attachmentIdx: message.attachmentIdx,
                fileName: message.fileName,
                fileSize: message.fileSize,
                fileType: message.fileType,
              },
        manuscript: toManuscript(message),
        proposal:
          message.refType === PROPOSAL_OFFER && message.proposalRound !== null
            ? {
                round: message.proposalRound,
                // 수락·거절 카드는 보낸 쪽에, 제안·재제안 카드는 제안한 쪽에 놓음.
                isFromCreator: isResultType(message.messageType)
                  ? !message.isUserMessage
                  : message.proposalProposedBy === "INFLUENCER",
                amount: message.proposalAmount ?? 0,
                groupBuyFeeRate: message.proposalGroupBuyFeeRate,
                uploadScheduleStart: message.proposalUploadScheduleStart,
                uploadScheduleEnd: message.proposalUploadScheduleEnd,
                action: message.proposalAction ?? "",
                sentAt: message.writeTime,
                messageType: message.messageType,
              }
            : null,
      })),
    offer: card && {
      campaignName: card.campaignName,
      campaignType: card.campaignType,
      status: isProposalStatus(card.status) ? card.status : null,
      round: card.currentRound,
      amount: card.currentAmount,
      groupBuyFeeRate: card.groupBuyFeeRate,
      uploadScheduleStart: card.uploadScheduleStart,
      uploadScheduleEnd: card.uploadScheduleEnd,
      remainingRenegotiations: card.remainingRenegotiationCount,
    },
    rounds: response.rounds.map((round) => ({
      round: round.round,
      isFromCreator: round.proposedBy === "INFLUENCER",
      amount: round.amount,
      groupBuyFeeRate: round.groupBuyFeeRate,
      uploadScheduleStart: round.uploadScheduleStart,
      uploadScheduleEnd: round.uploadScheduleEnd,
      action: round.action,
      sentAt: round.sentAt,
      messageType: null,
    })),
  };
}

export function transformProposalInfo(
  response: ProposalInfoResponse,
): ProposalInfo {
  const { influencer, campaign, offer } = response;
  return {
    creator: {
      platformIdx: influencer.platformIdx,
      handle: influencer.platformId,
      nickname: influencer.nickname,
      profileImageUrl: influencer.profileImageUrl,
      platformUrl: influencer.platformUrl,
    },
    campaign: {
      name: campaign.campaignName,
      type: campaign.campaignType,
      progressStatus: campaign.progressStatus,
      progressStatusCode: campaign.progressStatusCode,
      imageUrl: campaign.mainImageUrl,
      startDate: campaign.progressStartDate,
      endDate: campaign.progressEndDate,
      code: campaign.campaignCode,
    },
    offer: {
      initialAmount: offer.initialAmount,
      currentAmount: offer.currentAmount,
      uploadScheduleStart: offer.uploadScheduleStart,
      uploadScheduleEnd: offer.uploadScheduleEnd,
    },
    memo: response.memo ?? "",
  };
}
