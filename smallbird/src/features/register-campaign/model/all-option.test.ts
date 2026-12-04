import {
  applyAgeGroupRule,
  applyAllOptionRule,
  toDisplayedAgeGroups,
} from "./all-option";

describe("applyAllOptionRule", () => {
  it("무관을 새로 고르면 다른 항목을 푼다", () => {
    expect(
      applyAllOptionRule(
        ["Beauty", "Fashion"],
        ["Beauty", "Fashion", "All"],
        "All",
      ),
    ).toEqual(["All"]);
  });

  it("무관이 골라진 상태에서 다른 항목을 고르면 무관을 푼다", () => {
    expect(applyAllOptionRule(["All"], ["All", "Beauty"], "All")).toEqual([
      "Beauty",
    ]);
  });

  it("무관이 없으면 고른 그대로다", () => {
    expect(
      applyAllOptionRule(["Beauty"], ["Beauty", "Fashion"], "All"),
    ).toEqual(["Beauty", "Fashion"]);
    expect(applyAllOptionRule(["Beauty"], [], "All")).toEqual([]);
  });
});

describe("연령대 무관(전체 선택)", () => {
  it("무관이면 모든 연령대가 눌린 것으로 펼친다", () => {
    expect(toDisplayedAgeGroups(["ALL"])).toEqual([
      "ALL",
      "AGE_10S",
      "AGE_20S",
      "AGE_30S",
      "AGE_40S",
      "AGE_50S_PLUS",
    ]);
    expect(toDisplayedAgeGroups(["AGE_20S"])).toEqual(["AGE_20S"]);
    expect(toDisplayedAgeGroups([])).toEqual([]);
  });

  it("무관을 새로 고르면 무관 하나로 둔다(화면에서는 전체가 눌림)", () => {
    expect(applyAgeGroupRule(["AGE_20S"], ["AGE_20S", "ALL"])).toEqual(["ALL"]);
    expect(applyAgeGroupRule([], ["ALL"])).toEqual(["ALL"]);
  });

  it("전체에서 하나를 풀면 무관과 그 연령대가 함께 풀린다", () => {
    expect(
      applyAgeGroupRule(
        ["ALL"],
        ["ALL", "AGE_10S", "AGE_30S", "AGE_40S", "AGE_50S_PLUS"],
      ),
    ).toEqual(["AGE_10S", "AGE_30S", "AGE_40S", "AGE_50S_PLUS"]);
  });

  it("전체에서 무관을 다시 누르면 전체가 풀린다", () => {
    expect(
      applyAgeGroupRule(
        ["ALL"],
        ["AGE_10S", "AGE_20S", "AGE_30S", "AGE_40S", "AGE_50S_PLUS"],
      ),
    ).toEqual([]);
  });

  it("연령대 5개를 직접 모두 고르면 무관이 된다", () => {
    expect(
      applyAgeGroupRule(
        ["AGE_10S", "AGE_20S", "AGE_30S", "AGE_40S"],
        ["AGE_10S", "AGE_20S", "AGE_30S", "AGE_40S", "AGE_50S_PLUS"],
      ),
    ).toEqual(["ALL"]);
  });

  it("일부만 고르면 고른 그대로다", () => {
    expect(applyAgeGroupRule(["AGE_10S"], ["AGE_10S", "AGE_20S"])).toEqual([
      "AGE_10S",
      "AGE_20S",
    ]);
  });
});
