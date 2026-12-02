import { z } from "zod";

// 송장 일괄 업로드 결과(`POST /v3/campaign/{campaignIdx}/delivery/import/invoices`, B-11). 행마다 따로 처리.
export const invoiceImportResultSchema = z.object({
  successCount: z
    .number()
    .int()
    .nullish()
    .transform((value) => value ?? 0),
  failCount: z
    .number()
    .int()
    .nullish()
    .transform((value) => value ?? 0),
});

export type InvoiceImportResult = z.infer<typeof invoiceImportResultSchema>;
