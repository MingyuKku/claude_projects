/** 재생 길이(초)를 "분:초"(두 자리씩, 예 01:05)로. 1시간이 넘어도 분으로 셈. */
export function formatDuration(seconds: number) {
  const total = Math.floor(seconds);
  const minutes = String(Math.floor(total / 60)).padStart(2, "0");
  return `${minutes}:${String(total % 60).padStart(2, "0")}`;
}
