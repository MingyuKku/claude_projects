import { useSearchParams } from "react-router";

import { ADDON_QUERY } from "../model/constants";

/** 부가서비스 결제 화면 열림(`?addon=1`). 주소가 소유해 결제창 복귀·새로고침에도 남음. */
export function useAddonPaymentParam() {
  const [searchParams, setSearchParams] = useSearchParams();
  const isOpen = searchParams.get(ADDON_QUERY) === "1";
  const setOpen = (next: boolean) =>
    setSearchParams((prev) => {
      const params = new URLSearchParams(prev);
      if (next) params.set(ADDON_QUERY, "1");
      else params.delete(ADDON_QUERY);
      return params;
    });
  return [isOpen, setOpen] as const;
}
