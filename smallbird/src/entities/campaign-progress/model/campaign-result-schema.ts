import { z } from "zod";

// 캠페인 결과 요약(`GET /v3/campaign/{id}/result`). 캠페인 정보(`info`)는 진행 화면이 이미 읽은 상세를 쓰므로 집계만 받음.

const metric = z
  .number()
  .nullish()
  .transform((value) => value ?? null);

export const campaignResultSchema = z.object({
  counts: z
    .object({
      participantCount: metric,
      postingCount: metric,
      viewCount: metric,
      likeCount: metric,
      commentCount: metric,
      engagementCount: metric,
      interactionCount: metric,
      shareCount: metric,
      lastUpdatedAt: z
        .string()
        .nullish()
        .transform((value) => value ?? null),
    })
    .nullish(),
});
