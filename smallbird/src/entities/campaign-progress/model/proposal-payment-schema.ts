import { z } from "zod";

// 매칭 결제(`POST /v3/matching/influencer/proposal/payment/preview`·`/payment`, stage Swagger 2026-11-27).
// 금액은 서버 계산값만 씀(프론트에서 수수료·VAT를 계산하지 않음, 스펙 §3).

const nullableString = z
  .string()
  .nullish()
  .transform((value) => value ?? null);
const amount = z
  .number()
  .int()
  .nullish()
  .transform((value) => value ?? 0);

export const proposalPaymentSchema = z.object({
  items: z
    .array(
      z.object({
        proposalIdx: z.number().int(),
        platformIdx: z
          .number()
          .int()
          .nullish()
          .transform((value) => value ?? null),
        platformId: nullableString,
        nickname: nullableString,
        profileImageUrl: nullableString,
        categoryName: nullableString,
        campaignName: nullableString,
        amount,
        fee: amount,
        vat: amount,
        manuscriptConfirmFee: amount,
        total: amount,
      }),
    )
    .nullish()
    .transform((value) => value ?? []),
  totalAmount: amount,
  totalFee: amount,
  totalVat: amount,
  totalManuscriptConfirmFee: amount,
  // 결제 가능 여부를 가르는 값이라 빠지면 0으로 채우지 않고 오류로 드러냄(잔액이 충분한 것처럼 보이지 않게).
  totalRequired: z.number().int(),
  balance: z.number().int(),
  shortfallAmount: z.number().int(),
  remainingBalanceAfterPayment: z
    .number()
    .int()
    .nullish()
    .transform((value) => value ?? null),
});

export type ProposalPaymentResponse = z.infer<typeof proposalPaymentSchema>;
