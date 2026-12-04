import { getManuscriptFormat } from "./manuscript-format";

describe("getManuscriptFormat", () => {
  it("플랫폼 값으로 정한다", () => {
    expect(getManuscriptFormat("naver", "").kind).toBe("rich");
    expect(getManuscriptFormat("FACEBOOK", "").kind).toBe("plain");
    expect(getManuscriptFormat("REELS", "").kind).toBe("plain");
    expect(getManuscriptFormat("shorts", "").kind).toBe("titledPlain");
  });

  it("값이 없거나 모르면 본문이 HTML인지로 정한다", () => {
    expect(getManuscriptFormat(null, "<p>본문</p>").kind).toBe("rich");
    expect(getManuscriptFormat("unknown", "그냥 글자").kind).toBe("plain");
  });
});
