import { diffTextLists, diffWords } from "./text-diff";

describe("text-diff", () => {
  it("단어 단위로 비교하고 같은 조각은 added·removed가 false다", () => {
    expect(diffWords("처음 본문", "본문")).toEqual([
      { value: "처음 ", added: false, removed: true },
      { value: "본문", added: false, removed: false },
    ]);
  });

  it("글 목록을 항목 단위로 비교한다", () => {
    expect(diffTextLists(["가", "나"], ["가", "다"])).toEqual([
      { value: ["가"], added: false, removed: false },
      { value: ["나"], added: false, removed: true },
      { value: ["다"], added: true, removed: false },
    ]);
  });
});
