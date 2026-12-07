import { getManuscriptFormat } from "./manuscript-format";

describe("getManuscriptFormat", () => {
  it("사진을 올릴 수 없는 플랫폼(유튜브·쇼츠·틱톡·릴스)은 동영상만 받는다", () => {
    for (const platform of ["youtube", "SHORTS", "tiktok", "REELS"]) {
      expect(getManuscriptFormat(platform, "")).toMatchObject({
        isVideoOnly: true,
      });
    }
    for (const platform of ["instagram", "X", "facebook"]) {
      expect(getManuscriptFormat(platform, "")).toMatchObject({
        isVideoOnly: false,
      });
    }
  });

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
