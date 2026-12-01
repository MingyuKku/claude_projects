import { z } from "zod";

// 원고컨펌 부가서비스 결제 안내·신청(`GET …/manuscript/addon-preview`·`POST …/addon-apply`, Swagger V3-캠페인 2.2.4.12).
// 결제 가능 여부를 가르는 금액은 빠지면 0으로 채우지 않고 오류로 드러냄(매칭 결제와 같음).
export const manuscriptAddonSchema = z.object({
  targetCount: z.number().int(),
  feePerHead: z.number().int(),
  totalRequired: z.number().int(),
  balance: z.number().int(),
  shortfallAmount: z.number().int(),
  remainingBalanceAfterPayment: z
    .number()
    .int()
    .nullish()
    .transform((value) => value ?? null),
});

export type ManuscriptAddon = z.infer<typeof manuscriptAddonSchema>;
