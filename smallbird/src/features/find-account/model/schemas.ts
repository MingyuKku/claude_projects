import { z } from "zod";

/**
 * `/find/*`에 대한 회원 백엔드 응답. `url`은 `/find/pw/email`의 일회용 재설정 링크이고
 * `/find/pw/sms/auth` 성공 때도 옴. `message`는 실패 사유인데 `/find/pw/sms`의 `sms fail`처럼
 * HTTP 200으로 오는 실패도 있어 성공 응답 스키마에서도 읽음. 아이디 찾기 성공 응답은 첫 계정 `id`(호환용)와
 * 일치하는 계정 전체 `ids`를 함께 줌.
 */
export const findResponseSchema = z.object({
  result: z.string(),
  message: z.string().optional(),
  id: z.string().optional(),
  ids: z.array(z.string()).optional(),
  count: z.number().optional(),
  url: z.string().optional(),
});
export type FindResponse = z.infer<typeof findResponseSchema>;
