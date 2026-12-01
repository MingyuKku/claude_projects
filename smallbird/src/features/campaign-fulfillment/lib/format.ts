import { formatNumericDateTime } from "@/shared/i18n";

/** 서버 일시를 목록 표기(`2025-05-31 14:23:18`)로. 없으면 "-". */
export function formatDateTimeOrDash(value: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : formatNumericDateTime(date);
}

/** 날짜만 오는 값(`yyyy-MM-dd`). 없으면 "-". */
export function formatDateOrDash(value: string | null) {
  return value ?? "-";
}
