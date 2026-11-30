import { useSearchParams } from "react-router";

const KEYWORD_PARAM = "keyword";
const CATEGORY_PARAM = "category";
const CATEGORY_SEPARATOR = ",";

/** 주소의 `category=3,9`를 번호 목록으로. 숫자가 아니거나 0 이하는 버리고 중복은 하나로. */
export function parseCategoryIdxs(value: string | null) {
  if (!value) return [];
  const idxs = value
    .split(CATEGORY_SEPARATOR)
    .map(Number)
    .filter((idx) => Number.isInteger(idx) && idx > 0);
  return [...new Set(idxs)];
}

/** 검색어·카테고리는 주소 쿼리가 소유함(매칭 검색과 같은 이름). 플랫폼은 서버가 캠페인 플랫폼으로 고정. */
export function useSearchStepParams() {
  const [searchParams, setSearchParams] = useSearchParams();
  const keyword = searchParams.get(KEYWORD_PARAM) ?? "";
  const categoryIdxs = parseCategoryIdxs(searchParams.get(CATEGORY_PARAM));

  function updateParam(key: string, value: string) {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );
  }

  return {
    keyword,
    categoryIdxs,
    hasConditions: keyword !== "" || categoryIdxs.length > 0,
    submitKeyword: (next: string) => updateParam(KEYWORD_PARAM, next),
    selectCategories: (idxs: number[]) =>
      updateParam(CATEGORY_PARAM, idxs.join(CATEGORY_SEPARATOR)),
    resetConditions: () => setSearchParams({}, { replace: true }),
  };
}
