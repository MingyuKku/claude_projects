import { isProposalStatus } from "../model/proposal";

import type {
  ProposalConversation,
  ProposalInfo,
} from "../model/proposal-detail";
import type {
  ProposalInfoResponse,
  ProposalMessagesResponse,
} from "../model/proposal-detail-schema";

const OFFER_MESSAGE_TYPES = new Set([
  "PROPOSAL_INITIAL",
  "PROPOSAL_RENEGOTIATE",
]);

export function transformProposalConversation(
  response: ProposalMessagesResponse,
): ProposalConversation {
  const card = response.proposalCard;
  // 제안·재제안 메시지는 같은 내용을 제안 카드로 그리므로, 카드가 있으면 글로는 보이지 않음.
  return {
    messages: response.messages
      .filter((message) => message.deleteTime === null)
      .filter(
        (message) =>
          !(card && OFFER_MESSAGE_TYPES.has(message.messageType ?? "")),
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
