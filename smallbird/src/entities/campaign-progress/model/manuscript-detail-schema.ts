import { z } from "zod";

// 원고 상세(`GET /v3/campaign/{campaignIdx}/posting/{manuscriptMapId}/chat`·`chat-anchor`, 포스트잇 `posting/memo`,
// stage Swagger V3-캠페인 2.2.4.12, 2026-12-01). 선택 필드는 null로 맞춤.

const nullableString = z
  .string()
  .nullish()
  .transform((value) => value ?? null);
const nullableNumber = z
  .number()
  .nullish()
  .transform((value) => value ?? null);

export const manuscriptChatSchema = z.object({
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
        identifier: z
          .string()
          .nullish()
          .transform((value) => value ?? ""),
        attachmentIdx: nullableNumber,
        fileName: nullableString,
        fileSize: nullableNumber,
        fileType: nullableString,
        /** 원고 제출 카드면 MANUSCRIPT_SUBMIT(그때 refId가 그 회차 manuscriptMapId). */
        messageType: nullableString,
        refId: nullableNumber,
        manuscriptCheckStatus: nullableString,
        manuscriptTitle: nullableString,
        /** 제안 카드면 PROPOSAL_OFFER(그때 proposal* 값이 그 라운드). */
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
  approval: z
    .boolean()
    .nullish()
    .transform((value) => value ?? false),
  editing: z
    .boolean()
    .nullish()
    .transform((value) => value ?? false),
});

/** 제출 이력이 없으면 서버가 null. */
export const manuscriptChatAnchorSchema = z
  .object({ messageIdx: nullableNumber })
  .nullish();

export const postitListSchema = z
  .array(
    z.object({
      memoId: z.number().int(),
      title: nullableString,
      memo: nullableString,
      color: nullableString,
    }),
  )
  .nullish()
  .transform((value) => value ?? []);
