import { z } from "zod";

import { inquiryMessageSchema } from "@/entities/inquiry";

const nullableString = z
  .string()
  .nullish()
  .transform((value) => value ?? null);
const nullableNumber = z
  .number()
  .nullish()
  .transform((value) => value ?? null);

/**
 * 크리에이터 채팅 목록(`GET /v3/creator-chat`). 마지막 메시지순, 진행 단계 배지·브랜드명·캠페인명·안 읽음이 옴.
 * 제안 번호(`proposalIdx`)는 PICK형만 있음(모집형은 null).
 */
export const creatorChatListSchema = z.object({
  list: z
    .array(
      z.object({
        threadIdx: z.number().int(),
        proposalIdx: nullableNumber,
        campaignIdx: z.number().int(),
        brandName: nullableString,
        campaignName: nullableString,
        stage: z.string(),
        lastMessageAt: nullableString,
        hasUnread: z
          .boolean()
          .nullish()
          .transform((value) => value ?? false),
      }),
    )
    .nullish()
    .transform((value) => value ?? []),
});
export type CreatorChatList = z.infer<typeof creatorChatListSchema>;

/** 크리에이터 채팅 필터의 캠페인 선택지(`GET /v3/creator-chat/campaigns`). 채팅이 있는 캠페인만 중복 없이 옴. */
export const creatorChatCampaignListSchema = z.array(
  z.object({
    campaignIdx: z.number().int(),
    campaignName: nullableString,
    brandName: nullableString,
  }),
);
export type CreatorChatCampaignList = z.infer<
  typeof creatorChatCampaignListSchema
>;

/** 매칭 채팅함(`GET /v3/matching/influencer/proposal`, campaignIdx 없이 = 전체). 제안 상태·누구 차례인지·크리에이터 프로필을 붙임. */
export const creatorProposalListSchema = z.object({
  data: z
    .array(
      z.object({
        proposalIdx: z.number().int(),
        threadIdx: z.number().int(),
        campaignIdx: z.number().int(),
        platformIdx: z.number().int(),
        platformId: z.string(),
        nickname: nullableString,
        profileImageUrl: nullableString,
        status: z.string(),
        awaitingResponseFrom: z
          .enum(["ADVERTISER", "INFLUENCER"])
          .nullish()
          .transform((value) => value ?? null),
        amount: z.number().int(),
        responseDeadline: nullableString,
        lastMessageAt: nullableString,
      }),
    )
    .nullish()
    .transform((value) => value ?? []),
});
export type CreatorProposalList = z.infer<typeof creatorProposalListSchema>;

/** 크리에이터 문의 목록(`GET /v3/help/influencer-inquiry`)에서 크리에이터 문의 계정을 붙임(채팅 목록에 없음). 행 번호(inquiryIdx)가 채팅방 threadIdx와 같음. */
export const creatorInquiryListSchema = z.object({
  list: z
    .array(
      z.object({
        inquiryIdx: z.number().int(),
        threadUserIdx: nullableNumber,
      }),
    )
    .nullish()
    .transform((value) => value ?? []),
});
export type CreatorInquiryList = z.infer<typeof creatorInquiryListSchema>;

/**
 * 크리에이터 문의 캠페인 통합 타임라인(`GET /v3/help/inquiry/influencer-campaign-timeline`). 제안·원고 카드가 메시지
 * 자리에 함께 옴(`refType`). 제안 카드 값은 `refType=PROPOSAL_OFFER`일 때만 있음.
 */
export const creatorTimelineSchema = z.object({
  result: z.boolean(),
  data: z.array(
    inquiryMessageSchema.extend({
      refType: nullableString,
      proposalRound: nullableNumber,
      proposalAmount: nullableNumber,
      proposalGroupBuyFeeRate: nullableNumber,
      proposalUploadScheduleStart: nullableString,
      proposalUploadScheduleEnd: nullableString,
      proposalProposedBy: nullableString,
      proposalAction: nullableString,
    }),
  ),
});
export type CreatorTimeline = z.infer<typeof creatorTimelineSchema>;
