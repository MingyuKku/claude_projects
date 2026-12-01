import { useSearchParams } from "react-router";

import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS, QUERY } from "./constants";

function toPositiveInt(value: string | null) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
}

/** 검색어·상태·쪽·개수는 주소 쿼리가 소유함. 모르는 상태 값은 전체로 봄. */
export function useProgressListParams<S extends string>(
  isStatus: (value: string) => value is S,
) {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawStatus = searchParams.get(QUERY.status) ?? "";
  const size = toPositiveInt(searchParams.get(QUERY.size));

  function update(change: (params: URLSearchParams) => void) {
    setSearchParams((prev) => {
      const params = new URLSearchParams(prev);
      change(params);
      return params;
    });
  }

  return {
    keyword: searchParams.get(QUERY.keyword) ?? "",
    status: isStatus(rawStatus) ? rawStatus : null,
    page: toPositiveInt(searchParams.get(QUERY.page)) ?? 1,
    pageSize:
      PAGE_SIZE_OPTIONS.find((option) => option === size) ?? DEFAULT_PAGE_SIZE,
    setKeyword: (keyword: string) =>
      update((params) => {
        if (keyword.trim()) params.set(QUERY.keyword, keyword.trim());
        else params.delete(QUERY.keyword);
        params.delete(QUERY.page);
      }),
    setStatus: (status: string) =>
      update((params) => {
        if (status) params.set(QUERY.status, status);
        else params.delete(QUERY.status);
        params.delete(QUERY.page);
      }),
    setPage: (page: number) =>
      update((params) => params.set(QUERY.page, String(page))),
    setPageSize: (next: number) =>
      update((params) => {
        params.set(QUERY.size, String(next));
        params.delete(QUERY.page);
      }),
    buildPageHref: (page: number) => {
      const params = new URLSearchParams(searchParams);
      params.set(QUERY.page, String(page));
      return `?${params.toString()}`;
    },
    /** 새로고침: 검색·상태를 지우고 처음 쪽으로(개수는 둠). */
    reset: () =>
      update((params) => {
        params.delete(QUERY.keyword);
        params.delete(QUERY.status);
        params.delete(QUERY.page);
      }),
  };
}

export type ProgressListParams<S extends string> = ReturnType<
  typeof useProgressListParams<S>
>;
