import { parseCategoryIdxs } from "./use-search-step-params";

describe("parseCategoryIdxs", () => {
  it("없거나 빈 값이면 빈 목록", () => {
    expect(parseCategoryIdxs(null)).toEqual([]);
    expect(parseCategoryIdxs("")).toEqual([]);
  });

  it("쉼표로 나눈 번호를 순서대로 읽고 중복은 하나로", () => {
    expect(parseCategoryIdxs("3,9,3")).toEqual([3, 9]);
  });

  it("숫자가 아니거나 0 이하·소수는 버림", () => {
    expect(parseCategoryIdxs("3,abc,0,-2,1.5,9")).toEqual([3, 9]);
  });
});
