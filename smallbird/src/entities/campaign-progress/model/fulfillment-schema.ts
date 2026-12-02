import { z } from "zod";

// 4단계 제품 배송·매장 방문(stage Swagger 2026-11-27). 매칭 완료(PAID) 건만 오고 쪽 단위(offset·limit)로 받음.

const nullableString = z
  .string()
  .nullish()
  .transform((value) => value ?? null);

const creatorFields = {
  platformIdx: z.number().int(),
  platformId: z.string(),
  nickname: nullableString,
  profileImageUrl: nullableString,
};

const hasMore = z
  .boolean()
  .nullish()
  .transform((value) => value ?? false);

export const deliveryListSchema = z.object({
  list: z
    .array(
      z.object({
        proposalIdx: z.number().int(),
        ...creatorFields,
        productName: z.string(),
        productOption: nullableString,
        quantity: nullableString,
        deliveryCompany: nullableString,
        invoiceNumber: nullableString,
        deliveryStatus: z.string(),
      }),
    )
    .nullish()
    .transform((value) => value ?? []),
  hasMore,
});
export type DeliveryListResponse = z.infer<typeof deliveryListSchema>;

export const deliveryDetailSchema = z.object({
  ...creatorFields,
  productName: z.string(),
  quantity: nullableString,
  /** 협찬 제품 이미지·금액·SNS 채널·마지막 확인 시각(B-30). */
  productImageUrl: nullableString,
  productPrice: z
    .number()
    .nullish()
    .transform((value) => value ?? null),
  platformUrl: nullableString,
  lastCheckedAt: nullableString,
  deliveryCompany: nullableString,
  invoiceNumber: nullableString,
  deliveryStatus: z.string(),
  progressStage: z
    .number()
    .int()
    .nullish()
    .transform((value) => value ?? 0),
});
export type DeliveryDetailResponse = z.infer<typeof deliveryDetailSchema>;

export const visitListSchema = z.object({
  list: z
    .array(
      z.object({
        proposalIdx: z.number().int(),
        ...creatorFields,
        productName: z.string(),
        productOption: nullableString,
        quantity: nullableString,
        scheduledDate: nullableString,
        visitedAt: nullableString,
        visitStatus: z.string(),
      }),
    )
    .nullish()
    .transform((value) => value ?? []),
  hasMore,
});
export type VisitListResponse = z.infer<typeof visitListSchema>;

export const visitDetailSchema = z.object({
  ...creatorFields,
  /** SNS 채널(B-32). */
  platformUrl: nullableString,
  storeName: nullableString,
  storeAddress: nullableString,
  scheduledDate: nullableString,
  visitStatus: z.string(),
  visitedAt: nullableString,
});
export type VisitDetailResponse = z.infer<typeof visitDetailSchema>;

/** `GET /shop/courier`(v2 서버). */
export const courierListSchema = z.array(
  z.object({ idx: z.number().int(), name: z.string() }),
);
