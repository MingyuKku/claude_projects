/** "N개 보기" 선택지(캠페인 진행 목록 시안). */
export const PAGE_SIZE_OPTIONS = [10, 20, 30] as const;
export const DEFAULT_PAGE_SIZE = 10;
export const SEARCH_MAX_LENGTH = 50;

export const QUERY = {
  keyword: "q",
  status: "status",
  page: "page",
  size: "size",
} as const;

/**
 * 캠페인 진행 집계 카드(CountCard) 보정. 시안 Card / Count는 테두리가 안쪽(inside)이라 높이 96인데,
 * 공통 Card는 테두리가 바깥에 더해져 98이 됨 → 위·아래 여백을 1씩 줄임. 제목 행간은 모든 기기 24.
 * TAB·MO는 숫자 줄이 PC보다 2 낮아 아래 여백을 2 더 둠.
 */
export const PROGRESS_METRIC_CARD_CLASS =
  "[&_[data-slot=card-title]]:leading-6 [&_[data-slot=card-header]]:pt-3.75 [&_[data-slot=card-content]]:pb-5.25 desktop:[&_[data-slot=card-content]]:pb-4.75";
