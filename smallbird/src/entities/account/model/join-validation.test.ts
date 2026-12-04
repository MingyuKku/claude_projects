import {
  buildMailorderNumber,
  classifyFileSize,
  digitsOnly,
  emailFormatSchema,
  idFormatSchema,
  isAllowedUploadExtension,
  getPasswordError,
  isDeniedId,
  isValidCompanyUrl,
  isValidEmailFormat,
  isValidIdFormat,
  mapValidPasswordError,
  normalizeCompanyUrl,
} from "./join-validation";

describe("isValidIdFormat", () => {
  it("영문·숫자·밑줄·점 6~20자 통과", () =>
    expect(isValidIdFormat("user_1.2")).toBe(true));
  it("6자 미만 거부", () => expect(isValidIdFormat("abc")).toBe(false));
  it.each(["123456", "abcdef", "______"])(
    "한 종류의 문자로만 이루어진 %s 거부",
    (id) => expect(isValidIdFormat(id)).toBe(false),
  );
  it.each(["abc123", "abc_def", "123.456"])(
    "두 종류 이상 조합한 %s 통과",
    (id) => expect(isValidIdFormat(id)).toBe(true),
  );
  it("허용되지 않은 문자 거부", () =>
    expect(isValidIdFormat("user!name")).toBe(false));
});

describe("isDeniedId", () => {
  it("금지어를 포함하면 거부", () => expect(isDeniedId("myadmin")).toBe(true));
  it("대소문자 무관하게 거부", () => expect(isDeniedId("MyAdmin")).toBe(true));
  it.each(["biglink01", "my_petplay", "CelePick99"])(
    "플랫폼 사칭 우려 금지어 %s 거부",
    (id) => expect(isDeniedId(id)).toBe(true),
  );
  it("멀쩡한 아이디는 통과", () => expect(isDeniedId("hong1234")).toBe(false));
});

describe("isValidEmailFormat", () => {
  it("통과", () => expect(isValidEmailFormat("a.b@c.com")).toBe(true));
  it("최상위 도메인이 없으면 거부", () =>
    expect(isValidEmailFormat("a@b")).toBe(false));
});

describe("getPasswordError", () => {
  it("조건을 모두 만족하면 null", () =>
    expect(getPasswordError("Abc12!@x", "hong1234")).toBeNull());
  it("형식 미달은 format", () =>
    expect(getPasswordError("abc", "hong1234")).toBe("format"));
  it("아이디를 포함하면 containsId", () =>
    expect(getPasswordError("hong1234!Ab", "hong1234")).toBe("containsId"));
  it("아이디를 모르면(빈 문자열) 포함 검사를 건너뛴다", () =>
    expect(getPasswordError("hong5819!Ab", "")).toBeNull());
  it("공백이 있으면 format", () =>
    expect(getPasswordError("Abc 12!@x", "hong1234")).toBe("format"));
  it("반복·연속 문자는 명세에서 빠져 통과", () => {
    expect(getPasswordError("Aaaa1!bc", "hong1234")).toBeNull();
    expect(getPasswordError("Ab1234!x", "hong1234")).toBeNull();
  });
});

describe("isValidCompanyUrl", () => {
  it("선택 입력이라 빈 값은 통과", () =>
    expect(isValidCompanyUrl("")).toBe(true));
  it("도메인 형식이면 통과", () =>
    expect(isValidCompanyUrl("http://biglinkai.com")).toBe(true));
  it("형식이 아니면 거부", () =>
    expect(isValidCompanyUrl("not a url")).toBe(false));
});

describe("normalizeCompanyUrl", () => {
  it("스킴이 없으면 http:// 를 붙인다", () =>
    expect(normalizeCompanyUrl("biglinkai.com")).toBe("http://biglinkai.com"));
  it("이미 있으면 그대로 둔다", () =>
    expect(normalizeCompanyUrl("https://biglinkai.com")).toBe(
      "https://biglinkai.com",
    ));
  it("50자에서 자른다", () =>
    expect(normalizeCompanyUrl(`http://${"a".repeat(60)}`)).toHaveLength(50));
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
  it("한글이 아닌 지역은 없는 것으로 본다", () =>
    expect(buildMailorderNumber(["2024", "seoul", "123"])).toBe("2024-123"));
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
});

describe("classifyFileSize", () => {
  it("1KB 미만은 바이트", () =>
    expect(classifyFileSize(500)).toEqual({
      label: "500Bytes",
      tooLarge: false,
    }));
  it("1MB 미만은 KB", () =>
    expect(classifyFileSize(2048)).toEqual({ label: "2KB", tooLarge: false }));
  it("5MB 를 넘으면 표시한다", () =>
    expect(classifyFileSize(6 * 1024 * 1024).tooLarge).toBe(true));
  it("5MB 정확히는 통과 — 경계값", () =>
    expect(classifyFileSize(5 * 1024 * 1024).tooLarge).toBe(false));
});

describe("mapValidPasswordError", () => {
  it("maps known reasons", () => {
    expect(mapValidPasswordError("contains id")).toBe("containsId");
    expect(mapValidPasswordError("contains personal info")).toBe(
      "containsPersonalInfo",
    );
  });
  it("falls back for unknown reasons", () =>
    expect(mapValidPasswordError()).toBe("fallback"));
});

describe("format schemas", () => {
  it("reject values outside the pattern", () => {
    expect(idFormatSchema.safeParse("a").success).toBe(false);
    expect(emailFormatSchema.safeParse("a@b").success).toBe(false);
  });
});
