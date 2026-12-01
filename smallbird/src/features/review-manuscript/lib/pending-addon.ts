// 충전 결제창은 복귀 주소의 쿼리를 지우고 돌아오므로, 충전 직전 "부가서비스 결제 중"을 세션에 남겼다가 복귀 때 주소로 되돌림.
const keyOf = (campaignIdx: number) =>
  `manuscript-pending-addon:${campaignIdx}`;

export function savePendingAddon(campaignIdx: number) {
  try {
    sessionStorage.setItem(keyOf(campaignIdx), "1");
  } catch {
    // 저장소를 못 쓰면 복귀 뒤 원고 컨펌 화면으로 돌아감(결제 버튼을 다시 누르면 됨).
  }
}

/** 남겨 둔 표시를 꺼내고 지움. */
export function takePendingAddon(campaignIdx: number): boolean {
  try {
    const value = sessionStorage.getItem(keyOf(campaignIdx));
    sessionStorage.removeItem(keyOf(campaignIdx));
    return value === "1";
  } catch {
    return false;
  }
}
