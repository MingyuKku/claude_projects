import { z } from "zod";

// 크리에이터별 성과(`GET /v3/campaign/{campaignIdx}/result/creator-performance`, keyword·page·pageSize·hasMore)
// · 평가 등록(`POST …/creator-performance/{userIdx}/rating`).

const nullableString = z
  .string()
  .nullish()
  .transform((value) => value ?? null);
const metric = z
  .number()
  .nullish()
  .transform((value) => value ?? null);

export const creatorPerformanceListSchema = z.object({
  list: z
    .array(
      z.object({
        userIdx: z.number().int(),
        influencerId: z
          .string()
          .nullish()
          .transform((value) => value ?? ""),
        bigbirdNickname: nullableString,
        profileImgUrl: nullableString,
        platform: nullableString,
        viewCount: metric,
        likeCount: metric,
        commentCount: metric,
        interactionCount: metric,
        engagementCount: metric,
        shareCount: metric,
        rated: z
          .boolean()
          .nullish()
          .transform((value) => value ?? false),
        rating: metric,
        feedback: nullableString,
        rounds: z
          .array(z.object({ postingUrl: nullableString }))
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
});
