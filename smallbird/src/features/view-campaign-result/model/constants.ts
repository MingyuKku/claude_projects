/** 결과 탭(`?tab=`). 없으면 캠페인 요약. */
export const RESULT_TABS = ["summary", "postings", "creators"] as const;
export type ResultTab = (typeof RESULT_TABS)[number];
export const TAB_QUERY = "tab";

export function toResultTab(value: string | null): ResultTab {
  return RESULT_TABS.find((tab) => tab === value) ?? "summary";
}
