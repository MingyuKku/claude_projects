import { stripWhitespace } from "./input-rules";

describe("stripWhitespace", () => {
  it("공백·탭을 모두 지운다", () => {
    expect(stripWhitespace(" ab c\td ")).toBe("abcd");
  });

  it("공백이 아닌 문자는 종류와 길이에 상관없이 둔다", () => {
    expect(stripWhitespace("a-b@c_1.2")).toBe("a-b@c_1.2");
  });
});
