import { isDeliveryStatus, isVisitStatus } from "../model/fulfillment";

import type {
  DeliveryDetail,
  DeliveryRow,
  FulfillmentCreator,
  VisitDetail,
  VisitRow,
} from "../model/fulfillment";
import type {
  DeliveryDetailResponse,
  DeliveryListResponse,
  VisitDetailResponse,
  VisitListResponse,
} from "../model/fulfillment-schema";

function toCreator(item: {
  platformIdx: number;
  platformId: string;
  nickname: string | null;
  profileImageUrl: string | null;
}): FulfillmentCreator {
  return {
    platformIdx: item.platformIdx,
    handle: item.platformId,
    nickname: item.nickname,
    profileImageUrl: item.profileImageUrl,
  };
}

function toDeliveryStatus(value: string) {
  return { status: isDeliveryStatus(value) ? value : null, rawStatus: value };
}

function toVisitStatus(value: string) {
  return { status: isVisitStatus(value) ? value : null, rawStatus: value };
}

export function transformDeliveryRow(
  item: DeliveryListResponse["list"][number],
): DeliveryRow {
  return {
    ...toCreator(item),
    ...toDeliveryStatus(item.deliveryStatus),
    proposalIdx: item.proposalIdx,
    productName: item.productName,
    productOption: item.productOption,
    quantity: item.quantity,
    deliveryCompany: item.deliveryCompany,
    invoiceNumber: item.invoiceNumber,
  };
}

export function transformDeliveryDetail(
  response: DeliveryDetailResponse,
): DeliveryDetail {
  return {
    ...toCreator(response),
    ...toDeliveryStatus(response.deliveryStatus),
    productName: response.productName,
    quantity: response.quantity,
    productImageUrl: response.productImageUrl,
    productPrice: response.productPrice,
    platformUrl: response.platformUrl,
    lastCheckedAt: response.lastCheckedAt,
    deliveryCompany: response.deliveryCompany,
    invoiceNumber: response.invoiceNumber,
    progressStage: Math.min(Math.max(response.progressStage, 0), 3),
  };
}

export function transformVisitRow(
  item: VisitListResponse["list"][number],
): VisitRow {
  return {
    ...toCreator(item),
    ...toVisitStatus(item.visitStatus),
    proposalIdx: item.proposalIdx,
    productName: item.productName,
    productOption: item.productOption,
    quantity: item.quantity,
    scheduledDate: item.scheduledDate,
    visitedAt: item.visitedAt,
  };
}

export function transformVisitDetail(
  response: VisitDetailResponse,
): VisitDetail {
  return {
    ...toCreator(response),
    ...toVisitStatus(response.visitStatus),
    platformUrl: response.platformUrl,
    storeName: response.storeName,
    storeAddress: response.storeAddress,
    scheduledDate: response.scheduledDate,
    visitedAt: response.visitedAt,
  };
}
