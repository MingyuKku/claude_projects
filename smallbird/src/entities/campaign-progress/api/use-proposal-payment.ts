import useSWR from "swr";

import { fetchProposalPaymentPreview } from "./proposal-payment-api";

/** 결제 금액 안내. 대상이 없으면 읽지 않음. 무통장 입금 뒤 탭으로 돌아오면 잔액이 바뀌므로 이 화면만 창 포커스에 다시 읽음(앱 기본값은 끔). */
export function useProposalPaymentPreview(proposalIdxList: number[]) {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    proposalIdxList.length > 0
      ? (["campaign-progress", "proposal-payment", ...proposalIdxList] as const)
      : null,
    () => fetchProposalPaymentPreview(proposalIdxList),
    { revalidateOnFocus: true },
  );
  return { payment: data, error, isLoading, isValidating, mutate };
}
