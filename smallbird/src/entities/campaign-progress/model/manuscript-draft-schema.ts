import { z } from "zod";

// 원고 본문 편집(직권 수정, stage Swagger 2026-12-01). 본문은 element-tiptap이 만든 HTML(B-2).
const nullableString = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

export const manuscriptTextSchema = z.object({
  title: nullableString,
  content: nullableString,
});

/** 원고 이미지·영상 목록. 본문 `<img alt>`의 파일명으로 주소를 맞춤(영상은 썸네일만). */
export const manuscriptImagesSchema = z
  .array(
    z.object({
      id: z.number(),
      imageIndex: z.number().nullish(),
      imageUrl: z.string().nullish(),
      fileName: z.string().nullish(),
    }),
  )
  .nullish()
  .transform((value) => value ?? []);

export const manuscriptVideosSchema = z
  .array(
    z.object({
      id: z.number(),
      videoIndex: z.number().nullish(),
      thumbnailUrl: z.string().nullish(),
      fileName: z.string().nullish(),
      /** 영상 길이(초). 백엔드 요청 B-70(2026-12-04)으로 받을 예정, 아직 안 옴. */
      duration: z.number().nullish(),
    }),
  )
  .nullish()
  .transform((value) => value ?? []);
