// ponytail: 고객센터 entities/inquiry의 formatFileSize와 같은 규칙. 다른 슬라이스라 가져올 수 없어 둠, 세 번째로 필요해지면 shared로 올림.
/** 원고 파일 용량 "2KB"·"2.5MB"(1024 단위, 소수 첫째 자리). */
export function formatFileSize(bytes: number) {
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const rounded = unit === 0 ? value : Math.round(value * 10) / 10;
  return `${rounded}${units[unit]}`;
}

/** 등록 일시 "2026-09-17 14:17". */
export function formatRegisteredAt(value: string | null) {
  return value ? value.replace("T", " ").slice(0, 16) : null;
}
