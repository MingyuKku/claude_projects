import {
  filterMailorderRegionInput,
  finalizeMailorderRegion,
  replaceMailorderPart,
  sanitizeMailorderPart,
} from "./mailorder";

describe("replaceMailorderPart", () => {
  it("지정한 칸만 바꾸고 원본은 변경하지 않는다", () => {
    const parts: [string, string, string] = ["2024", "서울", "00001"];
    expect(replaceMailorderPart(parts, 1, "경기")).toEqual([
      "2024",
      "경기",
      "00001",
    ]);
    expect(parts[1]).toBe("서울");
  });
});

describe("sanitizeMailorderPart", () => {
  it("연도는 숫자 4자리까지만 남긴다", () => {
    expect(sanitizeMailorderPart(0, "20a245")).toBe("2024");
  });

  it("일련번호는 숫자 5자리까지만 남긴다", () => {
    expect(sanitizeMailorderPart(2, "1234567")).toBe("12345");
  });
});

describe("filterMailorderRegionInput", () => {
  it("영어·숫자·기호·공백은 지우고 한글은 남긴다", () => {
    expect(filterMailorderRegionInput("abc서울12!? 경")).toBe("서울경");
  });

  it("조합 중인 낱자(호환 자모·조합형 자모)는 지우지 않는다", () => {
    expect(filterMailorderRegionInput("서ㅇ")).toBe("서ㅇ");
    expect(filterMailorderRegionInput("\u1109\u1165")).toBe("\u1109\u1165");
  });
});

describe("finalizeMailorderRegion", () => {
  it("완성되지 않은 낱자를 지우고 한글 음절만 남긴다", () => {
    expect(finalizeMailorderRegion("서울ㅇ")).toBe("서울");
  });

  it("조합형 자모는 음절로 합친다", () => {
    expect(finalizeMailorderRegion("\u1109\u1165\u110B\u116E\u11AF")).toBe(
      "서울",
    );
  });

  it("4자까지만 남긴다", () => {
    expect(finalizeMailorderRegion("서울경기도")).toBe("서울경기");
  });
});
