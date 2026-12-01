import { z } from "zod";

// 대표 포스팅(`GET /v3/campaign/{id}/result/representative-postings`, page·pageSize·hasMore).

const nullableString = z
  .string()
  .nullish()
  .transform((value) => value ?? null);
const metric = z
  .number()
  .nullish()
  .transform((value) => value ?? null);

export const representativePostingListSchema = z.object({
  list: z
    .array(
      z.object({
        userIdx: z.number().int(),
        influencerId: z
          .string()
          .nullish()
          .transform((value) => value ?? ""),
        bigbirdNickname: nullableString,
        platform: nullableString,
        postingUrl: nullableString,
        video: z
          .boolean()
          .nullish()
          .transform((value) => value ?? false),
        thumbnailUrl: nullableString,
        content: nullableString,
        postedAt: nullableString,
        likeCount: metric,
        commentCount: metric,
      }),
    )
    .nullish()
    .transform((value) => value ?? []),
  hasMore: z
    .boolean()
    .nullish()
    .transform((value) => value ?? false),
});
