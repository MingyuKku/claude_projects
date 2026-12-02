import { z } from "zod";

// 원고 전달 목록(`GET /v3/campaign/{campaignIdx}/posting`, stage Swagger V3-캠페인 2.2.4.12, 2026-12-01).
// Swagger가 대부분 선택 필드라 없으면 null·0·빈 값으로 맞춤. 상태 코드는 모르는 값도 읽도록 문자열로 받음.

const nullableString = z
  .string()
  .nullish()
  .transform((value) => value ?? null);
const count = z
  .number()
  .int()
  .nullish()
  .transform((value) => value ?? 0);

const roundSchema = z.object({
  manuscriptMapId: z
    .number()
    .int()
    .nullish()
    .transform((value) => value ?? null),
  postingCheckStatus: z
    .string()
    .nullish()
    .transform((value) => value ?? ""),
  postingExpectDate: nullableString,
  /** 인플루언서가 이 회차 원고를 마지막으로 제출한 시각(없으면 null). */
  submittedAt: nullableString,
  isNew: z
    .boolean()
    .nullish()
    .transform((value) => value ?? false),
});

export const manuscriptListSchema = z.object({
  counts: z
    .object({
      selectedCount: count,
      inProgressCount: count,
      approvedCount: count,
    })
    .nullish(),
  list: z
    .array(
      z.object({
        userIdx: z.number().int(),
        proposalIdx: z
          .number()
          .int()
          .nullish()
          .transform((value) => value ?? null),
        influencerId: z
          .string()
          .nullish()
          .transform((value) => value ?? ""),
        bigbirdNickname: nullableString,
        postingPlatform: nullableString,
        influencerProfileImgUrl: nullableString,
        rounds: z
          .array(roundSchema)
          .nullish()
          .transform((value) => value ?? []),
      }),
    )
    .nullish()
    .transform((value) => value ?? []),
  hasMore: z
    .boolean()
    .nullish()
    .transform((value) => value ?? false),
  addOnApplied: z
    .boolean()
    .nullish()
    .transform((value) => value ?? false),
  needsAttention: z
    .boolean()
    .nullish()
    .transform((value) => value ?? false),
});

export type ManuscriptListResponse = z.infer<typeof manuscriptListSchema>;
