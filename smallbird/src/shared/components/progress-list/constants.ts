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
