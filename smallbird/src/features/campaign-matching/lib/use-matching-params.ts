import { useSearchParams } from "react-router";

import { isProposalStatus } from "@/entities/campaign-progress";

import {
  DEFAULT_PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
  PAYMENT_FROM_CHAT,
  QUERY,
} from "../model/constants";

import type { ProposalStatus } from "@/entities/campaign-progress";

interface PaymentSearchOptions {
  /** 채팅에서 결제를 시작함. 결제를 마치면 채팅으로 돌아감. */
  isFromChat?: boolean;
}

/** 매칭 단계에서 이 제안들의 결제 화면을 여는 주소 쿼리. */
export function getMatchingPaymentSearch(
  proposalIdxList: number[],
  { isFromChat = false }: PaymentSearchOptions = {},
) {
  const params = new URLSearchParams({
    [QUERY.pay]: proposalIdxList.join(","),
  });
  if (isFromChat) params.set(QUERY.from, PAYMENT_FROM_CHAT);
  return `?${params}`;
}

function toPositiveInt(value: string | null) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
}

/** 매칭 목록의 검색어·상태·한 번에 보일 개수. 주소 쿼리가 소유함(새로고침·뒤로 가기에도 유지). 모르는 값은 기본값. */
export function useMatchingParams() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawStatus = searchParams.get(QUERY.status) ?? "";
  const status: ProposalStatus | null = isProposalStatus(rawStatus)
    ? rawStatus
    : null;
  const size = toPositiveInt(searchParams.get(QUERY.size));
  const pay = [
    ...new Set(
      (searchParams.get(QUERY.pay) ?? "")
        .split(",")
        .map(Number)
        .filter((idx) => Number.isInteger(idx) && idx > 0),
    ),
  ];
  const tab: "status" | "list" =
    searchParams.get(QUERY.tab) === "list" ? "list" : "status";

  function update(change: (params: URLSearchParams) => void) {
    setSearchParams((prev) => {
      const params = new URLSearchParams(prev);
      change(params);
      return params;
    });
  }

  function setOrDelete(params: URLSearchParams, key: string, value: string) {
    if (value) params.set(key, value);
    else params.delete(key);
  }

  return {
    /** TAB·MO 탭(`?tab=list`면 크리에이터 리스트, 없으면 제안 현황). */
    tab,
    setTab: (next: "status" | "list") =>
      update((params) =>
        setOrDelete(params, QUERY.tab, next === "list" ? next : ""),
      ),
    keyword: searchParams.get(QUERY.keyword) ?? "",
    status,
    pageSize:
      PAGE_SIZE_OPTIONS.find((option) => option === size) ?? DEFAULT_PAGE_SIZE,
    setKeyword: (keyword: string) =>
      update((params) => setOrDelete(params, QUERY.keyword, keyword.trim())),
    setStatus: (next: string) =>
      update((params) => setOrDelete(params, QUERY.status, next)),
    setPageSize: (next: number) =>
      update((params) => params.set(QUERY.size, String(next))),
    /** 결제 화면에서 결제할 제안 번호. 비어 있으면 목록. */
    pay,
    /** 채팅에서 시작한 결제인지. */
    isFromChat: searchParams.get(QUERY.from) === PAYMENT_FROM_CHAT,
    setPay: (proposalIdxList: number[]) =>
      update((params) => {
        setOrDelete(params, QUERY.pay, proposalIdxList.join(","));
        // 결제 화면을 열거나 닫으면 카드 쪽은 처음으로.
        params.delete(QUERY.payPage);
        if (proposalIdxList.length === 0) params.delete(QUERY.from);
      }),
    /** 새로고침 버튼: 검색·상태를 지움(개수는 둠). */
    reset: () =>
      update((params) => {
        params.delete(QUERY.keyword);
        params.delete(QUERY.status);
      }),
  };
}
