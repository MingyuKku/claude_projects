import { formatDate } from "@/shared/i18n";

// ponytail: 고객센터 위젯 두 곳(bigbird·buyer-inquiry-workspace lib/format.ts)과 같은 표기를 복사함. 셋을 shared로 합치려면 고객센터 파일·v2 반영이 따라옴.
const TIME: Intl.DateTimeFormatOptions = {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
};

/** 대화 날짜 구분(예: 26.9.8 (화)). 고객센터 대화와 같은 표기. */
export function formatDividerDate(value: Date) {
  const year = String(value.getFullYear() % 100).padStart(2, "0");
  const weekday = formatDate(value, { weekday: "short" });
  return `${year}.${value.getMonth() + 1}.${value.getDate()} (${weekday})`;
}

export function formatMessageTime(value: Date) {
  return formatDate(value, TIME);
}

/** 목록 카드 날짜(예: 26년 9월 17일 13:00). */
export function formatListDate(value: Date) {
  return formatDate(value, {
    year: "2-digit",
    month: "short",
    day: "numeric",
    ...TIME,
  });
}
