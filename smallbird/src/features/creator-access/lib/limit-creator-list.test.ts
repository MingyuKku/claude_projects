import { CREATOR_ACCESS_RULES } from "../model/access";
import { limitCreatorList } from "./limit-creator-list";

import type { CreatorListView, CreatorViewModel } from "@/entities/creator";

function makeList(count: number, overrides: Partial<CreatorListView> = {}) {
  return {
    items: Array.from(
      { length: count },
      (_, index) => ({ userIdx: index }) as unknown as CreatorViewModel,
    ),
    isLoading: false,
    isError: false,
    hasMore: false,
    isLoadingMore: false,
    loadMore: () => {},
    reload: () => {},
    ...overrides,
  } as CreatorListView;
}

const RESTRICTED = {
  ...CREATOR_ACCESS_RULES.restricted,
  level: "restricted" as const,
  isLoading: false,
};
const SUBSCRIBED = {
  ...CREATOR_ACCESS_RULES.subscribed,
  level: "subscribed" as const,
  isLoading: false,
};

describe("limitCreatorList", () => {
  it("한도를 넘는 묶음은 한도까지만 보이고 더 불러오지 않는다", () => {
    const limited = limitCreatorList(
      makeList(12, { hasMore: true }),
      RESTRICTED,
    );

    expect(limited.items).toHaveLength(10);
    expect(limited.hasMore).toBe(false);
  });

  it("한 묶음이 한도보다 적고 더 있으면 한도를 채우도록 더 불러온다", () => {
    const limited = limitCreatorList(
      makeList(6, { hasMore: true }),
      RESTRICTED,
    );

    expect(limited.items).toHaveLength(6);
    expect(limited.hasMore).toBe(true);
  });

  it("제한이 없는 등급은 목록을 그대로 둔다", () => {
    const list = makeList(30, { hasMore: true });

    const limited = limitCreatorList(list, SUBSCRIBED);

    expect(limited.items).toHaveLength(30);
    expect(limited.hasMore).toBe(true);
  });

  it("등급을 읽는 동안은 목록도 읽는 중으로 본다", () => {
    const limited = limitCreatorList(makeList(3), {
      ...SUBSCRIBED,
      isLoading: true,
    });

    expect(limited.isLoading).toBe(true);
  });
});
