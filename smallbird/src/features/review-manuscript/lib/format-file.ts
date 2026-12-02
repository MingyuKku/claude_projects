/** 등록 일시 "2026-09-17 14:17". */
export function formatRegisteredAt(value: string | null) {
  return value ? value.replace("T", " ").slice(0, 16) : null;
}
