import { z } from "zod";

export const checkResultSchema = z.object({ result: z.number() });
export type CheckResult = z.infer<typeof checkResultSchema>;

/**
 * 사업자등록번호 중복확인. `result`는 1 중복, -1 사용 가능, 0 번호 없음이고 항상 HTTP 200임.
 * 중복이면 `ids`에 기존 아이디가 서버에서 앞 4자리만 보이게 가려져 옴(빈 배열일 수도 있음).
 */
export const registrationNumberCheckSchema = z.object({
  result: z.number(),
  ids: z.array(z.string()).default([]),
});

export const certDecryptResultSchema = z.object({
  result: z.union([z.string(), z.boolean()]).optional(),
  message: z.string().optional(),
  certIdx: z.number().optional(),
  phoneNumber: z.string().optional(),
  name: z.string().optional(),
});
export type CertDecryptResult = z.infer<typeof certDecryptResultSchema>;

/** 가입 거절은 `result: false`(불리언)와 `reason`, 아이디·이메일 형식 오류는 `result: "fail"`로 옴. */
export const joinResultSchema = z.object({
  result: z.union([z.string(), z.boolean()]),
  reason: z.string().optional(),
  userIdx: z.number().optional(),
});
export type JoinResult = z.infer<typeof joinResultSchema>;

export const categorySchema = z.object({ id: z.number(), name: z.string() });
export type Category = z.infer<typeof categorySchema>;

export const categoryListResponseSchema = z.object({
  category: z.array(categorySchema),
});
