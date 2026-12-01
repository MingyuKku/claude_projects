// 충전 결제창(이니시스)은 복귀 주소의 쿼리를 지우고 돌아오므로, 충전 직전 결제 대상을 세션에 남겼다가 복귀 때 주소로 되돌림.
const keyOf = (campaignIdx: number) =>
  `matching-pending-payment:${campaignIdx}`;

export function savePendingPayment(
  campaignIdx: number,
  proposalIdxList: number[],
) {
  try {
    sessionStorage.setItem(keyOf(campaignIdx), proposalIdxList.join(","));
  } catch {
    // 저장소를 못 쓰면 복귀 뒤 목록으로 돌아감(결제는 다시 고르면 됨).
  }
}

/** 남겨 둔 결제 대상(쉼표로 이은 값)을 꺼내고 지움. 없으면 null. */
export function takePendingPayment(campaignIdx: number): string | null {
  try {
    const value = sessionStorage.getItem(keyOf(campaignIdx));
    sessionStorage.removeItem(keyOf(campaignIdx));
    return value || null;
  } catch {
    return null;
  }
}
