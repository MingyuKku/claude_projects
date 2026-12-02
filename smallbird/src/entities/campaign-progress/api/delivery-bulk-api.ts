import { serverApiV3 } from "@/shared/api";

import { invoiceImportResultSchema } from "../model/delivery-bulk-schema";

function deliveryPath(campaignIdx: number, rest: string) {
  return `/campaign/${campaignIdx}/delivery${rest}`;
}

/** 전체 배송 명단(엑셀, 매칭 완료 크리에이터). */
export function downloadDeliveryRecipients(campaignIdx: number) {
  return serverApiV3.download(deliveryPath(campaignIdx, "/export/recipients"));
}

/** 송장 양식(엑셀, 제안 번호 칸·택배사 목록 포함). */
export function downloadInvoiceForm(campaignIdx: number) {
  return serverApiV3.download(
    deliveryPath(campaignIdx, "/export/invoice-form"),
  );
}

/** 송장 일괄 등록(양식 엑셀). 한 행이 실패해도 나머지는 처리하고 성공·실패 수를 돌려줌. */
export async function importInvoices(campaignIdx: number, file: File) {
  const form = new FormData();
  form.append("file", file);
  return invoiceImportResultSchema.parse(
    await serverApiV3.post(deliveryPath(campaignIdx, "/import/invoices"), form),
  );
}
