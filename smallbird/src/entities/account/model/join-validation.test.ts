import {
  buildMailorderNumber,
  classifyFileSize,
  digitsOnly,
  emailFormatSchema,
  idFormatSchema,
  isAllowedUploadExtension,
  getPasswordError,
  hasRepeatedOrContinuedRun,
  isDeniedId,
  isValidCompanyUrl,
  isValidEmailFormat,
  isValidIdFormat,
  normalizeCompanyUrl,
} from "./join-validation";

describe("isValidIdFormat", () => {
  it("영문·숫자·밑줄·점 6~20자 통과", () =>
    expect(isValidIdFormat("user_1.2")).toBe(true));
  it("6자 미만 거부", () => expect(isValidIdFormat("abc")).toBe(false));
  it("허용되지 않은 문자 거부", () =>
    expect(isValidIdFormat("user!name")).toBe(false));
});

describe("isDeniedId", () => {
  it("금지어를 포함하면 거부", () => expect(isDeniedId("myadmin")).toBe(true));
  it("대소문자 무관하게 거부", () => expect(isDeniedId("MyAdmin")).toBe(true));
  it("멀쩡한 아이디는 통과", () => expect(isDeniedId("hong1234")).toBe(false));
  it("서버 금지어 biglink·petplay·celepick은 거부", () => {
    expect(isDeniedId("mybiglink")).toBe(true);
    expect(isDeniedId("petplay1")).toBe(true);
    expect(isDeniedId("Celepick")).toBe(true);
  });
  it("서버 금지어가 아닌 samsung은 통과", () =>
    expect(isDeniedId("samsung1")).toBe(false));
});

describe("isValidEmailFormat", () => {
  it("통과", () => expect(isValidEmailFormat("a.b@c.com")).toBe(true));
  it("도메인 끝이 4자 이상이어도 통과(서버가 2자 이상 허용)", () => {
    expect(isValidEmailFormat("a@b.info")).toBe(true);
    expect(isValidEmailFormat("a@b.travel")).toBe(true);
  });
  it("최상위 도메인이 없으면 거부", () =>
    expect(isValidEmailFormat("a@b")).toBe(false));
});

describe("hasRepeatedOrContinuedRun", () => {
  it("오름차순 4연속 탐지", () =>
    expect(hasRepeatedOrContinuedRun("ab1234cd")).toBe(true));
  it("내림차순 4연속 탐지", () =>
    expect(hasRepeatedOrContinuedRun("zk4321")).toBe(true));
  it("같은 문자 4개 연속 탐지", () =>
    expect(hasRepeatedOrContinuedRun("xaaaay")).toBe(true));
  it("3개까지는 통과 — 경계값", () => {
    expect(hasRepeatedOrContinuedRun("ab123x")).toBe(false);
    expect(hasRepeatedOrContinuedRun("xaaay")).toBe(false);
  });
  it("대소문자를 구분해 aAaA는 통과", () => {
    expect(hasRepeatedOrContinuedRun("aAaA")).toBe(false);
    expect(hasRepeatedOrContinuedRun("aaaA")).toBe(false);
  });
  it('특수문자도 문자 코드로 봐서 !"#$와 !!!!는 거부, !@#$는 통과', () => {
    expect(hasRepeatedOrContinuedRun('!"#$')).toBe(true);
    expect(hasRepeatedOrContinuedRun("!!!!")).toBe(true);
    expect(hasRepeatedOrContinuedRun("!@#$")).toBe(false);
  });
  it("연속이 없으면 통과", () =>
    expect(hasRepeatedOrContinuedRun("a1b3c5")).toBe(false));
});

describe("getPasswordError", () => {
  it("조건을 모두 만족하면 null", () =>
    expect(getPasswordError("Abc12!@x", "hong1234")).toBeNull());
  it("공백이 있으면 format", () =>
    expect(getPasswordError("Abc12 !@x", "hong1234")).toBe("format"));
  it("형식 미달은 format", () =>
    expect(getPasswordError("abc", "hong1234")).toBe("format"));
  it("아이디를 포함하면 containsId", () =>
    expect(getPasswordError("hong1234!Ab", "hong1234")).toBe("containsId"));
  it("아이디를 모르면(빈 문자열) 포함 검사를 건너뛴다", () =>
    expect(getPasswordError("hong5819!Ab", "")).toBeNull());
  it("같은 문자 4회 반복은 repeated", () =>
    expect(getPasswordError("Abbbb1!c", "hong1234")).toBe("repeated"));
});

