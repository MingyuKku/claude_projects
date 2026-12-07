let isRefreshRequested = false;

/** 다음 세션 확인(`GET /v3/sec`)이 같은 화면 안의 이동처럼 캐시를 쓰지 않고 서버에 다시 묻게 함. */
export function requestSessionRefresh() {
  isRefreshRequested = true;
}

/** 다시 묻기 요청이 있었으면 true를 한 번만 돌려줌. */
export function takeSessionRefreshRequest() {
  const wasRequested = isRefreshRequested;
  isRefreshRequested = false;
  return wasRequested;
}
