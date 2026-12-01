import { serverApi, serverApiV3 } from "@/shared/api";

import {
  transformDeliveryDetail,
  transformDeliveryRow,
  transformVisitDetail,
  transformVisitRow,
} from "../lib/transform-fulfillment";
import {
  courierListSchema,
  deliveryDetailSchema,
  deliveryListSchema,
  visitDetailSchema,
  visitListSchema,
} from "../model/fulfillment-schema";

import type {
  DeliveryRow,
  DeliveryStatus,
  FulfillmentPage,
  VisitRow,
  VisitStatus,
} from "../model/fulfillment";

export interface FulfillmentListQuery<S extends string> {
  campaignIdx: number;
  keyword: string;
  status: S | null;
  offset: number;
  limit: number;
}

export async function fetchDeliveries({
  campaignIdx,
  keyword,
  status,
  offset,
  limit,
}: FulfillmentListQuery<DeliveryStatus>): Promise<
  FulfillmentPage<DeliveryRow>
> {
  const response = deliveryListSchema.parse(
    await serverApiV3.get(`/campaign/${campaignIdx}/delivery`, {
      params: {
        ...(keyword && { keyword }),
        ...(status && { deliveryStatus: status }),
        offset,
        limit,
      },
    }),
  );
  return {
    items: response.list.map(transformDeliveryRow),
    hasMore: response.hasMore,
  };
}

export async function fetchDeliveryDetail(
  campaignIdx: number,
  proposalIdx: number,
) {
  return transformDeliveryDetail(
    deliveryDetailSchema.parse(
      await serverApiV3.get(`/campaign/${campaignIdx}/delivery/${proposalIdx}`),
    ),
  );
}

/** 처음 등록·수정 같은 API. 택배사는 `GET /shop/courier`의 이름을 그대로 보냄. */
export async function saveInvoice(
  campaignIdx: number,
  proposalIdx: number,
  invoice: { deliveryCompany: string; invoiceNumber: string },
) {
  await serverApiV3.put(
    `/campaign/${campaignIdx}/delivery/${proposalIdx}/invoice`,
    invoice,
  );
}

export async function fetchCouriers() {
  return courierListSchema.parse(await serverApi.get("/shop/courier"));
}

export async function fetchVisits({
  campaignIdx,
  keyword,
  status,
  offset,
  limit,
}: FulfillmentListQuery<VisitStatus>): Promise<FulfillmentPage<VisitRow>> {
  const response = visitListSchema.parse(
    await serverApiV3.get(`/campaign/${campaignIdx}/store-visit`, {
      params: {
        ...(keyword && { keyword }),
        ...(status && { visitStatus: status }),
        offset,
        limit,
      },
    }),
  );
  return {
    items: response.list.map(transformVisitRow),
    hasMore: response.hasMore,
  };
}

export async function fetchVisitDetail(
  campaignIdx: number,
  proposalIdx: number,
) {
  return transformVisitDetail(
    visitDetailSchema.parse(
      await serverApiV3.get(
        `/campaign/${campaignIdx}/store-visit/${proposalIdx}`,
      ),
    ),
  );
}