describe("isValidCompanyUrl", () => {
  it("선택 입력이라 빈 값은 통과", () =>
    expect(isValidCompanyUrl("")).toBe(true));
  it("도메인 형식이면 통과", () =>
    expect(isValidCompanyUrl("http://biglinkai.com")).toBe(true));
  it("형식이 아니면 거부", () =>
    expect(isValidCompanyUrl("not a url")).toBe(false));
  it("포트·경로·끝 슬래시·쿼리·해시가 붙어도 통과", () => {
    expect(isValidCompanyUrl("https://a.com/")).toBe(true);
    expect(isValidCompanyUrl("https://a.com/about")).toBe(true);
    expect(isValidCompanyUrl("https://a.com/about?x=1#y")).toBe(true);
    expect(isValidCompanyUrl("a.com:8080/x")).toBe(true);
    expect(isValidCompanyUrl("www.naver.com")).toBe(true);
  });
  it("점이 없으면 거부", () =>
    expect(isValidCompanyUrl("http://ㄹㄹㄹ")).toBe(false));
  it("허용 도메인 목록이 없어 .io·.co.kr도 통과", () => {
    expect(isValidCompanyUrl("biglink.io")).toBe(true);
    expect(isValidCompanyUrl("www.biglink.co.kr")).toBe(true);
  });
  it("끝 글자 부분이 1자면 거부", () =>
    expect(isValidCompanyUrl("biglink.c")).toBe(false));
  it("공백이 있으면 거부", () =>
    expect(isValidCompanyUrl("big link.com")).toBe(false));
  it("스킴을 붙인 길이가 255자를 넘으면 거부", () => {
    const domain = (length: number) => `${"a".repeat(length - 4)}.com`;
    expect(isValidCompanyUrl(domain(248))).toBe(true);
    expect(isValidCompanyUrl(domain(249))).toBe(false);
  });
});

describe("normalizeCompanyUrl", () => {
  it("스킴이 없으면 http:// 를 붙인다", () =>
    expect(normalizeCompanyUrl("biglinkai.com")).toBe("http://biglinkai.com"));
  it("이미 있으면 그대로 둔다", () =>
    expect(normalizeCompanyUrl("https://biglinkai.com")).toBe(
      "https://biglinkai.com",
    ));
  it("길이를 자르지 않는다", () =>
    expect(normalizeCompanyUrl(`http://${"a".repeat(60)}`)).toHaveLength(67));
});

describe("digitsOnly", () => {
  it("숫자만 남기고 길이로 자른다", () =>
    expect(digitsOnly("02-1234-abcd5678", 10)).toBe("0212345678"));
});

describe("buildMailorderNumber", () => {
  it("지역이 없는 신고번호", () =>
    expect(buildMailorderNumber(["2024", "", "123"])).toBe("2024-123"));
  it("한글 지역이 있는 신고번호", () =>
    expect(buildMailorderNumber(["2024", "서울", "123"])).toBe(
      "2024-서울-123",
    ));
  it("지역은 입력한 그대로 쓰고 앞뒤 공백만 뺀다", () =>
    expect(buildMailorderNumber(["2024", " 서울 ", "123"])).toBe(
      "2024-서울-123",
    ));
  it("지역이 4자를 넘으면 null", () =>
    expect(buildMailorderNumber(["2024", "서울특별시", "123"])).toBeNull());
  it("연도가 4자리가 아니면 null", () =>
    expect(buildMailorderNumber(["202", "", "123"])).toBeNull());
  it("일련번호가 1자리면 null — 경계값", () =>
    expect(buildMailorderNumber(["2024", "", "1"])).toBeNull());
  it("일련번호가 5자리면 통과 — 경계값", () =>
    expect(buildMailorderNumber(["2024", "", "12345"])).toBe("2024-12345"));
});

describe("isAllowedUploadExtension", () => {
  it("pdf 허용", () =>
    expect(isAllowedUploadExtension("license.pdf")).toBe(true));
  it("대문자 확장자도 허용", () =>
    expect(isAllowedUploadExtension("license.PDF")).toBe(true));
  it("exe 거부", () =>
    expect(isAllowedUploadExtension("virus.exe")).toBe(false));
  it.each(["webp", "tiff", "tif", "heic", "heif", "svg", "avif", "bmp"])(
    "%s 허용",
    (extension) =>
      expect(isAllowedUploadExtension(`license.${extension}`)).toBe(true),
  );
  // 서버가 GIF를 거부하므로 고르는 단계에서 막음.
  it("gif 거부", () =>
    expect(isAllowedUploadExtension("license.gif")).toBe(false));
});

describe("classifyFileSize", () => {
  it("1KB 미만은 바이트", () =>
    expect(classifyFileSize(500)).toEqual({
      label: "500Bytes",
      tooLarge: false,
    }));
  it("1MB 미만은 KB", () =>
    expect(classifyFileSize(2048)).toEqual({ label: "2KB", tooLarge: false }));
  it("30MB 를 넘으면 표시한다", () =>
    expect(classifyFileSize(31 * 1024 * 1024).tooLarge).toBe(true));
  it("30MB 정확히는 통과 — 경계값", () =>
    expect(classifyFileSize(30 * 1024 * 1024).tooLarge).toBe(false));
  // 반올림하면 30MB로 보이는 크기도 서버는 거절함.
  it("30MB를 1바이트라도 넘으면 표시한다", () =>
    expect(classifyFileSize(30 * 1024 * 1024 + 1).tooLarge).toBe(true));
});
describe("format schemas", () => {
  it("reject values outside the pattern", () => {
    expect(idFormatSchema.safeParse("a").success).toBe(false);
    expect(emailFormatSchema.safeParse("a@b").success).toBe(false);
  });
});
