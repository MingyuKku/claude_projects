import useSWR from "swr";

import {
  fetchCouriers,
  fetchDeliveries,
  fetchDeliveryDetail,
  fetchVisitDetail,
  fetchVisits,
} from "./fulfillment-api";

import type { DeliveryStatus, VisitStatus } from "../model/fulfillment";
import type { FulfillmentListQuery } from "./fulfillment-api";

const KEY = "campaign-progress";

export function useDeliveries(query: FulfillmentListQuery<DeliveryStatus>) {
  const { data, error, mutate } = useSWR(
    [KEY, "deliveries", JSON.stringify(query)] as const,
    () => fetchDeliveries(query),
    { keepPreviousData: true },
  );
  return { page: data, error, mutate };
}

export function useDeliveryDetail(campaignIdx: number, proposalIdx: number) {
  const { data, error, mutate, isValidating } = useSWR(
    [KEY, "delivery", campaignIdx, proposalIdx] as const,
    ([, , campaign, proposal]) => fetchDeliveryDetail(campaign, proposal),
  );
  return { detail: data, error, mutate, isValidating };
}

// 서버 고정 목록이라 화면 복귀 때마다 다시 읽지 않음.
export function useCouriers() {
  const { data, error, mutate } = useSWR(
    [KEY, "couriers"] as const,
    fetchCouriers,
    {
      revalidateOnFocus: false,
      revalidateIfStale: false,
    },
  );
  return { couriers: data, error, mutate };
}

export function useVisits(query: FulfillmentListQuery<VisitStatus>) {
  const { data, error, mutate } = useSWR(
    [KEY, "visits", JSON.stringify(query)] as const,
    () => fetchVisits(query),
    { keepPreviousData: true },
  );
  return { page: data, error, mutate };
}

export function useVisitDetail(campaignIdx: number, proposalIdx: number) {
  const { data, error, mutate } = useSWR(
    [KEY, "visit", campaignIdx, proposalIdx] as const,
    ([, , campaign, proposal]) => fetchVisitDetail(campaign, proposal),
  );
  return { detail: data, error, mutate };
}
