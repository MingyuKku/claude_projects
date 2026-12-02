export const DELIVERY_STATUSES = [
  "NOT_SHIPPED",
  "PREPARING",
  "IN_TRANSIT",
  "DELIVERED",
] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export const VISIT_STATUSES = ["SCHEDULED", "COMPLETED"] as const;
export type VisitStatus = (typeof VISIT_STATUSES)[number];

export function isDeliveryStatus(value: string): value is DeliveryStatus {
  return DELIVERY_STATUSES.some((status) => status === value);
}

export function isVisitStatus(value: string): value is VisitStatus {
  return VISIT_STATUSES.some((status) => status === value);
}

/** 목록·상세 공통 크리에이터 칸. */
export interface FulfillmentCreator {
  platformIdx: number;
  handle: string;
  nickname: string | null;
  profileImageUrl: string | null;
}

/** 모르는 상태 코드는 `status`가 null이고 서버 값을 그대로 보임. */
interface StatusValue<T> {
  status: T | null;
  rawStatus: string;
}

export interface DeliveryRow
  extends FulfillmentCreator, StatusValue<DeliveryStatus> {
  proposalIdx: number;
  productName: string;
  productOption: string | null;
  quantity: string | null;
  deliveryCompany: string | null;
  invoiceNumber: string | null;
}

export interface DeliveryDetail
  extends FulfillmentCreator, StatusValue<DeliveryStatus> {
  productName: string;
  quantity: string | null;
  productImageUrl: string | null;
  /** 구매 금액(원). 없으면 null. */
  productPrice: number | null;
  /** 크리에이터 SNS 채널(지원 플랫폼만). */
  platformUrl: string | null;
  /** 배송 정보를 마지막으로 확인한 시각("최근 업데이트"). */
  lastCheckedAt: string | null;
  deliveryCompany: string | null;
  invoiceNumber: string | null;
  /** 상품 준비 0 · 배송 시작 1 · 배송 중 2 · 배송 완료 3. */
  progressStage: number;
}

export interface VisitRow extends FulfillmentCreator, StatusValue<VisitStatus> {
  proposalIdx: number;
  productName: string;
  productOption: string | null;
  quantity: string | null;
  scheduledDate: string | null;
  visitedAt: string | null;
}

export interface VisitDetail
  extends FulfillmentCreator, StatusValue<VisitStatus> {
  platformUrl: string | null;
  storeName: string | null;
  storeAddress: string | null;
  /** 방문 예정 일시(2026-11-27부터 시각 포함, 예전 값은 00:00:00). */
  scheduledDate: string | null;
  visitedAt: string | null;
}

export interface FulfillmentPage<T> {
  items: T[];
  hasMore: boolean;
}
