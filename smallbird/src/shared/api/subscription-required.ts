import { create } from "zustand";
import { devtools } from "zustand/middleware";

export const SUBSCRIPTION_REQUIRED_REASON = "SUBSCRIPTION_REQUIRED";
const FORBIDDEN_STATUS = 403;

interface SubscriptionRequiredState {
  /** 서버가 구독 없음·만료로 거절해 안내를 띄워야 함. */
  isOpen: boolean;
  open: () => void;
  close: () => void;
}

// HTTP 클라이언트가 거절 응답을 보면 열고, 앱 최상단(RootLayout)의 안내 알럿이 구독합니다.
export const useSubscriptionRequiredStore = create<SubscriptionRequiredState>()(
  devtools(
    (set) => ({
      isOpen: false,
      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
    }),
    { name: "subscription-required" },
  ),
);

/** 실패 응답이 구독 없음·만료 거절(403 + `reason`)인지. */
export function isSubscriptionRequiredResponse(status: number, data: unknown) {
  return (
    status === FORBIDDEN_STATUS &&
    typeof data === "object" &&
    data !== null &&
    "reason" in data &&
    data.reason === SUBSCRIPTION_REQUIRED_REASON
  );
}
