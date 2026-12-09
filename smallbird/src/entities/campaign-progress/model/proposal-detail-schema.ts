import { z } from "zod";

// 매칭 상세보기(`GET /v3/matching/influencer/proposal/{proposalIdx}/messages`·`/info`, stage Swagger 2026-11-27).
// Swagger가 대부분 선택 필드라 없으면 null로 맞춤. 상태 코드는 모르는 값도 읽도록 문자열로 받음.

const nullableString = z
  .string()
  .nullish()
  .transform((value) => value ?? null);
const nullableNumber = z
  .number()
  .nullish()
  .transform((value) => value ?? null);

export const proposalMessagesSchema = z.object({
  messages: z
    .array(
      z.object({
        messageIdx: nullableNumber,
        // 첨부만 보낸 메시지는 본문이 비어 올 수 있음.
        body: z
          .string()
          .nullish()
          .transform((value) => value ?? ""),
        writeTime: nullableString,
        deleteTime: nullableString,
        isUserMessage: z.boolean(),
        attachmentIdx: nullableNumber,
        fileName: nullableString,
        fileSize: nullableNumber,
        fileType: nullableString,
        messageType: nullableString,
        /** messageType=MANUSCRIPT_SUBMIT이면 원고 회차 manuscriptMapId. */
        refId: nullableNumber,
        manuscriptTitle: nullableString,
        /** 제안 카드 메시지면 PROPOSAL_OFFER(그때 proposal* 값이 그 라운드). */
        refType: nullableString,
        proposalRound: nullableNumber,
        proposalAmount: nullableNumber,
        proposalGroupBuyFeeRate: nullableNumber,
        proposalUploadScheduleStart: nullableString,
        proposalUploadScheduleEnd: nullableString,
        proposalProposedBy: nullableString,
        proposalAction: nullableString,
      }),
    )
    .nullish()
    .transform((value) => value ?? []),
  proposalCard: z
    .object({
      campaignName: z.string(),
      campaignType: nullableString,
      status: z.string(),
      currentRound: z.number().int(),
      currentAmount: z.number().int(),
      groupBuyFeeRate: nullableNumber,
      uploadScheduleStart: nullableString,
      uploadScheduleEnd: nullableString,
      responseDeadline: nullableString,
      /** 남은 재제안 횟수(0~3, B-28). */
      remainingRenegotiationCount: nullableNumber,
    })
    .nullish()
    .transform((value) => value ?? null),
  /** 라운드 전체 이력(오름차순, B-25). 카드를 메시지 사이 보낸 시각에 끼움. */
  rounds: z
    .array(
      z.object({
        round: z.number().int(),
        proposedBy: z.string(),
        amount: z.number().int(),
        groupBuyFeeRate: nullableNumber,
        uploadScheduleStart: nullableString,
        uploadScheduleEnd: nullableString,
        action: z.string(),
        sentAt: nullableString,
      }),
    )
    .nullish()
    .transform((value) => value ?? []),
});
export type ProposalMessagesResponse = z.infer<typeof proposalMessagesSchema>;

export const proposalInfoSchema = z.object({
  influencer: z.object({
    platformIdx: z.number().int(),
    platformId: z.string(),
    nickname: nullableString,
    profileImageUrl: nullableString,
    /** 원본 SNS 채널 주소(지원 플랫폼만, B-26). */
    platformUrl: nullableString,
  }),
  campaign: z.object({
    campaignName: z.string(),
    campaignType: nullableString,
    progressStatus: nullableString,
    progressStartDate: nullableString,
    progressEndDate: nullableString,
    campaignCode: nullableString,
    /** 진행 상태 코드(번역용, B-27). */
    progressStatusCode: nullableString,
    /** 캠페인 대표 이미지(B-26). */
    mainImageUrl: nullableString,
  }),
  offer: z.object({
    initialAmount: z.number().int(),
    currentAmount: z.number().int(),
    uploadScheduleStart: nullableString,
    uploadScheduleEnd: nullableString,
  }),
  memo: nullableString,
});
export type ProposalInfoResponse = z.infer<typeof proposalInfoSchema>;
