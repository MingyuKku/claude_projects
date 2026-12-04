import { z } from "zod";

// 원고 다운로드 파일 정보(`GET …/posting/{manuscriptMapId}/download-info`, B-37, stage 실측 2026-12-01).
// 회차마다 원본(ORIGINAL)·직권 수정본(CLIENT_EDIT) 두 건, 버전마다 형식(HTML·PDF·WORD)별 파일(B-60, 2026-12-03).
// 파일 내용은 형식과 상관없이 제목+본문+첨부 목록.

export const manuscriptDownloadInfoSchema = z.object({
  versions: z
    .array(
      z.object({
        version: z.string(),
        fileName: z
          .string()
          .nullish()
          .transform((value) => value ?? null),
        fileSize: z
          .number()
          .nullish()
          .transform((value) => value ?? null),
        registeredAt: z
          .string()
          .nullish()
          .transform((value) => value ?? null),
        files: z
          .array(
            z.object({
              format: z.string(),
              fileName: z
                .string()
                .nullish()
                .transform((value) => value ?? null),
              fileSize: z
                .number()
                .nullish()
                .transform((value) => value ?? null),
            }),
          )
          .nullish()
          .transform((value) => value ?? []),
      }),
    )
    .nullish()
    .transform((value) => value ?? []),
});
