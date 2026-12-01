import useSWR from "swr";

import { fetchManuscripts } from "./manuscript-api";

import type { ManuscriptListQuery } from "./manuscript-api";

export function useManuscripts(query: ManuscriptListQuery) {
  const { data, error, mutate } = useSWR(
    ["campaign-progress", "manuscripts", JSON.stringify(query)] as const,
    () => fetchManuscripts(query),
    { keepPreviousData: true },
  );
  return { list: data, error, mutate };
}
