import { findPlatformByIdx } from "../lib/transform";
import { useMatchingCategories, useMatchingPlatforms } from "./use-matching";

import type { CreatorViewModel } from "../model/types";

/** 행의 platformIdx·categoryIdx를 표시 값으로 바꿈. 옵션 목록을 아직 못 받았거나 모르는 idx면 찾지 못함. */
export function useCreatorLabels() {
  const { platforms } = useMatchingPlatforms();
  const { categories, allCategoryIdx, allCategoryName } =
    useMatchingCategories();

  return {
    findPlatform: (platformIdx: number) =>
      findPlatformByIdx(platforms, platformIdx),
    /**
     * 크리에이터가 속한 카테고리 이름들(카테고리 메뉴 순서, 서버 순서는 보장되지 않음).
     * 목록이 없으면(즐겨찾기 행·상세에서 다른 플랫폼) 조회 카테고리 하나, 그것이 '전체'면 '전체'.
     */
    findCreatorCategoryNames: ({
      categoryIdx,
      categoryIdxs,
    }: Pick<CreatorViewModel, "categoryIdx" | "categoryIdxs">) => {
      const names = categories
        .filter((category) => categoryIdxs.includes(category.categoryIdx))
        .map((category) => category.name);
      if (names.length) return names;
      if (categoryIdx === allCategoryIdx && allCategoryName)
        return [allCategoryName];
      const name = categories.find(
        (category) => category.categoryIdx === categoryIdx,
      )?.name;
      return name ? [name] : [];
    },
  };
}
